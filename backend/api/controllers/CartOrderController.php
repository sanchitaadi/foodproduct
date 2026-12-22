<?php
/**
 * FLOOF(TM) BY M/S PRIMOVA FOODS — Cart, Coupons, Coming-Soon Orders & Real Order Tracking
 * Strict rule: Online payments are COMING SOON. Never simulate payments or fabricate tracking.
 */
declare(strict_types=1);

namespace Floof\Controllers;

use Floof\Config\Auth;
use Floof\Config\Database;
use Floof\Config\Response;
use PDO;

class CartOrderController
{
    public static function validateCouponRow(PDO $pdo, string $code, int $subtotalPaise): array
    {
        $stmt = $pdo->prepare("SELECT * FROM coupons WHERE UPPER(code) = :code AND is_active = 1 LIMIT 1");
        $stmt->execute(['code' => strtoupper(trim($code))]);
        $c = $stmt->fetch();
        if (!$c) {
            return [false, 'Invalid or inactive coupon code.', 0, null];
        }
        $today = date('Y-m-d');
        if ($c['starts_at'] && $today < $c['starts_at']) {
            return [false, 'This coupon is not active yet.', 0, null];
        }
        if ($c['expires_at'] && $today > $c['expires_at']) {
            return [false, 'This coupon has expired.', 0, null];
        }
        if ($c['usage_limit'] !== null && (int)$c['used_count'] >= (int)$c['usage_limit']) {
            return [false, 'Coupon usage limit reached.', 0, null];
        }
        $minOrder = (int)$c['min_order_paise'];
        if ($subtotalPaise < $minOrder) {
            $minRs = number_format($minOrder / 100, 0);
            return [false, "Minimum order of ₹{$minRs} required for code {$c['code']}.", 0, null];
        }

        if ($c['discount_type'] === 'percentage') {
            $discount = (int)round(($subtotalPaise * (int)$c['discount_value']) / 100);
            if ($c['max_discount_paise'] !== null) {
                $discount = min($discount, (int)$c['max_discount_paise']);
            }
        } else {
            $discount = (int)$c['discount_value'];
        }
        $discount = min($subtotalPaise, max(0, $discount));

        return [true, $c['description'] ?: 'Coupon applied.', $discount, $c];
    }

    public static function validateCoupon(): void
    {
        $pdo = Database::getConnection();
        $input = Response::body();
        $code = strtoupper(trim((string)($input['code'] ?? '')));
        $subtotalPaise = max(0, (int)($input['subtotalPaise'] ?? 0));

        [$ok, $msg, $discountPaise, $coupon] = self::validateCouponRow($pdo, $code, $subtotalPaise);
        if (!$ok) {
            Response::error($msg, 422);
        }

        Response::ok([
            'code' => $coupon['code'],
            'description' => $msg,
            'discountPaise' => $discountPaise,
        ]);
    }

    public static function createOrder(): void
    {
        $pdo = Database::getConnection();
        $user = Auth::optionalUser($pdo);
        $input = Response::body();

        $customerName = trim((string)($input['customerName'] ?? ''));
        $customerEmail = strtolower(trim((string)($input['customerEmail'] ?? '')));
        $customerPhone = trim((string)($input['customerPhone'] ?? ''));
        $street = trim((string)($input['shippingStreet'] ?? ''));
        $landmark = trim((string)($input['shippingLandmark'] ?? ''));
        $city = trim((string)($input['shippingCity'] ?? ''));
        $state = trim((string)($input['shippingState'] ?? ''));
        $pincode = trim((string)($input['shippingPincode'] ?? ''));
        $couponCode = trim((string)($input['couponCode'] ?? ''));
        $customerNotes = trim((string)($input['customerNotes'] ?? ''));
        $itemsInput = $input['items'] ?? [];

        if ($customerName === '' || !filter_var($customerEmail, FILTER_VALIDATE_EMAIL) || $customerPhone === '' ||
            $street === '' || $city === '' || $state === '' || !preg_match('/^\d{6}$/', $pincode)) {
            Response::error('Please complete all customer and Indian shipping address fields.', 422);
        }
        if (!is_array($itemsInput) || empty($itemsInput)) {
            Response::error('Your cart is empty.', 422);
        }

        $pdo->beginTransaction();
        try {
            $subtotalPaise = 0;
            $resolvedItems = [];

            foreach ($itemsInput as $reqItem) {
                $variantId = (int)($reqItem['variantId'] ?? 0);
                $qty = max(1, (int)($reqItem['quantity'] ?? 1));

                $vStmt = $pdo->prepare("
                    SELECT pv.*, p.name AS product_name, p.plain_name, p.publish_status,
                           COALESCE(i.stock_on_hand, 0) AS stock_on_hand,
                           COALESCE(i.stock_reserved, 0) AS stock_reserved
                    FROM product_variants pv
                    INNER JOIN products p ON p.id = pv.product_id
                    LEFT JOIN inventory i ON i.variant_id = pv.id
                    WHERE pv.id = :vid AND pv.deleted_at IS NULL AND p.deleted_at IS NULL
                    FOR UPDATE
                ");
                $vStmt->execute(['vid' => $variantId]);
                $v = $vStmt->fetch();

                if (!$v || $v['publish_status'] !== 'published' || !$v['is_active']) {
                    throw new \RuntimeException('One or more items in your cart are unavailable.');
                }
                if ($v['price_paise'] === null || (int)$v['price_paise'] <= 0) {
                    throw new \RuntimeException("{$v['product_name']} pricing is pending final client confirmation and cannot be ordered yet.");
                }
                $available = (int)$v['stock_on_hand'] - (int)$v['stock_reserved'];
                if ($available < $qty) {
                    throw new \RuntimeException("Insufficient stock for {$v['product_name']} ({$v['title']}). Available: {$available}.");
                }

                $unitPaise = (int)$v['price_paise'];
                $lineTotal = $unitPaise * $qty;
                $subtotalPaise += $lineTotal;

                $resolvedItems[] = [
                    'product_id' => (int)$v['product_id'],
                    'variant_id' => $variantId,
                    'product_name' => $v['product_name'],
                    'plain_name' => $v['plain_name'],
                    'variant_title' => $v['title'],
                    'sku' => $v['sku'],
                    'pack_size' => $v['pack_size_label'],
                    'unit_paise' => $unitPaise,
                    'qty' => $qty,
                    'line_total' => $lineTotal,
                    'new_stock' => (int)$v['stock_on_hand'] - $qty,
                ];
            }

            $discountPaise = 0;
            $appliedCoupon = null;
            if ($couponCode !== '') {
                [$ok, $msg, $disc, $cRow] = self::validateCouponRow($pdo, $couponCode, $subtotalPaise);
                if (!$ok) {
                    throw new \RuntimeException($msg);
                }
                $discountPaise = $disc;
                $appliedCoupon = $cRow['code'];
                $pdo->prepare("UPDATE coupons SET used_count = used_count + 1 WHERE id = :id")->execute(['id' => $cRow['id']]);
            }

            // Compute shipping from shipping_zones
            $zoneStmt = $pdo->prepare("SELECT * FROM shipping_zones WHERE LOWER(state_name) = :st AND is_serviceable = 1 LIMIT 1");
            $zoneStmt->execute(['st' => strtolower($state)]);
            $zone = $zoneStmt->fetch() ?: $pdo->query("SELECT * FROM shipping_zones WHERE state_name = 'All India' AND is_serviceable = 1 LIMIT 1")->fetch();
            $shippingPaise = 0;
            if ($zone) {
                $thr = (int)$zone['free_shipping_threshold_paise'];
                $shippingPaise = ($thr > 0 && $subtotalPaise >= $thr) ? 0 : (int)$zone['standard_shipping_paise'];
            }

            $totalPaise = max(0, $subtotalPaise - $discountPaise + $shippingPaise);
            $orderNumber = 'FLF-' . date('Ymd') . '-' . strtoupper(bin2hex(random_bytes(3)));

            $ordStmt = $pdo->prepare("
                INSERT INTO orders (
                    order_number, user_id, customer_name, customer_email, customer_phone,
                    shipping_street, shipping_landmark, shipping_city, shipping_state, shipping_pincode,
                    subtotal_paise, discount_paise, coupon_code, shipping_paise, total_paise,
                    currency, payment_gateway_status, payment_method_label, fulfilment_status, customer_notes
                ) VALUES (
                    :ono, :uid, :cname, :cemail, :cphone,
                    :st, :lm, :ct, :stt, :pin,
                    :sub, :disc, :ccode, :ship, :tot,
                    'INR', 'coming_soon', 'Online Payments Coming Soon', 'placed', :cnotes
                )
            ");
            $ordStmt->execute([
                'ono' => $orderNumber,
                'uid' => $user ? $user['id'] : null,
                'cname' => $customerName,
                'cemail' => $customerEmail,
                'cphone' => $customerPhone,
                'st' => $street,
                'lm' => $landmark !== '' ? $landmark : null,
                'ct' => $city,
                'stt' => $state,
                'pin' => $pincode,
                'sub' => $subtotalPaise,
                'disc' => $discountPaise,
                'ccode' => $appliedCoupon,
                'ship' => $shippingPaise,
                'tot' => $totalPaise,
                'cnotes' => $customerNotes !== '' ? $customerNotes : null,
            ]);
            $orderId = (int)$pdo->lastInsertId();

            $itemIns = $pdo->prepare("
                INSERT INTO order_items (
                    order_id, product_id, variant_id, product_name_snapshot, plain_name_snapshot,
                    variant_title_snapshot, sku_snapshot, pack_size_snapshot, unit_price_paise, quantity, line_total_paise
                ) VALUES (:oid, :pid, :vid, :pname, :plain, :vtitle, :sku, :pack, :up, :qty, :lt)
            ");
            $invUpd = $pdo->prepare("UPDATE inventory SET stock_on_hand = :bal WHERE variant_id = :vid");
            $movIns = $pdo->prepare("
                INSERT INTO inventory_movements (variant_id, order_id, movement_type, quantity_change, balance_after, notes)
                VALUES (:vid, :oid, 'order_deduction', :chg, :bal, :notes)
            ");

            foreach ($resolvedItems as $ri) {
                $itemIns->execute([
                    'oid' => $orderId,
                    'pid' => $ri['product_id'],
                    'vid' => $ri['variant_id'],
                    'pname' => $ri['product_name'],
                    'plain' => $ri['plain_name'],
                    'vtitle' => $ri['variant_title'],
                    'sku' => $ri['sku'],
                    'pack' => $ri['pack_size'],
                    'up' => $ri['unit_paise'],
                    'qty' => $ri['qty'],
                    'lt' => $ri['line_total'],
                ]);
                $invUpd->execute(['bal' => $ri['new_stock'], 'vid' => $ri['variant_id']]);
                $movIns->execute([
                    'vid' => $ri['variant_id'],
                    'oid' => $orderId,
                    'chg' => -$ri['qty'],
                    'bal' => $ri['new_stock'],
                    'notes' => "Order request #{$orderNumber} (Online Payments Coming Soon)",
                ]);
            }

            $pdo->prepare("
                INSERT INTO order_status_history (order_id, status, note)
                VALUES (:oid, 'placed', 'Order request saved. Online payments are currently Coming Soon; M/s PRIMOVA Foods team will confirm payment & dispatch.')
            ")->execute(['oid' => $orderId]);

            $pdo->prepare("
                INSERT INTO notifications (title, message, category, link)
                VALUES (:t, :m, 'order', '/admin/orders')
            ")->execute([
                't' => "New Order Request {$orderNumber}",
                'm' => "{$customerName} ({$city}) placed an order request (Payment: Coming Soon).",
            ]);

            $pdo->commit();

            Response::created([
                'message' => 'Order request recorded. Online payments are coming soon.',
                'order' => self::fetchOrderByNumber($pdo, $orderNumber),
            ]);
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            Response::error($e->getMessage(), 422);
        }
    }

    public static function trackOrder(string $orderNumber): void
    {
        $pdo = Database::getConnection();
        $ord = self::fetchOrderByNumber($pdo, trim($orderNumber));
        if (!$ord) {
            Response::error("No order found matching '{$orderNumber}'.", 404);
        }
        Response::ok(['order' => $ord]);
    }

    public static function fetchOrderByNumber(PDO $pdo, string $orderNumber): ?array
    {
        $stmt = $pdo->prepare("SELECT * FROM orders WHERE UPPER(order_number) = :ono LIMIT 1");
        $stmt->execute(['ono' => strtoupper($orderNumber)]);
        $ord = $stmt->fetch();
        if (!$ord) {
            return null;
        }
        $ord['id'] = (int)$ord['id'];
        $ord['subtotal_paise'] = (int)$ord['subtotal_paise'];
        $ord['discount_paise'] = (int)$ord['discount_paise'];
        $ord['shipping_paise'] = (int)$ord['shipping_paise'];
        $ord['total_paise'] = (int)$ord['total_paise'];
        $ord['items'] = self::getOrderItems($pdo, (int)$ord['id']);
        $ord['timeline'] = self::getOrderHistory($pdo, (int)$ord['id']);
        return $ord;
    }

    public static function getOrderItems(PDO $pdo, int $orderId): array
    {
        $stmt = $pdo->prepare("SELECT * FROM order_items WHERE order_id = :oid ORDER BY id ASC");
        $stmt->execute(['oid' => $orderId]);
        return $stmt->fetchAll();
    }

    public static function getOrderHistory(PDO $pdo, int $orderId): array
    {
        $stmt = $pdo->prepare("SELECT * FROM order_status_history WHERE order_id = :oid ORDER BY created_at ASC, id ASC");
        $stmt->execute(['oid' => $orderId]);
        return $stmt->fetchAll();
    }
}
