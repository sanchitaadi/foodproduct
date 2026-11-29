<?php
/**
 * FLOOF(TM) BY M/S PRIMOVA FOODS — REST API Front Controller (PHP 8.2+)
 * Deployed on cPanel Apache/LiteSpeed or local PHP built-in server.
 */
declare(strict_types=1);

spl_autoload_register(static function (string $class): void {
    $prefix = 'Floof\\';
    $baseDir = __DIR__ . '/';
    if (strncmp($prefix, $class, strlen($prefix)) !== 0) {
        return;
    }
    $rel = substr($class, strlen($prefix));
    $parts = explode('\\', $rel);
    if (count($parts) === 2) {
        $folder = strtolower($parts[0]);
        $fileMap = [
            'config\\Env' => 'config/env.php',
            'config\\Database' => 'config/db.php',
            'config\\Cors' => 'config/cors.php',
            'config\\Auth' => 'config/auth.php',
            'config\\Response' => 'config/response.php',
        ];
        $key = $folder . '\\' . $parts[1];
        $path = $baseDir . ($fileMap[$key] ?? ($folder . '/' . $parts[1] . '.php'));
        if (is_file($path)) {
            require_once $path;
        }
    }
});

$rawUri = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

// Normalize /backend/api/... or /api/... prefixes cleanly
if (preg_match('#(/api/.*)$#', $rawUri, $um)) {
    $uri = $um[1];
} else {
    $uri = '/api' . (str_starts_with($rawUri, '/') ? $rawUri : '/' . $rawUri);
}
$uri = rtrim($uri, '/') ?: '/api';

// Serve uploaded images cleanly without JSON Content-Type override
if ($method === 'GET' && preg_match('#^/api/v1/uploads/([^/]+)$#', $uri, $m)) {
    \Floof\Config\Cors::handle(true);
    \Floof\Controllers\AdminCatalogController::serveUploadedFile($m[1]);
}

$isBinaryExport = ($method === 'GET' && ($uri === '/api/v1/admin/enquiries/export' || $uri === '/api/v1/admin/newsletter/export'));
\Floof\Config\Cors::handle($isBinaryExport);

try {
    // Health endpoint
    if ($uri === '/api' || $uri === '/api/v1' || $uri === '/api/v1/health') {
        \Floof\Config\Response::ok([
            'api' => 'Floof™ by M/s Primova Foods REST API',
            'php' => PHP_VERSION,
            'paymentGateway' => 'coming_soon',
            'timestamp' => date('c'),
        ]);
    }

    // ------------------------------------------------------------
    // PUBLIC STOREFRONT & CATALOGUE
    // ------------------------------------------------------------
    if ($method === 'GET' && $uri === '/api/v1/storefront/bootstrap') {
        \Floof\Controllers\StorefrontController::bootstrap();
    }
    if ($method === 'GET' && preg_match('#^/api/v1/pages/([^/]+)$#', $uri, $m)) {
        \Floof\Controllers\StorefrontController::page($m[1]);
    }
    if ($method === 'GET' && $uri === '/api/v1/categories') {
        \Floof\Controllers\CatalogController::categories();
    }
    if ($method === 'GET' && preg_match('#^/api/v1/categories/([^/]+)$#', $uri, $m)) {
        \Floof\Controllers\CatalogController::categoryShow($m[1]);
    }
    if ($method === 'GET' && $uri === '/api/v1/products') {
        \Floof\Controllers\CatalogController::products();
    }
    if ($method === 'GET' && $uri === '/api/v1/reviews/approved') {
        \Floof\Controllers\ReviewController::approvedGlobal();
    }
    if ($method === 'GET' && preg_match('#^/api/v1/products/([^/]+)/reviews$#', $uri, $m)) {
        \Floof\Controllers\ReviewController::index($m[1]);
    }
    if ($method === 'GET' && preg_match('#^/api/v1/products/([^/]+)$#', $uri, $m)) {
        \Floof\Controllers\CatalogController::productShow($m[1]);
    }
    if ($method === 'POST' && $uri === '/api/v1/contact') {
        \Floof\Controllers\StorefrontController::submitEnquiry();
    }
    if ($method === 'POST' && $uri === '/api/v1/newsletter/subscribe') {
        \Floof\Controllers\StorefrontController::subscribeNewsletter();
    }
    if ($method === 'GET' && $uri === '/api/v1/shipping/check') {
        \Floof\Controllers\StorefrontController::checkShipping();
    }
    if ($method === 'POST' && $uri === '/api/v1/coupons/validate') {
        \Floof\Controllers\CartOrderController::validateCoupon();
    }
    if ($method === 'POST' && $uri === '/api/v1/orders') {
        \Floof\Controllers\CartOrderController::createOrder();
    }
    if ($method === 'GET' && preg_match('#^/api/v1/tracking/([^/]+)$#', $uri, $m)) {
        \Floof\Controllers\CartOrderController::trackOrder($m[1]);
    }

    // ------------------------------------------------------------
    // CUSTOMER AUTH & ACCOUNT
    // ------------------------------------------------------------
    if ($method === 'POST' && $uri === '/api/v1/auth/register') {
        \Floof\Controllers\AuthController::register();
    }
    if ($method === 'POST' && $uri === '/api/v1/auth/login') {
        \Floof\Controllers\AuthController::login(false);
    }
    if ($method === 'POST' && $uri === '/api/v1/auth/forgot-password') {
        \Floof\Controllers\AuthController::forgotPassword();
    }
    if ($method === 'POST' && $uri === '/api/v1/auth/reset-password') {
        \Floof\Controllers\AuthController::resetPassword();
    }
    if ($method === 'GET' && $uri === '/api/v1/auth/me') {
        \Floof\Controllers\AuthController::me();
    }
    if ($method === 'PATCH' && $uri === '/api/v1/auth/profile') {
        \Floof\Controllers\AuthController::updateProfile();
    }
    if ($method === 'GET' && $uri === '/api/v1/account/addresses') {
        \Floof\Controllers\AuthController::addresses();
    }
    if ($method === 'POST' && $uri === '/api/v1/account/addresses') {
        \Floof\Controllers\AuthController::createAddress();
    }
    if ($method === 'PATCH' && preg_match('#^/api/v1/account/addresses/(\d+)/default$#', $uri, $m)) {
        \Floof\Controllers\AuthController::setDefaultAddress((int)$m[1]);
    }
    if ($method === 'DELETE' && preg_match('#^/api/v1/account/addresses/(\d+)$#', $uri, $m)) {
        \Floof\Controllers\AuthController::deleteAddress((int)$m[1]);
    }
    if ($method === 'GET' && $uri === '/api/v1/account/wishlist') {
        \Floof\Controllers\AuthController::wishlist();
    }
    if ($method === 'POST' && $uri === '/api/v1/account/wishlist/toggle') {
        \Floof\Controllers\AuthController::toggleWishlist();
    }
    if ($method === 'GET' && $uri === '/api/v1/account/orders') {
        \Floof\Controllers\AuthController::myOrders();
    }
    if ($method === 'POST' && $uri === '/api/v1/reviews') {
        \Floof\Controllers\ReviewController::store();
    }

    // ------------------------------------------------------------
    // PROTECTED ADMIN RBAC ROUTES
    // ------------------------------------------------------------
    if ($method === 'POST' && $uri === '/api/v1/admin/login') {
        \Floof\Controllers\AuthController::login(true);
    }
    if ($method === 'GET' && $uri === '/api/v1/admin/dashboard') {
        \Floof\Controllers\AdminOperationsController::dashboard();
    }
    if ($method === 'POST' && $uri === '/api/v1/admin/notifications/read') {
        \Floof\Controllers\AdminOperationsController::markNotificationsRead();
    }

    // Products & Variants & Compliance
    if ($method === 'GET' && $uri === '/api/v1/admin/products') {
        \Floof\Controllers\AdminCatalogController::products();
    }
    if ($method === 'POST' && $uri === '/api/v1/admin/products') {
        \Floof\Controllers\AdminCatalogController::createProduct();
    }
    if ($method === 'PUT' && preg_match('#^/api/v1/admin/products/(\d+)$#', $uri, $m)) {
        \Floof\Controllers\AdminCatalogController::updateProduct((int)$m[1]);
    }
    if ($method === 'PATCH' && preg_match('#^/api/v1/admin/products/(\d+)/compliance$#', $uri, $m)) {
        \Floof\Controllers\AdminCatalogController::updateCompliance((int)$m[1]);
    }
    if ($method === 'DELETE' && preg_match('#^/api/v1/admin/products/(\d+)$#', $uri, $m)) {
        \Floof\Controllers\AdminCatalogController::archiveProduct((int)$m[1]);
    }
    if ($method === 'POST' && preg_match('#^/api/v1/admin/products/(\d+)/variants$#', $uri, $m)) {
        \Floof\Controllers\AdminCatalogController::addVariant((int)$m[1]);
    }
    if ($method === 'PUT' && preg_match('#^/api/v1/admin/variants/(\d+)$#', $uri, $m)) {
        \Floof\Controllers\AdminCatalogController::updateVariant((int)$m[1]);
    }
    if ($method === 'DELETE' && preg_match('#^/api/v1/admin/variants/(\d+)$#', $uri, $m)) {
        \Floof\Controllers\AdminCatalogController::deleteVariant((int)$m[1]);
    }
    if ($method === 'POST' && preg_match('#^/api/v1/admin/products/(\d+)/images/reorder$#', $uri, $m)) {
        \Floof\Controllers\AdminCatalogController::reorderProductImages((int)$m[1]);
    }

    // Categories & Brands
    if ($method === 'GET' && $uri === '/api/v1/admin/categories') {
        \Floof\Controllers\AdminCatalogController::categories();
    }
    if ($method === 'POST' && $uri === '/api/v1/admin/categories') {
        \Floof\Controllers\AdminCatalogController::saveCategory(null);
    }
    if ($method === 'PUT' && preg_match('#^/api/v1/admin/categories/(\d+)$#', $uri, $m)) {
        \Floof\Controllers\AdminCatalogController::saveCategory((int)$m[1]);
    }
    if ($method === 'GET' && $uri === '/api/v1/admin/brands') {
        \Floof\Controllers\AdminCatalogController::brands();
    }
    if ($method === 'PUT' && preg_match('#^/api/v1/admin/brands/(\d+)$#', $uri, $m)) {
        \Floof\Controllers\AdminCatalogController::updateBrand((int)$m[1]);
    }

    // Images & Uploads
    if ($method === 'GET' && $uri === '/api/v1/admin/images') {
        \Floof\Controllers\AdminCatalogController::images();
    }
    if ($method === 'POST' && $uri === '/api/v1/admin/images/upload') {
        \Floof\Controllers\AdminCatalogController::uploadImage();
    }
    if ($method === 'PATCH' && preg_match('#^/api/v1/admin/images/(\d+)$#', $uri, $m)) {
        \Floof\Controllers\AdminCatalogController::updateImage((int)$m[1]);
    }
    if ($method === 'DELETE' && preg_match('#^/api/v1/admin/images/(\d+)$#', $uri, $m)) {
        \Floof\Controllers\AdminCatalogController::deleteImage((int)$m[1]);
    }

    // Inventory
    if ($method === 'GET' && $uri === '/api/v1/admin/inventory') {
        \Floof\Controllers\AdminCatalogController::inventory();
    }
    if ($method === 'POST' && $uri === '/api/v1/admin/inventory/adjust') {
        \Floof\Controllers\AdminCatalogController::adjustInventory();
    }

    // Orders, Enquiries, Customers, Coupons, Reviews
    if ($method === 'GET' && $uri === '/api/v1/admin/orders') {
        \Floof\Controllers\AdminOperationsController::orders();
    }
    if ($method === 'PATCH' && preg_match('#^/api/v1/admin/orders/(\d+)$#', $uri, $m)) {
        \Floof\Controllers\AdminOperationsController::updateOrder((int)$m[1]);
    }
    if ($method === 'GET' && $uri === '/api/v1/admin/enquiries') {
        \Floof\Controllers\AdminOperationsController::enquiries();
    }
    if ($method === 'GET' && $uri === '/api/v1/admin/enquiries/export') {
        \Floof\Controllers\AdminOperationsController::exportEnquiries();
    }
    if ($method === 'PATCH' && preg_match('#^/api/v1/admin/enquiries/(\d+)$#', $uri, $m)) {
        \Floof\Controllers\AdminOperationsController::updateEnquiry((int)$m[1]);
    }
    if ($method === 'GET' && $uri === '/api/v1/admin/customers') {
        \Floof\Controllers\AdminOperationsController::customers();
    }
    if ($method === 'PATCH' && preg_match('#^/api/v1/admin/customers/(\d+)$#', $uri, $m)) {
        \Floof\Controllers\AdminOperationsController::updateCustomerStatus((int)$m[1]);
    }
    if ($method === 'DELETE' && preg_match('#^/api/v1/admin/customers/(\d+)$#', $uri, $m)) {
        \Floof\Controllers\AdminOperationsController::deleteCustomer((int)$m[1]);
    }
    if ($method === 'GET' && $uri === '/api/v1/admin/coupons') {
        \Floof\Controllers\AdminOperationsController::coupons();
    }
    if ($method === 'POST' && $uri === '/api/v1/admin/coupons') {
        \Floof\Controllers\AdminOperationsController::saveCoupon(null);
    }
    if ($method === 'PUT' && preg_match('#^/api/v1/admin/coupons/(\d+)$#', $uri, $m)) {
        \Floof\Controllers\AdminOperationsController::saveCoupon((int)$m[1]);
    }
    if ($method === 'DELETE' && preg_match('#^/api/v1/admin/coupons/(\d+)$#', $uri, $m)) {
        \Floof\Controllers\AdminOperationsController::deleteCoupon((int)$m[1]);
    }
    if ($method === 'GET' && $uri === '/api/v1/admin/reviews') {
        \Floof\Controllers\AdminOperationsController::reviews();
    }
    if ($method === 'PATCH' && preg_match('#^/api/v1/admin/reviews/(\d+)$#', $uri, $m)) {
        \Floof\Controllers\AdminOperationsController::updateReviewStatus((int)$m[1]);
    }

    // CMS, Banners, Sections, Gallery, Pages, Settings
    if ($method === 'GET' && $uri === '/api/v1/admin/cms') {
        \Floof\Controllers\AdminOperationsController::cmsBundle();
    }
    if ($method === 'POST' && $uri === '/api/v1/admin/banners') {
        \Floof\Controllers\AdminOperationsController::saveBanner(null);
    }
    if ($method === 'PUT' && preg_match('#^/api/v1/admin/banners/(\d+)$#', $uri, $m)) {
        \Floof\Controllers\AdminOperationsController::saveBanner((int)$m[1]);
    }
    if ($method === 'DELETE' && preg_match('#^/api/v1/admin/banners/(\d+)$#', $uri, $m)) {
        \Floof\Controllers\AdminOperationsController::deleteBanner((int)$m[1]);
    }
    if ($method === 'POST' && $uri === '/api/v1/admin/sections/reorder') {
        \Floof\Controllers\AdminOperationsController::reorderSections();
    }
    if ($method === 'PUT' && preg_match('#^/api/v1/admin/sections/([^/]+)$#', $uri, $m)) {
        \Floof\Controllers\AdminOperationsController::updateSection($m[1]);
    }
    if ($method === 'POST' && $uri === '/api/v1/admin/gallery/reorder') {
        \Floof\Controllers\AdminOperationsController::reorderGallery();
    }
    if ($method === 'POST' && $uri === '/api/v1/admin/gallery') {
        \Floof\Controllers\AdminOperationsController::saveGalleryImage();
    }
    if ($method === 'PUT' && preg_match('#^/api/v1/admin/gallery/(\d+)$#', $uri, $m)) {
        \Floof\Controllers\AdminOperationsController::updateGalleryImage((int)$m[1]);
    }
    if ($method === 'DELETE' && preg_match('#^/api/v1/admin/gallery/(\d+)$#', $uri, $m)) {
        \Floof\Controllers\AdminOperationsController::deleteGalleryImage((int)$m[1]);
    }
    if ($method === 'GET' && $uri === '/api/v1/admin/newsletter') {
        \Floof\Controllers\AdminOperationsController::newsletterSubscribers();
    }
    if ($method === 'GET' && $uri === '/api/v1/admin/newsletter/export') {
        \Floof\Controllers\AdminOperationsController::exportNewsletterCsv();
    }
    if ($method === 'PATCH' && preg_match('#^/api/v1/admin/newsletter/(\d+)$#', $uri, $m)) {
        \Floof\Controllers\AdminOperationsController::updateNewsletterSubscriber((int)$m[1]);
    }
    if ($method === 'DELETE' && preg_match('#^/api/v1/admin/newsletter/(\d+)$#', $uri, $m)) {
        \Floof\Controllers\AdminOperationsController::deleteNewsletterSubscriber((int)$m[1]);
    }
    if ($method === 'PUT' && preg_match('#^/api/v1/admin/pages/([^/]+)$#', $uri, $m)) {
        \Floof\Controllers\AdminOperationsController::updateContentPage($m[1]);
    }
    if ($method === 'PUT' && $uri === '/api/v1/admin/settings') {
        \Floof\Controllers\AdminOperationsController::updateSettings();
    }

    // Reports, Staff RBAC, Audit Logs
    if ($method === 'GET' && $uri === '/api/v1/admin/reports') {
        \Floof\Controllers\AdminOperationsController::reports();
    }
    if ($method === 'GET' && $uri === '/api/v1/admin/staff') {
        \Floof\Controllers\AdminOperationsController::staffAndRoles();
    }
    if ($method === 'POST' && $uri === '/api/v1/admin/staff') {
        \Floof\Controllers\AdminOperationsController::createStaff();
    }
    if ($method === 'PATCH' && preg_match('#^/api/v1/admin/staff/(\d+)$#', $uri, $m)) {
        \Floof\Controllers\AdminOperationsController::updateStaff((int)$m[1]);
    }
    if ($method === 'DELETE' && preg_match('#^/api/v1/admin/staff/(\d+)$#', $uri, $m)) {
        \Floof\Controllers\AdminOperationsController::deleteStaff((int)$m[1]);
    }
    if ($method === 'GET' && $uri === '/api/v1/admin/audit-logs') {
        \Floof\Controllers\AdminOperationsController::auditLogs();
    }

    \Floof\Config\Response::error("Endpoint {$method} {$uri} not found.", 404);
} catch (\Throwable $e) {
    $code = ($e->getCode() >= 400 && $e->getCode() < 600) ? (int)$e->getCode() : 500;
    \Floof\Config\Response::error($e->getMessage(), $code);
}
