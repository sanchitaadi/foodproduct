<?php
/**
 * FLOOF(TM) BY M/S PRIMOVA FOODS — Auth, RBAC & Audit Logger
 */
declare(strict_types=1);

namespace Floof\Config;

use PDO;
use RuntimeException;

class Auth
{
    private static function getSecret(): string
    {
        $secret = Env::get('APP_SECRET');
        if ($secret && strlen($secret) >= 24 && !str_contains($secret, 'CHANGE_THIS')) {
            return $secret;
        }
        $secretFile = dirname(__DIR__, 2) . '/storage/.app_secret';
        if (is_file($secretFile)) {
            $stored = trim((string)file_get_contents($secretFile));
            if (strlen($stored) >= 24) {
                return $stored;
            }
        }
        if (Env::get('APP_ENV', 'production') !== 'production') {
            if (!is_dir(dirname($secretFile))) {
                @mkdir(dirname($secretFile), 0750, true);
            }
            $generated = bin2hex(random_bytes(32));
            @file_put_contents($secretFile, $generated);
            return $generated;
        }
        throw new RuntimeException('APP_SECRET must be configured in backend/.env for production.', 500);
    }

    private static function b64UrlEncode(string $data): string
    {
        return rtrim(strtr(base64_encode($data), '+/', '-_'), '=');
    }

    private static function b64UrlDecode(string $data): string
    {
        $pad = strlen($data) % 4;
        if ($pad > 0) {
            $data .= str_repeat('=', 4 - $pad);
        }
        return (string)base64_decode(strtr($data, '-_', '+/'));
    }

    public static function generateToken(array $payload, int $ttlSeconds = 604800): string
    {
        $header = self::b64UrlEncode((string)json_encode(['typ' => 'JWT', 'alg' => 'HS256']));
        $payload['iat'] = time();
        $payload['exp'] = time() + $ttlSeconds;
        $body = self::b64UrlEncode((string)json_encode($payload));
        $sig = self::b64UrlEncode(hash_hmac('sha256', "{$header}.{$body}", self::getSecret(), true));
        return "{$header}.{$body}.{$sig}";
    }

    public static function verifyToken(string $token): ?array
    {
        $parts = explode('.', $token);
        if (count($parts) !== 3) {
            return null;
        }
        [$header, $body, $sig] = $parts;
        $expected = self::b64UrlEncode(hash_hmac('sha256', "{$header}.{$body}", self::getSecret(), true));
        if (!hash_equals($expected, $sig)) {
            return null;
        }
        $decoded = json_decode(self::b64UrlDecode($body), true);
        if (!is_array($decoded) || ($decoded['exp'] ?? 0) < time()) {
            return null;
        }
        return $decoded;
    }

    public static function getBearerToken(): ?string
    {
        $authHeader = $_SERVER['HTTP_AUTHORIZATION'] ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '';
        if ($authHeader === '' && function_exists('getallheaders')) {
            $headers = getallheaders();
            $authHeader = $headers['Authorization'] ?? $headers['authorization'] ?? '';
        }
        if (preg_match('/Bearer\s+(\S+)/i', (string)$authHeader, $m)) {
            return $m[1];
        }
        return null;
    }

    public static function optionalUser(PDO $pdo): ?array
    {
        $token = self::getBearerToken();
        if (!$token) {
            return null;
        }
        $payload = self::verifyToken($token);
        if (!$payload || empty($payload['id'])) {
            return null;
        }
        return self::loadUserWithPermissions($pdo, (int)$payload['id']);
    }

    public static function requireUser(PDO $pdo): array
    {
        $user = self::optionalUser($pdo);
        if (!$user) {
            Response::error('Authentication required.', 401);
        }
        if (($user['status'] ?? '') !== 'active') {
            Response::error('Account is inactive or suspended.', 403);
        }
        return $user;
    }

    public static function requireStaff(PDO $pdo, ?string $permissionKey = null): array
    {
        $user = self::requireUser($pdo);
        if (($user['role'] ?? '') !== 'staff' || empty($user['admin_role_id'])) {
            Response::error('Staff authorization required.', 403);
        }
        if ($permissionKey !== null && ($user['admin_role_slug'] ?? '') !== 'super_admin') {
            $perms = $user['permissions'] ?? [];
            if (!in_array($permissionKey, $perms, true)) {
                Response::error("Access denied: missing permission '{$permissionKey}'.", 403);
            }
        }
        return $user;
    }

    public static function loadUserWithPermissions(PDO $pdo, int $userId): ?array
    {
        $stmt = $pdo->prepare("
            SELECT u.id, u.name, u.email, u.phone, u.role, u.admin_role_id, u.status, u.gstin, u.created_at,
                   ar.slug AS admin_role_slug, ar.name AS admin_role_name
            FROM users u
            LEFT JOIN admin_roles ar ON ar.id = u.admin_role_id
            WHERE u.id = :id AND u.deleted_at IS NULL
            LIMIT 1
        ");
        $stmt->execute(['id' => $userId]);
        $user = $stmt->fetch();
        if (!$user) {
            return null;
        }
        $user['id'] = (int)$user['id'];
        $user['admin_role_id'] = $user['admin_role_id'] !== null ? (int)$user['admin_role_id'] : null;
        $user['permissions'] = [];
        if ($user['admin_role_id']) {
            $pStmt = $pdo->prepare("SELECT permission_key FROM role_permissions WHERE role_id = :rid");
            $pStmt->execute(['rid' => $user['admin_role_id']]);
            $user['permissions'] = array_column($pStmt->fetchAll(), 'permission_key');
        }
        return $user;
    }

    public static function logAdminActivity(PDO $pdo, array $admin, string $action, string $entityType, ?string $entityId = null, array $details = []): void
    {
        try {
            $stmt = $pdo->prepare("
                INSERT INTO admin_activity_logs (admin_user_id, admin_email, action, entity_type, entity_id, details_json, ip_address)
                VALUES (:uid, :email, :action, :etype, :eid, :details, :ip)
            ");
            $stmt->execute([
                'uid' => $admin['id'],
                'email' => $admin['email'],
                'action' => $action,
                'etype' => $entityType,
                'eid' => $entityId,
                'details' => json_encode($details, JSON_UNESCAPED_UNICODE),
                'ip' => $_SERVER['REMOTE_ADDR'] ?? null,
            ]);
        } catch (\Throwable) {
            // Do not break primary workflow on non-critical audit insert
        }
    }
}
