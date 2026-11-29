<?php
/**
 * Local Development Router for PHP Built-in Server:
 *   php -S 127.0.0.1:8000 -t backend backend/api/router_dev.php
 */
declare(strict_types=1);

$uri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$fullPath = __DIR__ . '/..' . $uri;

// Never expose dotfiles, .env, storage, or database files over local dev server
if (preg_match('#(\.env|/storage/|/database/|\.sql$|\.log$)#i', $uri)) {
    http_response_code(403);
    echo 'Forbidden';
    exit;
}

if (is_file($fullPath) && !str_starts_with($uri, '/api')) {
    return false;
}

require __DIR__ . '/index.php';
