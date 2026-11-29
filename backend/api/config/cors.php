<?php
/**
 * FLOOF(TM) BY M/S PRIMOVA FOODS — CORS & Security Headers
 */
declare(strict_types=1);

namespace Floof\Config;

class Cors
{
    public static function handle(bool $isFileUploadOrBinary = false): void
    {
        $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
        $allowedRaw = Env::get('ALLOWED_ORIGINS', 'http://localhost:3000,http://127.0.0.1:3000');
        $allowed = array_filter(array_map('trim', explode(',', $allowedRaw)));

        if ($origin && in_array($origin, $allowed, true)) {
            header("Access-Control-Allow-Origin: {$origin}");
            header('Vary: Origin');
        } elseif (!$origin && !empty($allowed)) {
            header('Access-Control-Allow-Origin: ' . $allowed[0]);
        }

        header('Access-Control-Allow-Credentials: true');
        header('Access-Control-Allow-Methods: GET, POST, PUT, PATCH, DELETE, OPTIONS');
        header('Access-Control-Allow-Headers: Content-Type, Authorization, X-Requested-With, X-Guest-Cart-Token');
        header('Access-Control-Max-Age: 86400');
        header('X-Content-Type-Options: nosniff');
        header('X-Frame-Options: SAMEORIGIN');
        header('Referrer-Policy: strict-origin-when-cross-origin');

        if (!$isFileUploadOrBinary) {
            header('Content-Type: application/json; charset=UTF-8');
        }

        if (($_SERVER['REQUEST_METHOD'] ?? 'GET') === 'OPTIONS') {
            http_response_code(204);
            exit;
        }
    }
}
