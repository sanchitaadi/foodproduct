<?php
declare(strict_types=1);

/**
 * Generates frontend/public/static-api/snapshot.json from the live Primova Foods database.
 * Contains ONLY public storefront catalogue, CMS pages, banners, settings, shipping zones,
 * and active coupon metadata (ZERO customer PII, emails, orders, or password hashes).
 */

require_once dirname(__DIR__) . '/api/config/env.php';
require_once dirname(__DIR__) . '/api/config/db.php';
require_once dirname(__DIR__) . '/api/config/response.php';
require_once dirname(__DIR__) . '/api/controllers/CatalogController.php';

use Floof\Config\Database;
use Floof\Controllers\CatalogController;

$pdo = Database::getConnection();

// 1. Banners & Sections
$banners = $pdo->query("SELECT * FROM homepage_banners WHERE is_active = 1 ORDER BY display_order ASC, id ASC")->fetchAll();
$sectionsRaw = $pdo->query("SELECT * FROM homepage_sections WHERE is_active = 1 ORDER BY display_order ASC, id ASC")->fetchAll();
$sections = [];
$sectionsOrdered = [];
foreach ($sectionsRaw as $s) {
    $item = [
        'sectionKey' => $s['section_key'],
        'heading' => $s['heading'],
        'subheading' => $s['subheading'],
        'bodyText' => $s['body_text'],
        'ctaLabel' => $s['cta_label'],
        'ctaLink' => $s['cta_link'],
        'config' => $s['config_json'] ? json_decode((string)$s['config_json'], true) : null,
        'displayOrder' => (int)$s['display_order'],
        'isActive' => (bool)$s['is_active'],
    ];
    $sections[$s['section_key']] = $item;
    $sectionsOrdered[] = $item;
}

// 2. Categories
$catRows = $pdo->query("
    SELECT c.*,
           (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id AND p.publish_status = 'published' AND p.deleted_at IS NULL) AS product_count
    FROM categories c
    WHERE c.is_active = 1
    ORDER BY c.display_order ASC, c.id ASC
")->fetchAll();
$categories = array_map(static fn(array $c): array => [
    'id' => (int)$c['id'],
    'name' => $c['name'],
    'slug' => $c['slug'],
    'tagline' => $c['tagline'],
    'description' => $c['description'],
    'heroImage' => $c['hero_image'],
    'promoTitle' => $c['promo_title'],
    'promoCopy' => $c['promo_copy'],
    'displayOrder' => (int)$c['display_order'],
    'productCount' => (int)$c['product_count'],
], $catRows);

// 3. All 28 Products (hydrated identically to CatalogController)
$allRows = $pdo->query("
    SELECT p.*, c.name AS category_name, c.slug AS category_slug,
           b.name AS brand_name, b.legal_entity AS brand_legal_entity
    FROM products p
    JOIN categories c ON c.id = p.category_id
    JOIN brands b ON b.id = p.brand_id
    WHERE p.deleted_at IS NULL
    ORDER BY p.display_order ASC, p.id ASC
")->fetchAll();
$allProducts = CatalogController::hydrateProducts($pdo, $allRows, false);
$publishedProducts = array_values(array_filter(
    $allProducts,
    static fn(array $p): bool => ($p['publishStatus'] ?? '') === 'published'
));

// 4. Lifestyle Gallery (exact snake_case schema matching StorefrontController)
$gallery = $pdo->query("
    SELECT g.*, p.slug AS product_slug, p.name AS product_name
    FROM gallery_images g
    LEFT JOIN products p ON p.id = g.product_id
    WHERE g.is_active = 1
    ORDER BY g.display_order ASC, g.id ASC
")->fetchAll();

// 5. Settings
$settingsRows = $pdo->query("SELECT setting_key, setting_value, setting_group FROM site_settings")->fetchAll();
$settings = [];
foreach ($settingsRows as $r) {
    $settings[$r['setting_key']] = $r['setting_value'];
}

// 6. Approved global reviews (public non-PII, exact StorefrontController schema)
$reviewRows = [];
try {
    $reviewRows = $pdo->query("
        SELECT r.id, r.product_id, r.author_name, r.author_city, r.rating, r.title, r.comment, r.is_verified_buyer, r.status, r.created_at,
               p.name AS product_name, p.slug AS product_slug
        FROM reviews r
        INNER JOIN products p ON p.id = r.product_id AND p.publish_status = 'published' AND p.deleted_at IS NULL
        WHERE r.status = 'approved'
        ORDER BY r.created_at DESC
        LIMIT 12
    ")->fetchAll();
} catch (\Throwable $e) {
    $reviewRows = [];
}

// 7. CMS Content Pages
$pages = [];
$pageRows = $pdo->query("SELECT * FROM content_pages ORDER BY id ASC")->fetchAll();
foreach ($pageRows as $pg) {
    $pages[$pg['slug']] = [
        'page' => [
            'id' => (int)$pg['id'],
            'slug' => $pg['slug'],
            'title' => $pg['title'],
            'subtitle' => $pg['subtitle'],
            'sections' => json_decode((string)$pg['sections_json'], true) ?: [],
            'status' => $pg['status'],
            'clientApprovalNote' => $pg['client_approval_note'],
            'updatedAt' => $pg['updated_at'],
        ],
        'settings' => $settings,
    ];
}

// 8. Public Brands, Active Coupons & Shipping Zones
$brands = $pdo->query("SELECT id, name, slug, legal_entity, tagline, description, is_active FROM brands ORDER BY id ASC")->fetchAll();
$coupons = $pdo->query("SELECT id, code, description, discount_type, discount_value, min_order_paise, max_discount_paise, is_active FROM coupons WHERE is_active = 1 ORDER BY id ASC")->fetchAll();
$shippingZones = $pdo->query("SELECT id, zone_name, state_name, pincode_prefix, standard_shipping_paise, free_shipping_threshold_paise, estimated_days_label, is_serviceable FROM shipping_zones ORDER BY id ASC")->fetchAll();

$snapshot = [
    'generatedAt' => date('c'),
    'mode' => 'static_snapshot',
    'bootstrap' => [
        'success' => true,
        'banners' => $banners,
        'sections' => $sections,
        'sectionsOrdered' => $sectionsOrdered,
        'categories' => $categories,
        'products' => $publishedProducts,
        'gallery' => $gallery,
        'approvedReviews' => $reviewRows,
        'settings' => $settings,
    ],
    'allProducts' => $allProducts,
    'pages' => $pages,
    'brands' => $brands,
    'coupons' => $coupons,
    'shippingZones' => $shippingZones,
];

$outDir = dirname(__DIR__, 2) . '/frontend/public/static-api';
if (!is_dir($outDir)) {
    mkdir($outDir, 0775, true);
}
$outFile = $outDir . '/snapshot.json';
file_put_contents($outFile, json_encode($snapshot, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES));

echo "SNAPSHOT_OK FILE={$outFile} BYTES=" . filesize($outFile)
    . " PUBLISHED=" . count($publishedProducts)
    . " ALL=" . count($allProducts)
    . " PAGES=" . count($pages)
    . " GALLERY=" . count($gallery) . "\n";
