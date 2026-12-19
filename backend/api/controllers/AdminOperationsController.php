<?php
/**
 * FLOOF(TM) BY M/S PRIMOVA FOODS — Admin Operations, Enquiries, CMS, Staff & Audit
 */
declare(strict_types=1);

namespace Floof\Controllers;

use Floof\Config\Auth;
use Floof\Config\Database;
use Floof\Config\Response;
use PDO;

class AdminOperationsController
{
    public static function dashboard(): void
    {
        $pdo = Database::getConnection();
        $admin = Auth::requireStaff($pdo, 'dashboard.view');

        $prodStats = $pdo->query("
            SELECT
              COUNT(*) AS total,
              SUM(publish_status = 'published') AS published,
              SUM(publish_status = 'draft') AS drafts,
              SUM(name_status = 'proposed') AS proposed_names
            FROM products WHERE deleted_at IS NULL
        ")->fetch();

        $pendingLabels = (int)$pdo->query("SELECT COUNT(*) FROM product_labels WHERE verification_status = 'pending_final_label'")->fetchColumn();
        $unpricedCount = (int)$pdo->query("SELECT COUNT(DISTINCT product_id) FROM product_variants WHERE price_paise IS NULL AND deleted_at IS NULL")->fetchColumn();
        $lowStockCount = (int)$pdo->query("SELECT COUNT(*) FROM inventory WHERE stock_on_hand <= low_stock_threshold")->fetchColumn();
        $orderStats = $pdo->query("SELECT COUNT(*) AS total_orders, COALESCE(SUM(total_paise), 0) AS total_value_paise FROM orders")->fetch();
        $openEnquiries = (int)$pdo->query("SELECT COUNT(*) FROM contact_enquiries WHERE status IN ('new','in_progress')")->fetchColumn();
        $pendingReviews = (int)$pdo->query("SELECT COUNT(*) FROM reviews WHERE status = 'pending'")->fetchColumn();
        $reviewImages = (int)$pdo->query("SELECT COUNT(*) FROM product_images WHERE review_status = 'pending_review'")->fetchColumn();

        $recentOrders = $pdo->query("SELECT id, order_number, customer_name, shipping_city, total_paise, fulfilment_status, payment_gateway_status, created_at FROM orders ORDER BY created_at DESC LIMIT 6")->fetchAll();
        $recentEnquiries = $pdo->query("SELECT id, ticket_number, full_name, city, enquiry_type, status, created_at FROM contact_enquiries ORDER BY created_at DESC LIMIT 6")->fetchAll();
        $notifs = $pdo->query("SELECT * FROM notifications ORDER BY is_read ASC, created_at DESC LIMIT 15")->fetchAll();
        $logs = $pdo->query("SELECT * FROM admin_activity_logs ORDER BY created_at DESC LIMIT 15")->fetchAll();

        Response::ok([
            'admin' => $admin,
            'kpis' => [
                'totalProducts' => (int)$prodStats['total'],
                'publishedProducts' => (int)$prodStats['published'],
                'draftProducts' => (int)$prodStats['drafts'],
                'proposedNames' => (int)$prodStats['proposed_names'],
                'pendingLabelProducts' => $pendingLabels,
                'unpricedProducts' => $unpricedCount,
                'lowStockAlerts' => $lowStockCount,
                'totalOrders' => (int)$orderStats['total_orders'],
                'orderValuePaise' => (int)$orderStats['total_value_paise'],
                'openEnquiries' => $openEnquiries,
                'pendingReviews' => $pendingReviews,
                'pendingReviewImages' => $reviewImages,
            ],
            'recentOrders' => $recentOrders,
            'recentEnquiries' => $recentEnquiries,
            'notifications' => $notifs,
            'recentLogs' => $logs,
        ]);
    }

    public static function orders(): void
    {
        $pdo = Database::getConnection();
        Auth::requireStaff($pdo, 'orders.manage');

        $orders = $pdo->query("SELECT * FROM orders ORDER BY created_at DESC")->fetchAll();
        foreach ($orders as &$ord) {
            $ord['items'] = CartOrderController::getOrderItems($pdo, (int)$ord['id']);
            $ord['timeline'] = CartOrderController::getOrderHistory($pdo, (int)$ord['id']);
        }
        Response::ok(['orders' => $orders]);
    }

    public static function updateOrder(int $id): void
    {
        $pdo = Database::getConnection();
        $admin = Auth::requireStaff($pdo, 'orders.manage');
        $in = Response::body();

        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare("SELECT * FROM orders WHERE id = :id FOR UPDATE");
            $stmt->execute(['id' => $id]);
            $ord = $stmt->fetch();
            if (!$ord) {
                throw new \RuntimeException('Order not found.');
            }

            $newStatus = $in['fulfilmentStatus'] ?? $ord['fulfilment_status'];
            $courier = array_key_exists('courierName', $in) ? (($in['courierName'] ?: null)) : $ord['courier_name'];
            $awb = array_key_exists('awbNumber', $in) ? (($in['awbNumber'] ?: null)) : $ord['awb_number'];
            $trackingUrl = array_key_exists('trackingUrl', $in) ? (($in['trackingUrl'] ?: null)) : $ord['tracking_url'];
            $notes = array_key_exists('internalNotes', $in) ? $in['internalNotes'] : $ord['internal_notes'];

            // Restore stock if cancelling from a non-cancelled status
            if ($newStatus === 'cancelled' && $ord['fulfilment_status'] !== 'cancelled') {
                $items = CartOrderController::getOrderItems($pdo, $id);
                foreach ($items as $it) {
                    if ($it['variant_id']) {
                        $invStmt = $pdo->prepare("SELECT stock_on_hand FROM inventory WHERE variant_id = :vid FOR UPDATE");
                        $invStmt->execute(['vid' => $it['variant_id']]);
                        $cur = (int)$invStmt->fetchColumn();
                        $newBal = $cur + (int)$it['quantity'];
                        $pdo->prepare("UPDATE inventory SET stock_on_hand = :b WHERE variant_id = :vid")->execute(['b' => $newBal, 'vid' => $it['variant_id']]);
                        $pdo->prepare("INSERT INTO inventory_movements (variant_id, order_id, admin_user_id, movement_type, quantity_change, balance_after, notes) VALUES (:vid, :oid, :aid, 'order_cancellation_restore', :chg, :bal, :n)")
                            ->execute([
                                'vid' => $it['variant_id'], 'oid' => $id, 'aid' => $admin['id'],
                                'chg' => (int)$it['quantity'], 'bal' => $newBal,
                                'n' => "Stock restored on cancellation of Order #{$ord['order_number']}",
                            ]);
                    }
                }
            }

            $pdo->prepare("UPDATE orders SET fulfilment_status=:fs, courier_name=:cn, awb_number=:awb, tracking_url=:turl, internal_notes=:inotes WHERE id=:id")
                ->execute([
                    'fs' => $newStatus, 'cn' => $courier, 'awb' => $awb, 'turl' => $trackingUrl, 'inotes' => $notes, 'id' => $id,
                ]);

            $histNote = trim((string)($in['historyNote'] ?? "Status updated to {$newStatus}" . ($courier ? " via {$courier}" : '') . ($awb ? " (AWB: {$awb})" : '')));
            $pdo->prepare("INSERT INTO order_status_history (order_id, status, note, courier_name, awb_number, changed_by_user_id) VALUES (:oid, :st, :n, :cn, :awb, :uid)")
                ->execute([
                    'oid' => $id, 'st' => $newStatus, 'n' => $histNote, 'cn' => $courier, 'awb' => $awb, 'uid' => $admin['id'],
                ]);

            Auth::logAdminActivity($pdo, $admin, 'order.update', 'order', $ord['order_number'], ['status' => $newStatus, 'courier' => $courier, 'awb' => $awb]);
            $pdo->commit();
            Response::ok(['order' => CartOrderController::fetchOrderByNumber($pdo, $ord['order_number'])]);
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            Response::error($e->getMessage(), 422);
        }
    }

    public static function enquiries(): void
    {
        $pdo = Database::getConnection();
        Auth::requireStaff($pdo, 'enquiries.manage');

        $type = trim((string)($_GET['type'] ?? ''));
        $status = trim((string)($_GET['status'] ?? ''));
        $search = trim((string)($_GET['search'] ?? ''));

        $where = ["1=1"];
        $params = [];
        if ($type !== '' && $type !== 'all') {
            $where[] = "enquiry_type = :t";
            $params['t'] = $type;
        }
        if ($status !== '' && $status !== 'all') {
            $where[] = "status = :s";
            $params['s'] = $status;
        }
        if ($search !== '') {
            $where[] = "(LOWER(full_name) LIKE :q OR LOWER(email) LIKE :q OR LOWER(ticket_number) LIKE :q OR LOWER(city) LIKE :q OR LOWER(message) LIKE :q)";
            $params['q'] = '%' . strtolower($search) . '%';
        }

        $stmt = $pdo->prepare("SELECT * FROM contact_enquiries WHERE " . implode(' AND ', $where) . " ORDER BY created_at DESC");
        $stmt->execute($params);
        Response::ok(['enquiries' => $stmt->fetchAll()]);
    }

    public static function updateEnquiry(int $id): void
    {
        $pdo = Database::getConnection();
        $admin = Auth::requireStaff($pdo, 'enquiries.manage');
        $in = Response::body();

        $chk = $pdo->prepare("SELECT * FROM contact_enquiries WHERE id = :id");
        $chk->execute(['id' => $id]);
        $ex = $chk->fetch();
        if (!$ex) {
            Response::error('Enquiry not found.', 404);
        }

        $status = $in['status'] ?? $ex['status'];
        $notes = array_key_exists('internalNotes', $in) ? $in['internalNotes'] : $ex['internal_notes'];
        $resolvedAt = ($status === 'resolved' && !$ex['resolved_at']) ? date('Y-m-d H:i:s') : $ex['resolved_at'];

        $pdo->prepare("UPDATE contact_enquiries SET status=:s, internal_notes=:n, assigned_to_user_id=:aid, resolved_at=:ra WHERE id=:id")
            ->execute(['s' => $status, 'n' => $notes, 'aid' => $admin['id'], 'ra' => $resolvedAt, 'id' => $id]);

        Auth::logAdminActivity($pdo, $admin, 'enquiry.update', 'contact_enquiry', $ex['ticket_number'], ['status' => $status]);
        Response::ok(['message' => 'Enquiry updated.']);
    }

    public static function exportEnquiries(): never
    {
        $pdo = Database::getConnection();
        Auth::requireStaff($pdo, 'enquiries.manage');
        $rows = $pdo->query("SELECT ticket_number, full_name, email, phone, city, enquiry_type, order_id_ref, message, status, internal_notes, created_at FROM contact_enquiries ORDER BY created_at DESC")->fetchAll();

        header('Content-Type: text/csv; charset=UTF-8');
        header('Content-Disposition: attachment; filename="primova-enquiries-' . date('Ymd-His') . '.csv"');
        $out = fopen('php://output', 'w');
        fputcsv($out, ['Ticket', 'Full Name', 'Email', 'Phone', 'City', 'Enquiry Type', 'Order ID', 'Message', 'Status', 'Internal Notes', 'Submitted At']);
        foreach ($rows as $r) {
            fputcsv($out, array_values($r));
        }
        fclose($out);
        exit;
    }

    public static function customers(): void
    {
        $pdo = Database::getConnection();
        Auth::requireStaff($pdo, 'customers.view');
        $rows = $pdo->query("
            SELECT u.id, u.name, u.email, u.phone, u.gstin, u.status, u.last_login_at, u.created_at,
                   COUNT(o.id) AS total_orders, COALESCE(SUM(o.total_paise), 0) AS total_spend_paise
            FROM users u
            LEFT JOIN orders o ON o.user_id = u.id
            WHERE u.role = 'customer' AND u.deleted_at IS NULL
            GROUP BY u.id
            ORDER BY u.created_at DESC
        ")->fetchAll();
        Response::ok(['customers' => $rows]);
    }

    public static function updateCustomerStatus(int $id): void
    {
        $pdo = Database::getConnection();
        $admin = Auth::requireStaff($pdo, 'customers.view');
        $in = Response::body();
        $status = in_array(($in['status'] ?? ''), ['active', 'inactive', 'flagged'], true) ? $in['status'] : 'active';
        $pdo->prepare("UPDATE users SET status = :s WHERE id = :id AND role = 'customer'")->execute(['s' => $status, 'id' => $id]);
        Auth::logAdminActivity($pdo, $admin, 'customer.status', 'user', (string)$id, ['status' => $status]);
        Response::ok(['message' => 'Customer status updated.']);
    }

    public static function deleteCustomer(int $id): void
    {
        $pdo = Database::getConnection();
        $admin = Auth::requireStaff($pdo, 'customers.view');

        $chk = $pdo->prepare("SELECT id, email, name FROM users WHERE id = :id AND role = 'customer' AND deleted_at IS NULL LIMIT 1");
        $chk->execute(['id' => $id]);
        $cust = $chk->fetch();
        if (!$cust) {
            Response::error('Customer user not found.', 404);
        }

        $pdo->beginTransaction();
        try {
            $pdo->prepare("UPDATE contact_enquiries SET assigned_to_user_id = NULL WHERE assigned_to_user_id = :id")->execute(['id' => $id]);
            $pdo->prepare("DELETE FROM users WHERE id = :id AND role = 'customer'")->execute(['id' => $id]);
            Auth::logAdminActivity($pdo, $admin, 'customer.delete', 'user', (string)$id, ['email' => $cust['email'], 'name' => $cust['name']]);
            $pdo->commit();
            Response::ok(['message' => "Customer {$cust['email']} deleted."]);
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            Response::error('Failed to delete customer: ' . $e->getMessage(), 422);
        }
    }

    public static function coupons(): void
    {
        $pdo = Database::getConnection();
        Auth::requireStaff($pdo, 'coupons.manage');
        Response::ok(['coupons' => $pdo->query("SELECT * FROM coupons ORDER BY id DESC")->fetchAll()]);
    }

    public static function saveCoupon(?int $id = null): void
    {
        $pdo = Database::getConnection();
        $admin = Auth::requireStaff($pdo, 'coupons.manage');
        $in = Response::body();
        $code = strtoupper(trim((string)($in['code'] ?? '')));
        if ($code === '') {
            Response::error('Coupon code is required.', 422);
        }

        $params = [
            'code' => $code,
            'desc' => $in['description'] ?? null,
            'dtype' => in_array(($in['discountType'] ?? 'percentage'), ['percentage', 'fixed_paise'], true) ? $in['discountType'] : 'percentage',
            'dval' => (int)($in['discountValue'] ?? 10),
            'minp' => (int)($in['minOrderPaise'] ?? 0),
            'maxp' => isset($in['maxDiscountPaise']) && $in['maxDiscountPaise'] !== '' && $in['maxDiscountPaise'] !== null ? (int)$in['maxDiscountPaise'] : null,
            'ulim' => isset($in['usageLimit']) && $in['usageLimit'] !== '' && $in['usageLimit'] !== null ? (int)$in['usageLimit'] : null,
            'sa' => ($in['startsAt'] ?? '') !== '' ? $in['startsAt'] : null,
            'ea' => ($in['expiresAt'] ?? '') !== '' ? $in['expiresAt'] : null,
            'act' => array_key_exists('isActive', $in) ? (!empty($in['isActive']) ? 1 : 0) : 1,
        ];

        if ($id) {
            $params['id'] = $id;
            $pdo->prepare("UPDATE coupons SET code=:code, description=:desc, discount_type=:dtype, discount_value=:dval, min_order_paise=:minp, max_discount_paise=:maxp, usage_limit=:ulim, starts_at=:sa, expires_at=:ea, is_active=:act WHERE id=:id")
                ->execute($params);
            Auth::logAdminActivity($pdo, $admin, 'coupon.update', 'coupon', (string)$id, ['code' => $code]);
            Response::ok(['message' => 'Coupon updated.']);
        } else {
            $pdo->prepare("INSERT INTO coupons (code, description, discount_type, discount_value, min_order_paise, max_discount_paise, usage_limit, starts_at, expires_at, is_active) VALUES (:code,:desc,:dtype,:dval,:minp,:maxp,:ulim,:sa,:ea,:act)")
                ->execute($params);
            $nid = (int)$pdo->lastInsertId();
            Auth::logAdminActivity($pdo, $admin, 'coupon.create', 'coupon', (string)$nid, ['code' => $code]);
            Response::created(['id' => $nid]);
        }
    }

    public static function deleteCoupon(int $id): void
    {
        $pdo = Database::getConnection();
        $admin = Auth::requireStaff($pdo, 'coupons.manage');
        $pdo->prepare("DELETE FROM coupons WHERE id = :id")->execute(['id' => $id]);
        Auth::logAdminActivity($pdo, $admin, 'coupon.delete', 'coupon', (string)$id);
        Response::ok(['message' => 'Coupon deleted.']);
    }

    public static function reviews(): void
    {
        $pdo = Database::getConnection();
        Auth::requireStaff($pdo, 'reviews.manage');
        $rows = $pdo->query("
            SELECT r.*, p.name AS product_name, p.slug AS product_slug
            FROM reviews r INNER JOIN products p ON p.id = r.product_id
            ORDER BY FIELD(r.status, 'pending', 'approved', 'rejected'), r.created_at DESC
        ")->fetchAll();
        Response::ok(['reviews' => $rows]);
    }

    public static function updateReviewStatus(int $id): void
    {
        $pdo = Database::getConnection();
        $admin = Auth::requireStaff($pdo, 'reviews.manage');
        $in = Response::body();
        $status = in_array(($in['status'] ?? ''), ['pending', 'approved', 'rejected'], true) ? $in['status'] : 'pending';
        $pdo->prepare("UPDATE reviews SET status = :s WHERE id = :id")->execute(['s' => $status, 'id' => $id]);
        Auth::logAdminActivity($pdo, $admin, 'review.moderate', 'review', (string)$id, ['status' => $status]);
        Response::ok(['message' => 'Review updated.']);
    }

    public static function cmsBundle(): void
    {
        $pdo = Database::getConnection();
        Auth::requireStaff($pdo, 'content.manage');
        $banners = $pdo->query("SELECT * FROM homepage_banners ORDER BY display_order ASC, id ASC")->fetchAll();
        $sections = $pdo->query("SELECT * FROM homepage_sections ORDER BY display_order ASC")->fetchAll();
        $pages = $pdo->query("SELECT * FROM content_pages ORDER BY id ASC")->fetchAll();
        $gallery = $pdo->query("SELECT * FROM gallery_images ORDER BY display_order ASC, id DESC")->fetchAll();
        $settings = $pdo->query("SELECT * FROM site_settings ORDER BY setting_group ASC, setting_key ASC")->fetchAll();
        $zones = $pdo->query("SELECT * FROM shipping_zones ORDER BY id ASC")->fetchAll();

        Response::ok([
            'banners' => $banners,
            'sections' => $sections,
            'pages' => $pages,
            'gallery' => $gallery,
            'settings' => $settings,
            'shippingZones' => $zones,
        ]);
    }

    public static function saveBanner(?int $id = null): void
    {
        $pdo = Database::getConnection();
        $admin = Auth::requireStaff($pdo, 'content.manage');
        $in = Response::body();

        $params = [
            'pl' => in_array(($in['placement'] ?? 'hero'), ['announcement_bar', 'hero', 'promo_strip', 'category_feature'], true) ? $in['placement'] : 'hero',
            'ti' => trim((string)($in['title'] ?? '')),
            'sub' => $in['subtitle'] ?? null,
            'cl' => $in['cta_label'] ?? null,
            'cu' => $in['cta_link'] ?? null,
            'im' => $in['image_url'] ?? null,
            'mim' => $in['mobile_image_url'] ?? null,
            'ord' => (int)($in['display_order'] ?? 0),
            'act' => array_key_exists('is_active', $in) ? (!empty($in['is_active']) ? 1 : 0) : 1,
        ];
        if ($params['ti'] === '') {
            Response::error('Banner title is required.', 422);
        }

        if ($id) {
            $params['id'] = $id;
            $pdo->prepare("UPDATE homepage_banners SET placement=:pl, title=:ti, subtitle=:sub, cta_label=:cl, cta_link=:cu, image_url=:im, mobile_image_url=:mim, display_order=:ord, is_active=:act WHERE id=:id")
                ->execute($params);
            Auth::logAdminActivity($pdo, $admin, 'banner.update', 'homepage_banner', (string)$id);
            Response::ok(['message' => 'Banner updated.']);
        } else {
            $pdo->prepare("INSERT INTO homepage_banners (placement, title, subtitle, cta_label, cta_link, image_url, mobile_image_url, display_order, is_active) VALUES (:pl,:ti,:sub,:cl,:cu,:im,:mim,:ord,:act)")
                ->execute($params);
            $nid = (int)$pdo->lastInsertId();
            Auth::logAdminActivity($pdo, $admin, 'banner.create', 'homepage_banner', (string)$nid);
            Response::created(['id' => $nid]);
        }
    }

    public static function deleteBanner(int $id): void
    {
        $pdo = Database::getConnection();
        $admin = Auth::requireStaff($pdo, 'content.manage');
        $pdo->prepare("DELETE FROM homepage_banners WHERE id = :id")->execute(['id' => $id]);
        Auth::logAdminActivity($pdo, $admin, 'banner.delete', 'homepage_banner', (string)$id);
        Response::ok(['message' => 'Banner deleted.']);
    }

    public static function updateSection(string $key): void
    {
        $pdo = Database::getConnection();
        $admin = Auth::requireStaff($pdo, 'content.manage');
        $in = Response::body();

        $chk = $pdo->prepare("SELECT * FROM homepage_sections WHERE section_key = :k LIMIT 1");
        $chk->execute(['k' => $key]);
        $ex = $chk->fetch();
        if (!$ex) {
            Response::error('Homepage section not found.', 404);
        }

        $configVal = $ex['config_json'];
        if (array_key_exists('config', $in)) {
            $configVal = $in['config'] === null
                ? null
                : (is_string($in['config']) ? $in['config'] : json_encode($in['config'], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));
        }

        $pdo->prepare("UPDATE homepage_sections SET heading=:h, subheading=:sh, body_text=:bt, cta_label=:cl, cta_link=:cu, config_json=:cj, display_order=:do, is_active=:ia WHERE section_key=:k")
            ->execute([
                'h' => trim((string)($in['heading'] ?? $ex['heading'])),
                'sh' => array_key_exists('subheading', $in) ? $in['subheading'] : $ex['subheading'],
                'bt' => array_key_exists('body_text', $in) ? $in['body_text'] : $ex['body_text'],
                'cl' => array_key_exists('cta_label', $in) ? $in['cta_label'] : $ex['cta_label'],
                'cu' => array_key_exists('cta_link', $in) ? $in['cta_link'] : $ex['cta_link'],
                'cj' => $configVal,
                'do' => array_key_exists('display_order', $in) ? (int)$in['display_order'] : (int)$ex['display_order'],
                'ia' => array_key_exists('is_active', $in) ? (!empty($in['is_active']) ? 1 : 0) : (int)$ex['is_active'],
                'k' => $key,
            ]);
        Auth::logAdminActivity($pdo, $admin, 'section.update', 'homepage_section', $key);
        Response::ok(['message' => 'Homepage section updated.']);
    }

    public static function reorderSections(): void
    {
        $pdo = Database::getConnection();
        $admin = Auth::requireStaff($pdo, 'content.manage');
        $in = Response::body();
        $keys = $in['order'] ?? [];
        if (!is_array($keys) || empty($keys)) {
            Response::error('Section order array required.', 422);
        }
        $pdo->beginTransaction();
        $stmt = $pdo->prepare("UPDATE homepage_sections SET display_order = :ord WHERE section_key = :k");
        foreach (array_values($keys) as $idx => $secKey) {
            $stmt->execute(['ord' => $idx + 1, 'k' => (string)$secKey]);
        }
        $pdo->commit();
        Auth::logAdminActivity($pdo, $admin, 'section.reorder', 'homepage_section', 'order');
        Response::ok(['message' => 'Homepage section order updated.']);
    }

    public static function saveGalleryImage(): void
    {
        $pdo = Database::getConnection();
        $admin = Auth::requireStaff($pdo, 'gallery.manage');
        $in = Response::body();
        $title = trim((string)($in['title'] ?? ''));
        $url = trim((string)($in['image_url'] ?? ''));
        if ($title === '' || $url === '') {
            Response::error('Title and image URL are required.', 422);
        }
        $pdo->prepare("INSERT INTO gallery_images (title, category_tag, image_url, caption, product_id, display_order, is_active) VALUES (:t,:ct,:u,:cap,:pid,:ord,:act)")
            ->execute([
                't' => $title,
                'ct' => $in['category_tag'] ?? 'lifestyle',
                'u' => $url,
                'cap' => $in['caption'] ?? null,
                'pid' => !empty($in['product_id']) ? (int)$in['product_id'] : null,
                'ord' => (int)($in['display_order'] ?? 10),
                'act' => array_key_exists('is_active', $in) ? (!empty($in['is_active']) ? 1 : 0) : 1,
            ]);
        $nid = (int)$pdo->lastInsertId();
        Auth::logAdminActivity($pdo, $admin, 'gallery.add', 'gallery_image', (string)$nid);
        Response::created(['id' => $nid]);
    }

    public static function updateGalleryImage(int $id): void
    {
        $pdo = Database::getConnection();
        $admin = Auth::requireStaff($pdo, 'gallery.manage');
        $in = Response::body();
        $chk = $pdo->prepare("SELECT * FROM gallery_images WHERE id = :id LIMIT 1");
        $chk->execute(['id' => $id]);
        $ex = $chk->fetch();
        if (!$ex) {
            Response::error('Gallery image not found.', 404);
        }

        $pdo->prepare("
            UPDATE gallery_images SET title=:t, category_tag=:ct, image_url=:u, caption=:cap, product_id=:pid, display_order=:ord, is_active=:act
            WHERE id=:id
        ")->execute([
            't' => trim((string)($in['title'] ?? $ex['title'])),
            'ct' => $in['category_tag'] ?? $ex['category_tag'],
            'u' => trim((string)($in['image_url'] ?? $ex['image_url'])),
            'cap' => array_key_exists('caption', $in) ? $in['caption'] : $ex['caption'],
            'pid' => array_key_exists('product_id', $in) ? (!empty($in['product_id']) ? (int)$in['product_id'] : null) : $ex['product_id'],
            'ord' => array_key_exists('display_order', $in) ? (int)$in['display_order'] : (int)$ex['display_order'],
            'act' => array_key_exists('is_active', $in) ? (!empty($in['is_active']) ? 1 : 0) : (int)$ex['is_active'],
            'id' => $id,
        ]);
        Auth::logAdminActivity($pdo, $admin, 'gallery.update', 'gallery_image', (string)$id);
        Response::ok(['message' => 'Gallery image updated.']);
    }

    public static function reorderGallery(): void
    {
        $pdo = Database::getConnection();
        $admin = Auth::requireStaff($pdo, 'gallery.manage');
        $in = Response::body();
        $ids = $in['ids'] ?? [];
        if (!is_array($ids) || empty($ids)) {
            Response::error('ids array required.', 422);
        }
        $pdo->beginTransaction();
        $stmt = $pdo->prepare("UPDATE gallery_images SET display_order = :ord WHERE id = :id");
        foreach (array_values($ids) as $idx => $gid) {
            $stmt->execute(['ord' => $idx + 1, 'id' => (int)$gid]);
        }
        $pdo->commit();
        Auth::logAdminActivity($pdo, $admin, 'gallery.reorder', 'gallery_image', 'order');
        Response::ok(['message' => 'Gallery order updated.']);
    }

    public static function deleteGalleryImage(int $id): void
    {
        $pdo = Database::getConnection();
        $admin = Auth::requireStaff($pdo, 'gallery.manage');
        $pdo->prepare("DELETE FROM gallery_images WHERE id = :id")->execute(['id' => $id]);
        Auth::logAdminActivity($pdo, $admin, 'gallery.delete', 'gallery_image', (string)$id);
        Response::ok(['message' => 'Gallery image deleted.']);
    }

    public static function newsletterSubscribers(): void
    {
        $pdo = Database::getConnection();
        Auth::requireStaff($pdo, 'content.manage');
        $rows = $pdo->query("SELECT * FROM newsletter_subscribers ORDER BY subscribed_at DESC, id DESC")->fetchAll();
        Response::ok(['subscribers' => $rows]);
    }

    public static function updateNewsletterSubscriber(int $id): void
    {
        $pdo = Database::getConnection();
        $admin = Auth::requireStaff($pdo, 'content.manage');
        $in = Response::body();
        $status = in_array(($in['status'] ?? ''), ['subscribed', 'unsubscribed'], true) ? $in['status'] : 'subscribed';
        $pdo->prepare("UPDATE newsletter_subscribers SET status = :s WHERE id = :id")->execute(['s' => $status, 'id' => $id]);
        Auth::logAdminActivity($pdo, $admin, 'newsletter.status', 'newsletter_subscriber', (string)$id, ['status' => $status]);
        Response::ok(['message' => 'Subscriber status updated.']);
    }

    public static function deleteNewsletterSubscriber(int $id): void
    {
        $pdo = Database::getConnection();
        $admin = Auth::requireStaff($pdo, 'content.manage');
        $pdo->prepare("DELETE FROM newsletter_subscribers WHERE id = :id")->execute(['id' => $id]);
        Auth::logAdminActivity($pdo, $admin, 'newsletter.delete', 'newsletter_subscriber', (string)$id);
        Response::ok(['message' => 'Subscriber removed.']);
    }

    public static function exportNewsletterCsv(): never
    {
        $pdo = Database::getConnection();
        Auth::requireStaff($pdo, 'content.manage');
        $rows = $pdo->query("SELECT id, email, status, subscribed_at FROM newsletter_subscribers ORDER BY subscribed_at DESC")->fetchAll();
        header('Content-Type: text/csv; charset=UTF-8');
        header('Content-Disposition: attachment; filename="primova-newsletter-' . date('Ymd-His') . '.csv"');
        $out = fopen('php://output', 'w');
        fputcsv($out, ['ID', 'Email', 'Status', 'Subscribed At']);
        foreach ($rows as $r) {
            fputcsv($out, array_values($r));
        }
        fclose($out);
        exit;
    }

    public static function updateContentPage(string $slug): void
    {
        $pdo = Database::getConnection();
        $admin = Auth::requireStaff($pdo, 'content.manage');
        $in = Response::body();

        $chk = $pdo->prepare("SELECT * FROM content_pages WHERE slug = :s LIMIT 1");
        $chk->execute(['s' => $slug]);
        $ex = $chk->fetch();
        if (!$ex) {
            Response::error('Content page not found.', 404);
        }

        $sectionsJson = isset($in['sections']) ? json_encode($in['sections'], JSON_UNESCAPED_UNICODE) : $ex['sections_json'];
        $status = in_array(($in['status'] ?? $ex['status']), ['draft', 'published'], true) ? ($in['status'] ?? $ex['status']) : $ex['status'];

        $pdo->prepare("UPDATE content_pages SET title=:t, subtitle=:sub, sections_json=:sj, status=:st, client_approval_note=:can, updated_by_user_id=:uid WHERE slug=:s")
            ->execute([
                't' => trim((string)($in['title'] ?? $ex['title'])),
                'sub' => $in['subtitle'] ?? $ex['subtitle'],
                'sj' => $sectionsJson,
                'st' => $status,
                'can' => $in['client_approval_note'] ?? $ex['client_approval_note'],
                'uid' => $admin['id'],
                's' => $slug,
            ]);

        Auth::logAdminActivity($pdo, $admin, 'page.update', 'content_page', $slug, ['status' => $status]);
        Response::ok(['message' => "Content page '{$slug}' updated."]);
    }

    public static function updateSettings(): void
    {
        $pdo = Database::getConnection();
        $admin = Auth::requireStaff($pdo, 'settings.manage');
        $in = Response::body();

        $pdo->beginTransaction();
        try {
            if (is_array($in['settings'] ?? null)) {
                $stmt = $pdo->prepare("INSERT INTO site_settings (setting_key, setting_value) VALUES (:k, :v) ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)");
                foreach ($in['settings'] as $k => $v) {
                    $stmt->execute(['k' => (string)$k, 'v' => (string)$v]);
                }
            }
            if (is_array($in['shippingZones'] ?? null)) {
                $zStmt = $pdo->prepare("UPDATE shipping_zones SET standard_shipping_paise=:sp, free_shipping_threshold_paise=:fp, estimated_days_label=:ed, is_serviceable=:isv WHERE id=:id");
                foreach ($in['shippingZones'] as $z) {
                    if (!empty($z['id'])) {
                        $zStmt->execute([
                            'sp' => max(0, (int)($z['standard_shipping_paise'] ?? 0)),
                            'fp' => max(0, (int)($z['free_shipping_threshold_paise'] ?? 0)),
                            'ed' => (string)($z['estimated_days_label'] ?? ''),
                            'isv' => !empty($z['is_serviceable']) ? 1 : 0,
                            'id' => (int)$z['id'],
                        ]);
                    }
                }
            }
            Auth::logAdminActivity($pdo, $admin, 'settings.update', 'site_settings', 'global');
            $pdo->commit();
            Response::ok(['message' => 'Store settings saved.']);
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            Response::error('Failed to save settings: ' . $e->getMessage(), 422);
        }
    }

    public static function staffAndRoles(): void
    {
        $pdo = Database::getConnection();
        Auth::requireStaff($pdo, 'staff.manage');
        $staff = $pdo->query("
            SELECT u.id, u.name, u.email, u.phone, u.status, u.admin_role_id, u.last_login_at, u.created_at,
                   ar.slug AS role_slug, ar.name AS role_name
            FROM users u
            LEFT JOIN admin_roles ar ON ar.id = u.admin_role_id
            WHERE u.role = 'staff' AND u.deleted_at IS NULL
            ORDER BY u.id ASC
        ")->fetchAll();
        $roles = $pdo->query("SELECT * FROM admin_roles ORDER BY id ASC")->fetchAll();
        foreach ($roles as &$r) {
            $p = $pdo->prepare("SELECT permission_key FROM role_permissions WHERE role_id = :rid ORDER BY permission_key ASC");
            $p->execute(['rid' => $r['id']]);
            $r['permissions'] = array_column($p->fetchAll(), 'permission_key');
        }
        Response::ok(['staff' => $staff, 'roles' => $roles]);
    }

    public static function createStaff(): void
    {
        $pdo = Database::getConnection();
        $admin = Auth::requireStaff($pdo, 'staff.manage');
        $in = Response::body();
        $name = trim((string)($in['name'] ?? ''));
        $email = strtolower(trim((string)($in['email'] ?? '')));
        $password = (string)($in['password'] ?? '');
        $roleId = (int)($in['adminRoleId'] ?? 0);

        if ($name === '' || !filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($password) < 8 || $roleId <= 0) {
            Response::error('Name, valid email, password (min 8 chars), and staff role are required.', 422);
        }

        $dup = $pdo->prepare("SELECT id FROM users WHERE email = :e LIMIT 1");
        $dup->execute(['e' => $email]);
        if ($dup->fetch()) {
            Response::error('An account with this email already exists.', 409);
        }

        $hash = password_hash($password, PASSWORD_BCRYPT);
        $pdo->prepare("INSERT INTO users (name, email, phone, password_hash, role, admin_role_id, status) VALUES (:n,:e,:p,:h,'staff',:rid,'active')")
            ->execute(['n' => $name, 'e' => $email, 'p' => $in['phone'] ?? null, 'h' => $hash, 'rid' => $roleId]);
        $nid = (int)$pdo->lastInsertId();
        Auth::logAdminActivity($pdo, $admin, 'staff.create', 'user', (string)$nid, ['email' => $email, 'roleId' => $roleId]);
        Response::created(['id' => $nid]);
    }

    public static function updateStaff(int $id): void
    {
        $pdo = Database::getConnection();
        $admin = Auth::requireStaff($pdo, 'staff.manage');
        $in = Response::body();

        $chk = $pdo->prepare("SELECT * FROM users WHERE id = :id AND role = 'staff'");
        $chk->execute(['id' => $id]);
        $ex = $chk->fetch();
        if (!$ex) {
            Response::error('Staff user not found.', 404);
        }

        $roleId = isset($in['adminRoleId']) ? (int)$in['adminRoleId'] : (int)$ex['admin_role_id'];
        $status = in_array(($in['status'] ?? $ex['status']), ['active', 'inactive'], true) ? ($in['status'] ?? $ex['status']) : $ex['status'];

        if ($id === (int)$admin['id'] && $status !== 'active') {
            Response::error('You cannot deactivate your own active admin account.', 422);
        }
        if ((int)$ex['admin_role_id'] === 1 && $ex['status'] === 'active' && ($status !== 'active' || $roleId !== 1)) {
            $supCount = (int)$pdo->query("SELECT COUNT(*) FROM users WHERE role = 'staff' AND admin_role_id = 1 AND status = 'active' AND deleted_at IS NULL")->fetchColumn();
            if ($supCount <= 1) {
                Response::error('At least one active Super Admin account must remain.', 422);
            }
        }

        $pdo->prepare("UPDATE users SET admin_role_id = :rid, status = :st WHERE id = :id")
            ->execute(['rid' => $roleId, 'st' => $status, 'id' => $id]);

        Auth::logAdminActivity($pdo, $admin, 'staff.update', 'user', (string)$id, ['roleId' => $roleId, 'status' => $status]);
        Response::ok(['message' => 'Staff member updated.']);
    }

    public static function deleteStaff(int $id): void
    {
        $pdo = Database::getConnection();
        $admin = Auth::requireStaff($pdo, 'staff.manage');

        if ($id === (int)$admin['id']) {
            Response::error('You cannot delete your own active admin account.', 422);
        }

        $chk = $pdo->prepare("SELECT id, email, name, admin_role_id, status FROM users WHERE id = :id AND role = 'staff' AND deleted_at IS NULL LIMIT 1");
        $chk->execute(['id' => $id]);
        $ex = $chk->fetch();
        if (!$ex) {
            Response::error('Staff user not found.', 404);
        }

        if ((int)$ex['admin_role_id'] === 1 && $ex['status'] === 'active') {
            $supCount = (int)$pdo->query("SELECT COUNT(*) FROM users WHERE role = 'staff' AND admin_role_id = 1 AND status = 'active' AND deleted_at IS NULL")->fetchColumn();
            if ($supCount <= 1) {
                Response::error('At least one active Super Admin account must remain.', 422);
            }
        }

        $pdo->beginTransaction();
        try {
            $pdo->prepare("UPDATE inventory_movements SET admin_user_id = NULL WHERE admin_user_id = :id")->execute(['id' => $id]);
            $pdo->prepare("UPDATE order_status_history SET changed_by_user_id = NULL WHERE changed_by_user_id = :id")->execute(['id' => $id]);
            $pdo->prepare("UPDATE contact_enquiries SET assigned_to_user_id = NULL WHERE assigned_to_user_id = :id")->execute(['id' => $id]);
            $pdo->prepare("UPDATE content_pages SET updated_by_user_id = NULL WHERE updated_by_user_id = :id")->execute(['id' => $id]);
            $pdo->prepare("UPDATE product_labels SET verified_by_user_id = NULL WHERE verified_by_user_id = :id")->execute(['id' => $id]);
            $pdo->prepare("DELETE FROM users WHERE id = :id AND role = 'staff'")->execute(['id' => $id]);
            Auth::logAdminActivity($pdo, $admin, 'staff.delete', 'user', (string)$id, ['email' => $ex['email'], 'name' => $ex['name']]);
            $pdo->commit();
            Response::ok(['message' => "Staff account {$ex['email']} deleted."]);
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            Response::error('Failed to delete staff member: ' . $e->getMessage(), 422);
        }
    }

    public static function reports(): void
    {
        $pdo = Database::getConnection();
        Auth::requireStaff($pdo, 'reports.view');

        $salesByCategory = $pdo->query("
            SELECT c.name AS category_name, COUNT(DISTINCT oi.order_id) AS orders_count,
                   COALESCE(SUM(oi.quantity), 0) AS units_sold, COALESCE(SUM(oi.line_total_paise), 0) AS revenue_paise
            FROM categories c
            LEFT JOIN products p ON p.category_id = c.id
            LEFT JOIN order_items oi ON oi.product_id = p.id
            GROUP BY c.id ORDER BY c.display_order ASC
        ")->fetchAll();

        $enquiriesByType = $pdo->query("
            SELECT enquiry_type, COUNT(*) AS total, SUM(status = 'resolved') AS resolved
            FROM contact_enquiries GROUP BY enquiry_type ORDER BY total DESC
        ")->fetchAll();

        $inventorySummary = $pdo->query("
            SELECT c.name AS category_name, COUNT(pv.id) AS variants_count,
                   COALESCE(SUM(i.stock_on_hand), 0) AS total_units,
                   SUM(i.stock_on_hand <= i.low_stock_threshold) AS low_stock_variants
            FROM categories c
            INNER JOIN products p ON p.category_id = c.id AND p.deleted_at IS NULL
            INNER JOIN product_variants pv ON pv.product_id = p.id AND pv.deleted_at IS NULL
            INNER JOIN inventory i ON i.variant_id = pv.id
            GROUP BY c.id ORDER BY c.display_order ASC
        ")->fetchAll();

        Response::ok([
            'salesByCategory' => $salesByCategory,
            'enquiriesByType' => $enquiriesByType,
            'inventorySummary' => $inventorySummary,
        ]);
    }

    public static function auditLogs(): void
    {
        $pdo = Database::getConnection();
        Auth::requireStaff($pdo, 'audit.view');
        $logs = $pdo->query("SELECT * FROM admin_activity_logs ORDER BY created_at DESC, id DESC LIMIT 200")->fetchAll();
        Response::ok(['logs' => $logs]);
    }

    public static function markNotificationsRead(): void
    {
        $pdo = Database::getConnection();
        Auth::requireStaff($pdo, 'dashboard.view');
        $in = Response::body();
        if (!empty($in['id'])) {
            $pdo->prepare("UPDATE notifications SET is_read = 1 WHERE id = :id")->execute(['id' => (int)$in['id']]);
        } else {
            $pdo->exec("UPDATE notifications SET is_read = 1");
        }
        Response::ok(['message' => 'Notifications marked as read.']);
    }
}
