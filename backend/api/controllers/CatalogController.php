<?php
/**
 * FLOOF(TM) BY M/S PRIMOVA FOODS — Public Catalog & Product Hydration
 */
declare(strict_types=1);

namespace Floof\Controllers;

use Floof\Config\Database;
use Floof\Config\Response;
use PDO;

class CatalogController
{
    public static function hydrateProducts(PDO $pdo, array $rows, bool $includePendingImages = false): array
    {
        if (empty($rows)) {
            return [];
        }
        $ids = array_map(static fn($r) => (int)$r['id'], $rows);
        $in = implode(',', array_fill(0, count($ids), '?'));

        $vStmt = $pdo->prepare("
            SELECT pv.*, COALESCE(i.stock_on_hand, 0) AS stock_on_hand, COALESCE(i.stock_reserved, 0) AS stock_reserved,
                   COALESCE(i.low_stock_threshold, 10) AS low_stock_threshold
            FROM product_variants pv
            LEFT JOIN inventory i ON i.variant_id = pv.id
            WHERE pv.product_id IN ({$in}) AND pv.deleted_at IS NULL
            ORDER BY pv.is_default DESC, pv.id ASC
        ");
        $vStmt->execute($ids);
        $variantsByPid = [];
        foreach ($vStmt->fetchAll() as $v) {
            $pid = (int)$v['product_id'];
            $stockOnHand = (int)$v['stock_on_hand'];
            $stockReserved = (int)$v['stock_reserved'];
            $available = max(0, $stockOnHand - $stockReserved);
            $variantsByPid[$pid][] = [
                'id' => (int)$v['id'],
                'productId' => $pid,
                'sku' => $v['sku'],
                'title' => $v['title'],
                'packSizeLabel' => $v['pack_size_label'],
                'netQuantityValue' => $v['net_quantity_value'] !== null ? (float)$v['net_quantity_value'] : null,
                'netQuantityUnit' => $v['net_quantity_unit'],
                'weightGrams' => (int)$v['weight_grams'],
                'pricePaise' => $v['price_paise'] !== null ? (int)$v['price_paise'] : null,
                'mrpPaise' => $v['mrp_paise'] !== null ? (int)$v['mrp_paise'] : null,
                'unitSalePriceDisplay' => $v['unit_sale_price_display'],
                'isEditionVariant' => (bool)$v['is_edition_variant'],
                'editionBadge' => $v['edition_badge'],
                'editionDescription' => $v['edition_description'],
                'isDefault' => (bool)$v['is_default'],
                'isActive' => (bool)$v['is_active'],
                'confirmRequired' => (bool)$v['confirm_required'],
                'stockOnHand' => $stockOnHand,
                'stockReserved' => $stockReserved,
                'availableStock' => $available,
                'lowStockThreshold' => (int)$v['low_stock_threshold'],
            ];
        }

        $imgFilter = $includePendingImages ? "" : "AND review_status = 'approved'";
        $imgStmt = $pdo->prepare("
            SELECT * FROM product_images
            WHERE product_id IN ({$in}) {$imgFilter}
            ORDER BY FIELD(image_role, 'main', 'gallery', 'lifestyle', 'packaging', 'label', 'campaign', 'review'), display_order ASC, id ASC
        ");
        $imgStmt->execute($ids);
        $imagesByPid = [];
        foreach ($imgStmt->fetchAll() as $img) {
            $pid = (int)$img['product_id'];
            $imagesByPid[$pid][] = [
                'id' => (int)$img['id'],
                'productId' => $pid,
                'imageUrl' => $img['image_url'],
                'imageRole' => $img['image_role'],
                'altText' => $img['alt_text'],
                'reviewStatus' => $img['review_status'],
                'reviewNote' => $img['review_note'],
                'displayOrder' => (int)$img['display_order'],
            ];
        }

        $badgeStmt = $pdo->prepare("SELECT * FROM product_badges WHERE product_id IN ({$in}) ORDER BY display_order ASC, id ASC");
        $badgeStmt->execute($ids);
        $badgesByPid = [];
        foreach ($badgeStmt->fetchAll() as $b) {
            $badgesByPid[(int)$b['product_id']][] = [
                'id' => (int)$b['id'],
                'label' => $b['badge_label'],
                'type' => $b['badge_type'],
            ];
        }

        $ingStmt = $pdo->prepare("SELECT * FROM product_ingredients WHERE product_id IN ({$in})");
        $ingStmt->execute($ids);
        $ingByPid = [];
        foreach ($ingStmt->fetchAll() as $r) {
            $ingByPid[(int)$r['product_id']] = $r;
        }

        $nutStmt = $pdo->prepare("SELECT * FROM product_nutritional_facts WHERE product_id IN ({$in})");
        $nutStmt->execute($ids);
        $nutByPid = [];
        foreach ($nutStmt->fetchAll() as $r) {
            $nutByPid[(int)$r['product_id']] = $r;
        }

        $lblStmt = $pdo->prepare("SELECT * FROM product_labels WHERE product_id IN ({$in})");
        $lblStmt->execute($ids);
        $lblByPid = [];
        foreach ($lblStmt->fetchAll() as $r) {
            $lblByPid[(int)$r['product_id']] = $r;
        }

        $revStmt = $pdo->prepare("
            SELECT product_id, COUNT(*) AS cnt, COALESCE(AVG(rating), 0) AS avg_rating
            FROM reviews WHERE product_id IN ({$in}) AND status = 'approved'
            GROUP BY product_id
        ");
        $revStmt->execute($ids);
        $revByPid = [];
        foreach ($revStmt->fetchAll() as $r) {
            $revByPid[(int)$r['product_id']] = [
                'count' => (int)$r['cnt'],
                'averageRating' => round((float)$r['avg_rating'], 2),
            ];
        }

        $out = [];
        foreach ($rows as $row) {
            $pid = (int)$row['id'];
            $vars = $variantsByPid[$pid] ?? [];
            $imgs = $imagesByPid[$pid] ?? [];
            $mainImg = null;
            foreach ($imgs as $im) {
                if ($im['imageRole'] === 'main') {
                    $mainImg = $im['imageUrl'];
                    break;
                }
            }
            if (!$mainImg && !empty($imgs)) {
                $mainImg = $imgs[0]['imageUrl'];
            }

            $pricedVariants = array_values(array_filter($vars, static fn($v) => $v['pricePaise'] !== null && $v['pricePaise'] > 0 && $v['isActive']));
            $minPrice = !empty($pricedVariants) ? min(array_column($pricedVariants, 'pricePaise')) : null;
            $maxPrice = !empty($pricedVariants) ? max(array_column($pricedVariants, 'pricePaise')) : null;
            $totalStock = array_sum(array_column($vars, 'availableStock'));

            $ing = $ingByPid[$pid] ?? null;
            $nut = $nutByPid[$pid] ?? null;
            $lbl = $lblByPid[$pid] ?? null;
            $rev = $revByPid[$pid] ?? ['count' => 0, 'averageRating' => 0];

            $out[] = [
                'id' => $pid,
                'skuPrefix' => $row['sku_prefix'],
                'name' => $row['name'],
                'plainName' => $row['plain_name'],
                'slug' => $row['slug'],
                'tagline' => $row['tagline'],
                'descriptionParagraphs' => json_decode((string)$row['description_paragraphs'], true) ?: [],
                'howToMakeTitle' => $row['how_to_make_title'],
                'howToMakeSteps' => json_decode((string)$row['how_to_make_steps'], true) ?: [],
                'howToMakeNote' => $row['how_to_make_note'],
                'adultServingNote' => $row['adult_serving_note'],
                'keyFactsSummary' => $row['key_facts_summary'],
                'pairings' => $row['pairings'],
                'allergenSummary' => $row['allergen_summary'],
                'confirmFlags' => json_decode((string)$row['confirm_flags'], true) ?: [],
                'nameStatus' => $row['name_status'],
                'publishStatus' => $row['publish_status'],
                'isFeatured' => (bool)$row['is_featured'],
                'isBestseller' => (bool)$row['is_bestseller'],
                'isNewArrival' => (bool)$row['is_new_arrival'],
                'isProductOfWeek' => (bool)$row['is_product_of_week'],
                'seasonalEdition' => $row['seasonal_edition'],
                'healthClaimsRestricted' => (bool)$row['health_claims_restricted'],
                'reconciliationNotes' => $row['reconciliation_notes'],
                'displayOrder' => (int)$row['display_order'],
                'category' => [
                    'id' => (int)$row['category_id'],
                    'name' => $row['category_name'] ?? '',
                    'slug' => $row['category_slug'] ?? '',
                ],
                'brand' => [
                    'id' => (int)$row['brand_id'],
                    'name' => $row['brand_name'] ?? 'PRIMOVA Foods',
                    'legalEntity' => $row['brand_legal_entity'] ?? 'M/s PRIMOVA Foods',
                ],
                'badges' => $badgesByPid[$pid] ?? [],
                'variants' => $vars,
                'primaryImage' => $mainImg,
                'images' => $imgs,
                'pricing' => [
                    'minPricePaise' => $minPrice,
                    'maxPricePaise' => $maxPrice,
                    'isPriced' => $minPrice !== null,
                    'currency' => 'INR',
                ],
                'availability' => [
                    'totalAvailableStock' => $totalStock,
                    'inStock' => $totalStock > 0,
                ],
                'reviewsCount' => $rev['count'],
                'averageRating' => $rev['averageRating'],
                'ingredients' => [
                    'ingredientsText' => $ing['ingredients_text'] ?? null,
                    'allergenDeclaration' => $ing['allergen_declaration'] ?? $row['allergen_summary'],
                    'verificationStatus' => $ing['verification_status'] ?? 'pending_final_label',
                ],
                'nutrition' => [
                    'servingSize' => $nut['serving_size'] ?? null,
                    'servingsPerPack' => $nut['servings_per_pack'] ?? null,
                    'energyKcal' => $nut['energy_kcal'] ?? null,
                    'proteinG' => $nut['protein_g'] ?? null,
                    'carbohydrateG' => $nut['carbohydrate_g'] ?? null,
                    'totalSugarsG' => $nut['total_sugars_g'] ?? null,
                    'addedSugarsG' => $nut['added_sugars_g'] ?? null,
                    'totalFatG' => $nut['total_fat_g'] ?? null,
                    'saturatedFatG' => $nut['saturated_fat_g'] ?? null,
                    'transFatG' => $nut['trans_fat_g'] ?? null,
                    'sodiumMg' => $nut['sodium_mg'] ?? null,
                    'verificationStatus' => $nut['verification_status'] ?? 'pending_final_label',
                ],
                'labelInfo' => [
                    'netQuantity' => $lbl['net_quantity'] ?? ($vars[0]['packSizeLabel'] ?? null),
                    'mrpInclusiveTaxes' => $lbl['mrp_inclusive_taxes'] ?? null,
                    'unitSalePrice' => $lbl['unit_sale_price'] ?? null,
                    'manufacturerName' => $lbl['manufacturer_name'] ?? null,
                    'manufacturerAddress' => $lbl['manufacturer_address'] ?? null,
                    'packerDetails' => $lbl['packer_details'] ?? null,
                    'consumerCareDetails' => $lbl['consumer_care_details'] ?? 'M/s PRIMOVA Foods, 7/15 Roop Nagar, Delhi 110007, India | primovafoods@gmail.com | +91 70422 37770',
                    'countryOfOrigin' => $lbl['country_of_origin'] ?? 'India',
                    'vegetarianSymbol' => isset($lbl['vegetarian_symbol']) ? (bool)$lbl['vegetarian_symbol'] : true,
                    'fssaiLicenceNo' => $lbl['fssai_licence_no'] ?? null,
                    'fssaiLogoVerified' => isset($lbl['fssai_logo_verified']) ? (bool)$lbl['fssai_logo_verified'] : false,
                    'verificationStatus' => $lbl['verification_status'] ?? 'pending_final_label',
                ],
            ];
        }
        return $out;
    }

    public static function categories(): void
    {
        $pdo = Database::getConnection();
        $stmt = $pdo->query("
            SELECT c.*, COUNT(p.id) AS product_count
            FROM categories c
            LEFT JOIN products p ON p.category_id = c.id AND p.publish_status = 'published' AND p.deleted_at IS NULL
            WHERE c.is_active = 1 AND c.deleted_at IS NULL
            GROUP BY c.id
            ORDER BY c.display_order ASC, c.id ASC
        ");
        $categories = array_map(static fn($c) => [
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
        ], $stmt->fetchAll());

        Response::ok(['categories' => $categories]);
    }

    public static function categoryShow(string $slug): void
    {
        $pdo = Database::getConnection();
        $normalized = $slug === 'pancakes-and-bakes' ? 'pancakes-bakes' : $slug;
        $stmt = $pdo->prepare("SELECT * FROM categories WHERE slug = :slug AND is_active = 1 AND deleted_at IS NULL LIMIT 1");
        $stmt->execute(['slug' => $normalized]);
        $c = $stmt->fetch();
        if (!$c) {
            Response::error('Category not found.', 404);
        }

        $pStmt = $pdo->prepare("
            SELECT p.*, c.name AS category_name, c.slug AS category_slug, b.name AS brand_name, b.legal_entity AS brand_legal_entity
            FROM products p
            INNER JOIN categories c ON c.id = p.category_id
            INNER JOIN brands b ON b.id = p.brand_id
            WHERE p.category_id = :cid AND p.publish_status = 'published' AND p.deleted_at IS NULL
            ORDER BY p.display_order ASC, p.id ASC
        ");
        $pStmt->execute(['cid' => $c['id']]);
        $products = self::hydrateProducts($pdo, $pStmt->fetchAll());

        Response::ok([
            'category' => [
                'id' => (int)$c['id'],
                'name' => $c['name'],
                'slug' => $c['slug'],
                'tagline' => $c['tagline'],
                'description' => $c['description'],
                'heroImage' => $c['hero_image'],
                'promoTitle' => $c['promo_title'],
                'promoCopy' => $c['promo_copy'],
                'displayOrder' => (int)$c['display_order'],
            ],
            'products' => $products,
        ]);
    }

    public static function products(): void
    {
        $pdo = Database::getConnection();
        $category = trim((string)($_GET['category'] ?? ''));
        $search = trim((string)($_GET['search'] ?? ''));
        $badge = trim((string)($_GET['badge'] ?? ''));
        $featured = $_GET['featured'] ?? null;
        $bestseller = $_GET['bestseller'] ?? null;
        $newArrival = $_GET['new_arrival'] ?? null;
        $minPaise = isset($_GET['min_price_paise']) && $_GET['min_price_paise'] !== '' ? (int)$_GET['min_price_paise'] : null;
        $maxPaise = isset($_GET['max_price_paise']) && $_GET['max_price_paise'] !== '' ? (int)$_GET['max_price_paise'] : null;
        $sort = (string)($_GET['sort'] ?? 'featured');
        $page = max(1, (int)($_GET['page'] ?? 1));
        $perPage = min(60, max(1, (int)($_GET['per_page'] ?? 28)));

        $where = ["p.publish_status = 'published'", "p.deleted_at IS NULL", "c.is_active = 1", "c.deleted_at IS NULL"];
        $params = [];

        if ($category !== '' && $category !== 'all') {
            $where[] = "c.slug = :cat";
            $params['cat'] = $category;
        }
        if ($search !== '') {
            $where[] = "(LOWER(p.name) LIKE :q OR LOWER(p.plain_name) LIKE :q OR LOWER(p.tagline) LIKE :q OR LOWER(p.key_facts_summary) LIKE :q)";
            $params['q'] = '%' . strtolower($search) . '%';
        }
        if ($badge !== '') {
            $where[] = "EXISTS (SELECT 1 FROM product_badges pb WHERE pb.product_id = p.id AND LOWER(pb.badge_label) = :badge)";
            $params['badge'] = strtolower($badge);
        }
        if ($featured === '1' || $featured === 'true') {
            $where[] = "p.is_featured = 1";
        }
        if ($bestseller === '1' || $bestseller === 'true') {
            $where[] = "p.is_bestseller = 1";
        }
        if ($newArrival === '1' || $newArrival === 'true') {
            $where[] = "p.is_new_arrival = 1";
        }
        if ($minPaise !== null) {
            $where[] = "EXISTS (SELECT 1 FROM product_variants pv WHERE pv.product_id = p.id AND pv.price_paise >= :minp AND pv.deleted_at IS NULL)";
            $params['minp'] = $minPaise;
        }
        if ($maxPaise !== null) {
            $where[] = "EXISTS (SELECT 1 FROM product_variants pv WHERE pv.product_id = p.id AND pv.price_paise <= :maxp AND pv.deleted_at IS NULL)";
            $params['maxp'] = $maxPaise;
        }

        $orderBy = match ($sort) {
            'price-asc' => "(SELECT MIN(pv.price_paise) FROM product_variants pv WHERE pv.product_id = p.id AND pv.deleted_at IS NULL) IS NULL ASC, (SELECT MIN(pv.price_paise) FROM product_variants pv WHERE pv.product_id = p.id AND pv.deleted_at IS NULL) ASC, p.display_order ASC",
            'price-desc' => "(SELECT MIN(pv.price_paise) FROM product_variants pv WHERE pv.product_id = p.id AND pv.deleted_at IS NULL) DESC, p.display_order ASC",
            'newest' => "p.is_new_arrival DESC, p.id DESC",
            'name-asc' => "p.name ASC",
            default => "p.is_featured DESC, p.is_bestseller DESC, p.display_order ASC, p.id ASC",
        };

        $whereSql = implode(' AND ', $where);
        $cntStmt = $pdo->prepare("SELECT COUNT(*) FROM products p INNER JOIN categories c ON c.id = p.category_id WHERE {$whereSql}");
        $cntStmt->execute($params);
        $total = (int)$cntStmt->fetchColumn();

        $offset = ($page - 1) * $perPage;
        $stmt = $pdo->prepare("
            SELECT p.*, c.name AS category_name, c.slug AS category_slug, b.name AS brand_name, b.legal_entity AS brand_legal_entity
            FROM products p
            INNER JOIN categories c ON c.id = p.category_id
            INNER JOIN brands b ON b.id = p.brand_id
            WHERE {$whereSql}
            ORDER BY {$orderBy}
            LIMIT {$perPage} OFFSET {$offset}
        ");
        $stmt->execute($params);
        $items = self::hydrateProducts($pdo, $stmt->fetchAll());

        Response::ok([
            'products' => $items,
            'meta' => [
                'total' => $total,
                'page' => $page,
                'perPage' => $perPage,
                'totalPages' => max(1, (int)ceil($total / $perPage)),
            ],
        ]);
    }

    public static function productShow(string $slug): void
    {
        $pdo = Database::getConnection();
        $stmt = $pdo->prepare("
            SELECT p.*, c.name AS category_name, c.slug AS category_slug, b.name AS brand_name, b.legal_entity AS brand_legal_entity
            FROM products p
            INNER JOIN categories c ON c.id = p.category_id
            INNER JOIN brands b ON b.id = p.brand_id
            WHERE p.slug = :slug AND p.publish_status = 'published' AND p.deleted_at IS NULL
            LIMIT 1
        ");
        $stmt->execute(['slug' => $slug]);
        $row = $stmt->fetch();
        if (!$row) {
            Response::error("Product '{$slug}' not found.", 404);
        }

        $hydrated = self::hydrateProducts($pdo, [$row]);
        $product = $hydrated[0];

        // Related products from same category first, then other published items
        $relStmt = $pdo->prepare("
            SELECT p.*, c.name AS category_name, c.slug AS category_slug, b.name AS brand_name, b.legal_entity AS brand_legal_entity
            FROM products p
            INNER JOIN categories c ON c.id = p.category_id
            INNER JOIN brands b ON b.id = p.brand_id
            WHERE p.id <> :pid AND p.publish_status = 'published' AND p.deleted_at IS NULL
            ORDER BY (p.category_id = :cid) DESC, p.is_featured DESC, p.display_order ASC
            LIMIT 4
        ");
        $relStmt->execute(['pid' => $row['id'], 'cid' => $row['category_id']]);
        $related = self::hydrateProducts($pdo, $relStmt->fetchAll());

        $revStmt = $pdo->prepare("
            SELECT id, author_name, author_city, rating, title, comment, is_verified_buyer, created_at
            FROM reviews WHERE product_id = :pid AND status = 'approved'
            ORDER BY created_at DESC
        ");
        $revStmt->execute(['pid' => $row['id']]);
        $reviews = $revStmt->fetchAll();

        Response::ok([
            'product' => $product,
            'relatedProducts' => $related,
            'reviews' => $reviews,
        ]);
    }
}
