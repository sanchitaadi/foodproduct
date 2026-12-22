<?php
/**
 * FLOOF(TM) BY M/S PRIMOVA FOODS — Customer & Staff Auth + Account Management
 */
declare(strict_types=1);

namespace Floof\Controllers;

use Floof\Config\Auth;
use Floof\Config\Database;
use Floof\Config\Response;
use PDO;

class AuthController
{
    public static function register(): void
    {
        $pdo = Database::getConnection();
        $input = Response::body();
        $name = trim((string)($input['name'] ?? ''));
        $email = strtolower(trim((string)($input['email'] ?? '')));
        $phone = trim((string)($input['phone'] ?? ''));
        $password = (string)($input['password'] ?? '');

        if (mb_strlen($name) < 2 || !filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($password) < 6) {
            Response::error('Please provide a valid name, email, and password (min 6 characters).', 422);
        }

        $chk = $pdo->prepare("SELECT id FROM users WHERE email = :email LIMIT 1");
        $chk->execute(['email' => $email]);
        if ($chk->fetch()) {
            Response::error('An account with this email already exists.', 409);
        }

        $hash = password_hash($password, PASSWORD_BCRYPT);
        $stmt = $pdo->prepare("
            INSERT INTO users (name, email, phone, password_hash, role, status)
            VALUES (:name, :email, :phone, :hash, 'customer', 'active')
        ");
        $stmt->execute([
            'name' => $name,
            'email' => $email,
            'phone' => $phone !== '' ? $phone : null,
            'hash' => $hash,
        ]);
        $userId = (int)$pdo->lastInsertId();
        $user = Auth::loadUserWithPermissions($pdo, $userId);
        $token = Auth::generateToken(['id' => $userId, 'role' => $user['role']]);

        Response::created([
            'message' => 'Account registered successfully.',
            'token' => $token,
            'user' => $user,
        ]);
    }

    public static function login(bool $requireStaff = false): void
    {
        $pdo = Database::getConnection();
        $input = Response::body();
        $email = strtolower(trim((string)($input['email'] ?? '')));
        $password = (string)($input['password'] ?? '');

        if ($email === '' || $password === '') {
            Response::error('Email and password are required.', 422);
        }

        $stmt = $pdo->prepare("SELECT * FROM users WHERE email = :email AND deleted_at IS NULL LIMIT 1");
        $stmt->execute(['email' => $email]);
        $row = $stmt->fetch();

        if (!$row || !password_verify($password, (string)$row['password_hash'])) {
            Response::error('Invalid email or password.', 401);
        }
        if ($row['status'] !== 'active') {
            Response::error('This account is currently inactive.', 403);
        }
        if ($requireStaff && ($row['role'] !== 'staff' || empty($row['admin_role_id']))) {
            Response::error('Unauthorized: Admin panel requires staff access.', 403);
        }

        $pdo->prepare("UPDATE users SET last_login_at = NOW() WHERE id = :id")->execute(['id' => $row['id']]);
        $user = Auth::loadUserWithPermissions($pdo, (int)$row['id']);
        $token = Auth::generateToken(['id' => (int)$row['id'], 'role' => $user['role']]);

        Response::ok([
            'message' => 'Signed in successfully.',
            'token' => $token,
            'user' => $user,
        ]);
    }

    public static function forgotPassword(): void
    {
        $pdo = Database::getConnection();
        $input = Response::body();
        $email = strtolower(trim((string)($input['email'] ?? '')));
        if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
            Response::error('Please provide a valid email address.', 422);
        }

        $stmt = $pdo->prepare("SELECT id, name, email FROM users WHERE email = :email AND deleted_at IS NULL LIMIT 1");
        $stmt->execute(['email' => $email]);
        $user = $stmt->fetch();

        if ($user) {
            $rawToken = bin2hex(random_bytes(16));
            $tokenHash = hash('sha256', $rawToken);
            $upd = $pdo->prepare("UPDATE users SET reset_token_hash = :th, reset_expires_at = DATE_ADD(NOW(), INTERVAL 30 MINUTE) WHERE id = :id");
            $upd->execute(['th' => $tokenHash, 'id' => $user['id']]);

            Response::dispatchMail(
                $user['email'],
                'PRIMOVA Foods Password Reset Request',
                "Hello {$user['name']},\n\nUse this password reset code within 30 minutes:\n{$rawToken}\n\nIf you did not request this, ignore this email."
            );
        }

        Response::ok([
            'message' => 'If an account matches that email, password reset instructions have been sent.',
        ]);
    }

    public static function resetPassword(): void
    {
        $pdo = Database::getConnection();
        $input = Response::body();
        $email = strtolower(trim((string)($input['email'] ?? '')));
        $token = trim((string)($input['token'] ?? ''));
        $newPassword = (string)($input['password'] ?? '');

        if (!filter_var($email, FILTER_VALIDATE_EMAIL) || $token === '' || mb_strlen($newPassword) < 6) {
            Response::error('Email, reset code, and new password (min 6 chars) are required.', 422);
        }

        $tokenHash = hash('sha256', $token);
        $stmt = $pdo->prepare("
            SELECT id FROM users
            WHERE email = :email AND reset_token_hash = :th AND reset_expires_at >= NOW() AND deleted_at IS NULL
            LIMIT 1
        ");
        $stmt->execute(['email' => $email, 'th' => $tokenHash]);
        $user = $stmt->fetch();
        if (!$user) {
            Response::error('Invalid or expired password reset code.', 422);
        }

        $hash = password_hash($newPassword, PASSWORD_BCRYPT);
        $pdo->prepare("UPDATE users SET password_hash = :h, reset_token_hash = NULL, reset_expires_at = NULL WHERE id = :id")
            ->execute(['h' => $hash, 'id' => $user['id']]);

        Response::ok(['message' => 'Password updated successfully. You can now sign in.']);
    }

    public static function me(): void
    {
        $pdo = Database::getConnection();
        $user = Auth::requireUser($pdo);

        $addrStmt = $pdo->prepare("SELECT * FROM addresses WHERE user_id = :uid ORDER BY is_default DESC, id ASC");
        $addrStmt->execute(['uid' => $user['id']]);
        $addresses = $addrStmt->fetchAll();

        Response::ok([
            'user' => $user,
            'addresses' => $addresses,
        ]);
    }

    public static function updateProfile(): void
    {
        $pdo = Database::getConnection();
        $user = Auth::requireUser($pdo);
        $input = Response::body();

        $name = trim((string)($input['name'] ?? $user['name']));
        $phone = trim((string)($input['phone'] ?? ($user['phone'] ?? '')));
        $gstin = trim((string)($input['gstin'] ?? ($user['gstin'] ?? '')));

        if (mb_strlen($name) < 2) {
            Response::error('Name must be at least 2 characters.', 422);
        }

        $pdo->prepare("UPDATE users SET name = :n, phone = :p, gstin = :g WHERE id = :id")
            ->execute([
                'n' => $name,
                'p' => $phone !== '' ? $phone : null,
                'g' => $gstin !== '' ? $gstin : null,
                'id' => $user['id'],
            ]);

        Response::ok([
            'message' => 'Profile updated.',
            'user' => Auth::loadUserWithPermissions($pdo, $user['id']),
        ]);
    }

    public static function addresses(): void
    {
        $pdo = Database::getConnection();
        $user = Auth::requireUser($pdo);
        $stmt = $pdo->prepare("SELECT * FROM addresses WHERE user_id = :uid ORDER BY is_default DESC, id ASC");
        $stmt->execute(['uid' => $user['id']]);
        Response::ok(['addresses' => $stmt->fetchAll()]);
    }

    public static function createAddress(): void
    {
        $pdo = Database::getConnection();
        $user = Auth::requireUser($pdo);
        $input = Response::body();

        $fullName = trim((string)($input['fullName'] ?? ''));
        $phone = trim((string)($input['phone'] ?? ''));
        $street = trim((string)($input['street'] ?? ''));
        $landmark = trim((string)($input['landmark'] ?? ''));
        $city = trim((string)($input['city'] ?? ''));
        $state = trim((string)($input['state'] ?? ''));
        $pincode = trim((string)($input['pincode'] ?? ''));
        $label = in_array(($input['label'] ?? 'Home'), ['Home', 'Work', 'Other'], true) ? $input['label'] : 'Home';
        $isDefault = !empty($input['isDefault']) ? 1 : 0;

        if ($fullName === '' || $phone === '' || $street === '' || $city === '' || $state === '' || !preg_match('/^\d{6}$/', $pincode)) {
            Response::error('Please complete all required address fields and a valid 6-digit PIN code.', 422);
        }

        $pdo->beginTransaction();
        try {
            if ($isDefault) {
                $pdo->prepare("UPDATE addresses SET is_default = 0 WHERE user_id = :uid")->execute(['uid' => $user['id']]);
            } else {
                $cnt = $pdo->prepare("SELECT COUNT(*) FROM addresses WHERE user_id = :uid");
                $cnt->execute(['uid' => $user['id']]);
                if ((int)$cnt->fetchColumn() === 0) {
                    $isDefault = 1;
                }
            }

            $stmt = $pdo->prepare("
                INSERT INTO addresses (user_id, label, full_name, phone, street_line1, landmark, city, state, pincode, is_default)
                VALUES (:uid, :lbl, :fn, :ph, :st, :lm, :ct, :stt, :pin, :def)
            ");
            $stmt->execute([
                'uid' => $user['id'],
                'lbl' => $label,
                'fn' => $fullName,
                'ph' => $phone,
                'st' => $street,
                'lm' => $landmark !== '' ? $landmark : null,
                'ct' => $city,
                'stt' => $state,
                'pin' => $pincode,
                'def' => $isDefault,
            ]);
            $pdo->commit();
        } catch (\Throwable $e) {
            $pdo->rollBack();
            Response::error('Could not save address.', 500);
        }

        self::addresses();
    }

    public static function deleteAddress(int $id): void
    {
        $pdo = Database::getConnection();
        $user = Auth::requireUser($pdo);
        $pdo->prepare("DELETE FROM addresses WHERE id = :id AND user_id = :uid")->execute(['id' => $id, 'uid' => $user['id']]);
        self::addresses();
    }

    public static function setDefaultAddress(int $id): void
    {
        $pdo = Database::getConnection();
        $user = Auth::requireUser($pdo);
        $pdo->beginTransaction();
        $pdo->prepare("UPDATE addresses SET is_default = 0 WHERE user_id = :uid")->execute(['uid' => $user['id']]);
        $pdo->prepare("UPDATE addresses SET is_default = 1 WHERE id = :id AND user_id = :uid")->execute(['id' => $id, 'uid' => $user['id']]);
        $pdo->commit();
        self::addresses();
    }

    public static function wishlist(): void
    {
        $pdo = Database::getConnection();
        $user = Auth::requireUser($pdo);
        $stmt = $pdo->prepare("
            SELECT p.*, c.name AS category_name, c.slug AS category_slug, b.name AS brand_name, b.legal_entity AS brand_legal_entity
            FROM wishlists w
            INNER JOIN wishlist_items wi ON wi.wishlist_id = w.id
            INNER JOIN products p ON p.id = wi.product_id AND p.publish_status = 'published' AND p.deleted_at IS NULL
            INNER JOIN categories c ON c.id = p.category_id
            INNER JOIN brands b ON b.id = p.brand_id
            WHERE w.user_id = :uid
            ORDER BY wi.created_at DESC
        ");
        $stmt->execute(['uid' => $user['id']]);
        $products = CatalogController::hydrateProducts($pdo, $stmt->fetchAll());
        Response::ok([
            'items' => $products,
            'productIds' => array_column($products, 'id'),
        ]);
    }

    public static function toggleWishlist(): void
    {
        $pdo = Database::getConnection();
        $user = Auth::requireUser($pdo);
        $input = Response::body();
        $productId = (int)($input['productId'] ?? $input['product_id'] ?? 0);
        if ($productId <= 0) {
            Response::error('Valid productId is required.', 422);
        }

        $wlStmt = $pdo->prepare("SELECT id FROM wishlists WHERE user_id = :uid LIMIT 1");
        $wlStmt->execute(['uid' => $user['id']]);
        $wlId = $wlStmt->fetchColumn();
        if (!$wlId) {
            $pdo->prepare("INSERT INTO wishlists (user_id) VALUES (:uid)")->execute(['uid' => $user['id']]);
            $wlId = (int)$pdo->lastInsertId();
        }

        $chk = $pdo->prepare("SELECT id FROM wishlist_items WHERE wishlist_id = :wid AND product_id = :pid LIMIT 1");
        $chk->execute(['wid' => $wlId, 'pid' => $productId]);
        $existing = $chk->fetchColumn();
        if ($existing) {
            $pdo->prepare("DELETE FROM wishlist_items WHERE id = :id")->execute(['id' => $existing]);
            $inWishlist = false;
        } else {
            $pdo->prepare("INSERT INTO wishlist_items (wishlist_id, product_id) VALUES (:wid, :pid)")->execute(['wid' => $wlId, 'pid' => $productId]);
            $inWishlist = true;
        }

        Response::ok(['productId' => $productId, 'inWishlist' => $inWishlist]);
    }

    public static function myOrders(): void
    {
        $pdo = Database::getConnection();
        $user = Auth::requireUser($pdo);
        $stmt = $pdo->prepare("
            SELECT * FROM orders
            WHERE user_id = :uid OR LOWER(customer_email) = :email
            ORDER BY created_at DESC
        ");
        $stmt->execute(['uid' => $user['id'], 'email' => strtolower($user['email'])]);
        $orders = $stmt->fetchAll();
        foreach ($orders as &$ord) {
            $ord['items'] = CartOrderController::getOrderItems($pdo, (int)$ord['id']);
            $ord['timeline'] = CartOrderController::getOrderHistory($pdo, (int)$ord['id']);
        }
        Response::ok(['orders' => $orders]);
    }
}
