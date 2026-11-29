<?php
/**
 * FLOOF(TM) BY M/S PRIMOVA FOODS — Admin Catalog, Images & Inventory Controller
 */
declare(strict_types=1);

namespace Floof\Controllers;

use Floof\Config\Auth;
use Floof\Config\Database;
use Floof\Config\Env;
use Floof\Config\Response;
use PDO;

class AdminCatalogController
{
    public static function products(): void
    {
        $pdo = Database::getConnection();
        Auth::requireStaff($pdo, 'products.manage');

        $rows = $pdo->query("
            SELECT p.*, c.name AS category_name, c.slug AS category_slug, b.name AS brand_name, b.legal_entity AS brand_legal_entity
            FROM products p
            INNER JOIN categories c ON c.id = p.category_id
            INNER JOIN brands b ON b.id = p.brand_id
            WHERE p.deleted_at IS NULL
            ORDER BY p.display_order ASC, p.id DESC
        ")->fetchAll();

        $products = CatalogController::hydrateProducts($pdo, $rows, true);
        Response::ok(['products' => $products]);
    }

    public static function createProduct(): void
    {
        $pdo = Database::getConnection();
        $admin = Auth::requireStaff($pdo, 'products.manage');
        $in = Response::body();

        $name = trim((string)($in['name'] ?? ''));
        $plainName = trim((string)($in['plainName'] ?? ''));
        $categoryId = (int)($in['categoryId'] ?? 1);
        $tagline = trim((string)($in['tagline'] ?? ''));
        $slug = Response::slugify((string)($in['slug'] ?? $name));

        if ($name === '' || $plainName === '' || $slug === '') {
            Response::error('Creative product name, plain food product name, and slug are required.', 422);
        }

        $chk = $pdo->prepare("SELECT id FROM products WHERE slug = :s LIMIT 1");
        $chk->execute(['s' => $slug]);
        if ($chk->fetch()) {
            $slug .= '-' . substr((string)time(), -4);
        }

        $pdo->beginTransaction();
        try {
            $skuPrefix = trim((string)($in['skuPrefix'] ?? ('FLF-' . strtoupper(substr($slug, 0, 5)))));
            $descParas = is_array($in['descriptionParagraphs'] ?? null) ? $in['descriptionParagraphs'] : [trim((string)($in['description'] ?? ''))];
            $howSteps = is_array($in['howToMakeSteps'] ?? null) ? $in['howToMakeSteps'] : [];
            $confirmFlags = is_array($in['confirmFlags'] ?? null) ? $in['confirmFlags'] : [];

            $stmt = $pdo->prepare("
                INSERT INTO products (
                    brand_id, category_id, sku_prefix, name, plain_name, slug, tagline,
                    description_paragraphs, how_to_make_title, how_to_make_steps, how_to_make_note,
                    adult_serving_note, key_facts_summary, pairings, allergen_summary, confirm_flags,
                    name_status, publish_status, is_featured, is_bestseller, is_new_arrival,
                    is_product_of_week, seasonal_edition, reconciliation_notes, display_order
                ) VALUES (
                    1, :cid, :skup, :name, :plain, :slug, :tag,
                    :descp, :htitle, :hsteps, :hnote,
                    :anote, :kf, :pair, :aller, :cflags,
                    :nstat, :pstat, :feat, :best, :newa,
                    :potw, :seas, :rec, :dord
                )
            ");
            $stmt->execute([
                'cid' => $categoryId,
                'skup' => $skuPrefix,
                'name' => $name,
                'plain' => $plainName,
                'slug' => $slug,
                'tag' => $tagline,
                'descp' => json_encode(array_values(array_filter($descParas, fn($x) => trim((string)$x) !== ''))),
                'htitle' => $in['howToMakeTitle'] ?? 'How to make',
                'hsteps' => json_encode($howSteps),
                'hnote' => $in['howToMakeNote'] ?? null,
                'anote' => $in['adultServingNote'] ?? null,
                'kf' => $in['keyFactsSummary'] ?? null,
                'pair' => $in['pairings'] ?? null,
                'aller' => $in['allergenSummary'] ?? null,
                'cflags' => json_encode($confirmFlags),
                'nstat' => in_array(($in['nameStatus'] ?? 'approved'), ['approved', 'proposed'], true) ? $in['nameStatus'] : 'approved',
                'pstat' => in_array(($in['publishStatus'] ?? 'draft'), ['draft', 'pending_review', 'published', 'archived'], true) ? $in['publishStatus'] : 'draft',
                'feat' => !empty($in['isFeatured']) ? 1 : 0,
                'best' => !empty($in['isBestseller']) ? 1 : 0,
                'newa' => !empty($in['isNewArrival']) ? 1 : 0,
                'potw' => !empty($in['isProductOfWeek']) ? 1 : 0,
                'seas' => ($in['seasonalEdition'] ?? '') !== '' ? $in['seasonalEdition'] : null,
                'rec' => $in['reconciliationNotes'] ?? null,
                'dord' => (int)($in['displayOrder'] ?? 99),
            ]);
            $pid = (int)$pdo->lastInsertId();

            // Initial variant
            $packLabel = trim((string)($in['packSizeLabel'] ?? '150 g pouch'));
            $pricePaise = isset($in['pricePaise']) && $in['pricePaise'] !== '' && $in['pricePaise'] !== null ? (int)$in['pricePaise'] : null;
            $mrpPaise = isset($in['mrpPaise']) && $in['mrpPaise'] !== '' && $in['mrpPaise'] !== null ? (int)$in['mrpPaise'] : null;
            $sku = trim((string)($in['sku'] ?? ($skuPrefix . '-V1')));
            $vStmt = $pdo->prepare("
                INSERT INTO product_variants (product_id, sku, title, pack_size_label, price_paise, mrp_paise, is_default, is_active)
                VALUES (:pid, :sku, :title, :pack, :pp, :mp, 1, 1)
            ");
            $vStmt->execute([
                'pid' => $pid,
                'sku' => $sku,
                'title' => trim((string)($in['variantTitle'] ?? $packLabel)),
                'pack' => $packLabel,
                'pp' => $pricePaise,
                'mp' => $mrpPaise,
            ]);
            $vid = (int)$pdo->lastInsertId();
            $initialStock = max(0, (int)($in['initialStock'] ?? 0));
            $pdo->prepare("INSERT INTO inventory (variant_id, stock_on_hand, low_stock_threshold) VALUES (:vid, :stk, 10)")
                ->execute(['vid' => $vid, 'stk' => $initialStock]);

            // Badges
            $badges = is_array($in['badges'] ?? null) ? $in['badges'] : [['label' => 'Vegetarian', 'type' => 'dietary'], ['label' => 'Egg-free', 'type' => 'dietary']];
            $bOrd = 1;
            foreach ($badges as $b) {
                $lbl = is_array($b) ? ($b['label'] ?? '') : (string)$b;
                $typ = is_array($b) ? ($b['type'] ?? 'dietary') : 'dietary';
                if (trim($lbl) !== '') {
                    $pdo->prepare("INSERT INTO product_badges (product_id, badge_label, badge_type, display_order) VALUES (:pid, :lbl, :typ, :ord)")
                        ->execute(['pid' => $pid, 'lbl' => trim($lbl), 'typ' => $typ, 'ord' => $bOrd++]);
                }
            }

            // Compliance defaults
            $pdo->prepare("INSERT INTO product_ingredients (product_id, allergen_declaration, verification_status) VALUES (:pid, :al, 'pending_final_label')")
                ->execute(['pid' => $pid, 'al' => $in['allergenSummary'] ?? null]);
            $pdo->prepare("INSERT INTO product_nutritional_facts (product_id, verification_status) VALUES (:pid, 'pending_final_label')")
                ->execute(['pid' => $pid]);
            $pdo->prepare("INSERT INTO product_labels (product_id, net_quantity, country_of_origin, consumer_care_details, vegetarian_symbol, verification_status) VALUES (:pid, :nq, 'India', 'M/s Primova Foods, 7/15 Roop Nagar, Delhi 110007, India | primovafoods@gmail.com | +91 70422 37770', 1, 'pending_final_label')")
                ->execute(['pid' => $pid, 'nq' => $packLabel]);

            if (!empty($in['primaryImage'])) {
                $pdo->prepare("INSERT INTO product_images (product_id, image_url, image_role, alt_text, review_status, display_order) VALUES (:pid, :url, 'main', :alt, 'approved', 1)")
                    ->execute(['pid' => $pid, 'url' => $in['primaryImage'], 'alt' => $name]);
            }

            Auth::logAdminActivity($pdo, $admin, 'product.create', 'product', (string)$pid, ['name' => $name, 'slug' => $slug]);
            $pdo->commit();

            $row = $pdo->query("SELECT p.*, c.name AS category_name, c.slug AS category_slug, b.name AS brand_name, b.legal_entity AS brand_legal_entity FROM products p INNER JOIN categories c ON c.id=p.category_id INNER JOIN brands b ON b.id=p.brand_id WHERE p.id={$pid}")->fetch();
            Response::created(['product' => CatalogController::hydrateProducts($pdo, [$row], true)[0]]);
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            Response::error('Failed to create product: ' . $e->getMessage(), 422);
        }
    }

    public static function updateProduct(int $id): void
    {
        $pdo = Database::getConnection();
        $admin = Auth::requireStaff($pdo, 'products.manage');
        $in = Response::body();

        $chk = $pdo->prepare("SELECT * FROM products WHERE id = :id AND deleted_at IS NULL");
        $chk->execute(['id' => $id]);
        $existing = $chk->fetch();
        if (!$existing) {
            Response::error('Product not found.', 404);
        }

        $pdo->beginTransaction();
        try {
            $descParas = isset($in['descriptionParagraphs'])
                ? json_encode($in['descriptionParagraphs'])
                : $existing['description_paragraphs'];
            $howSteps = isset($in['howToMakeSteps'])
                ? json_encode($in['howToMakeSteps'])
                : $existing['how_to_make_steps'];
            $confirmFlags = isset($in['confirmFlags'])
                ? json_encode($in['confirmFlags'])
                : $existing['confirm_flags'];

            $stmt = $pdo->prepare("
                UPDATE products SET
                    category_id = :cid,
                    name = :name,
                    plain_name = :plain,
                    tagline = :tag,
                    description_paragraphs = :descp,
                    how_to_make_title = :htitle,
                    how_to_make_steps = :hsteps,
                    how_to_make_note = :hnote,
                    adult_serving_note = :anote,
                    key_facts_summary = :kf,
                    pairings = :pair,
                    allergen_summary = :aller,
                    confirm_flags = :cflags,
                    name_status = :nstat,
                    publish_status = :pstat,
                    is_featured = :feat,
                    is_bestseller = :best,
                    is_new_arrival = :newa,
                    is_product_of_week = :potw,
                    seasonal_edition = :seas,
                    reconciliation_notes = :rec,
                    display_order = :dord
                WHERE id = :id
            ");
            $stmt->execute([
                'cid' => (int)($in['categoryId'] ?? $existing['category_id']),
                'name' => trim((string)($in['name'] ?? $existing['name'])),
                'plain' => trim((string)($in['plainName'] ?? $existing['plain_name'])),
                'tag' => trim((string)($in['tagline'] ?? $existing['tagline'])),
                'descp' => $descParas,
                'htitle' => $in['howToMakeTitle'] ?? $existing['how_to_make_title'],
                'hsteps' => $howSteps,
                'hnote' => array_key_exists('howToMakeNote', $in) ? $in['howToMakeNote'] : $existing['how_to_make_note'],
                'anote' => array_key_exists('adultServingNote', $in) ? $in['adultServingNote'] : $existing['adult_serving_note'],
                'kf' => array_key_exists('keyFactsSummary', $in) ? $in['keyFactsSummary'] : $existing['key_facts_summary'],
                'pair' => array_key_exists('pairings', $in) ? $in['pairings'] : $existing['pairings'],
                'aller' => array_key_exists('allergenSummary', $in) ? $in['allergenSummary'] : $existing['allergen_summary'],
                'cflags' => $confirmFlags,
                'nstat' => $in['nameStatus'] ?? $existing['name_status'],
                'pstat' => $in['publishStatus'] ?? $existing['publish_status'],
                'feat' => array_key_exists('isFeatured', $in) ? (!empty($in['isFeatured']) ? 1 : 0) : $existing['is_featured'],
                'best' => array_key_exists('isBestseller', $in) ? (!empty($in['isBestseller']) ? 1 : 0) : $existing['is_bestseller'],
                'newa' => array_key_exists('isNewArrival', $in) ? (!empty($in['isNewArrival']) ? 1 : 0) : $existing['is_new_arrival'],
                'potw' => array_key_exists('isProductOfWeek', $in) ? (!empty($in['isProductOfWeek']) ? 1 : 0) : $existing['is_product_of_week'],
                'seas' => array_key_exists('seasonalEdition', $in) ? (($in['seasonalEdition'] ?: null)) : $existing['seasonal_edition'],
                'rec' => array_key_exists('reconciliationNotes', $in) ? $in['reconciliationNotes'] : $existing['reconciliation_notes'],
                'dord' => (int)($in['displayOrder'] ?? $existing['display_order']),
                'id' => $id,
            ]);

            if (is_array($in['badges'] ?? null)) {
                $pdo->prepare("DELETE FROM product_badges WHERE product_id = :pid")->execute(['pid' => $id]);
                $bOrd = 1;
                foreach ($in['badges'] as $b) {
                    $lbl = is_array($b) ? trim((string)($b['label'] ?? '')) : trim((string)$b);
                    $typ = is_array($b) ? ($b['type'] ?? 'dietary') : 'dietary';
                    if ($lbl !== '') {
                        $pdo->prepare("INSERT INTO product_badges (product_id, badge_label, badge_type, display_order) VALUES (:pid, :lbl, :typ, :ord)")
                            ->execute(['pid' => $id, 'lbl' => $lbl, 'typ' => $typ, 'ord' => $bOrd++]);
                    }
                }
            }

            Auth::logAdminActivity($pdo, $admin, 'product.update', 'product', (string)$id, ['publishStatus' => $in['publishStatus'] ?? $existing['publish_status']]);
            $pdo->commit();

            $row = $pdo->query("SELECT p.*, c.name AS category_name, c.slug AS category_slug, b.name AS brand_name, b.legal_entity AS brand_legal_entity FROM products p INNER JOIN categories c ON c.id=p.category_id INNER JOIN brands b ON b.id=p.brand_id WHERE p.id={$id}")->fetch();
            Response::ok(['product' => CatalogController::hydrateProducts($pdo, [$row], true)[0]]);
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            Response::error('Failed to update product: ' . $e->getMessage(), 422);
        }
    }

    public static function updateCompliance(int $id): void
    {
        $pdo = Database::getConnection();
        $admin = Auth::requireStaff($pdo, 'products.manage');
        $in = Response::body();

        $pdo->beginTransaction();
        try {
            if (is_array($in['ingredients'] ?? null)) {
                $ing = $in['ingredients'];
                $pdo->prepare("
                    UPDATE product_ingredients SET
                        ingredients_text = :txt,
                        allergen_declaration = :al,
                        verification_status = :vs
                    WHERE product_id = :pid
                ")->execute([
                    'txt' => ($ing['ingredientsText'] ?? null) ?: null,
                    'al' => ($ing['allergenDeclaration'] ?? null) ?: null,
                    'vs' => $ing['verificationStatus'] ?? 'pending_final_label',
                    'pid' => $id,
                ]);
            }

            if (is_array($in['nutrition'] ?? null)) {
                $n = $in['nutrition'];
                $pdo->prepare("
                    UPDATE product_nutritional_facts SET
                        serving_size = :ss, servings_per_pack = :sp, energy_kcal = :ek, protein_g = :pg,
                        carbohydrate_g = :cg, total_sugars_g = :tsg, added_sugars_g = :asg, total_fat_g = :tfg,
                        saturated_fat_g = :sfg, trans_fat_g = :xfg, sodium_mg = :smg, verification_status = :vs
                    WHERE product_id = :pid
                ")->execute([
                    'ss' => $n['servingSize'] ?? null,
                    'sp' => $n['servingsPerPack'] ?? null,
                    'ek' => $n['energyKcal'] ?? null,
                    'pg' => $n['proteinG'] ?? null,
                    'cg' => $n['carbohydrateG'] ?? null,
                    'tsg' => $n['totalSugarsG'] ?? null,
                    'asg' => $n['addedSugarsG'] ?? null,
                    'tfg' => $n['totalFatG'] ?? null,
                    'sfg' => $n['saturatedFatG'] ?? null,
                    'xfg' => $n['transFatG'] ?? null,
                    'smg' => $n['sodiumMg'] ?? null,
                    'vs' => $n['verificationStatus'] ?? 'pending_final_label',
                    'pid' => $id,
                ]);
            }

            if (is_array($in['labelInfo'] ?? null)) {
                $l = $in['labelInfo'];
                $vs = $l['verificationStatus'] ?? 'pending_final_label';
                $pdo->prepare("
                    UPDATE product_labels SET
                        net_quantity = :nq, mrp_inclusive_taxes = :mrp, unit_sale_price = :usp,
                        manufacturer_name = :mn, manufacturer_address = :ma, packer_details = :pk,
                        consumer_care_details = :cc, country_of_origin = :co, vegetarian_symbol = :veg,
                        fssai_licence_no = :fssai, fssai_logo_verified = :flv, verification_status = :vs,
                        verified_by_user_id = :vby, verified_at = :vat
                    WHERE product_id = :pid
                ")->execute([
                    'nq' => $l['netQuantity'] ?? null,
                    'mrp' => $l['mrpInclusiveTaxes'] ?? null,
                    'usp' => $l['unitSalePrice'] ?? null,
                    'mn' => $l['manufacturerName'] ?? null,
                    'ma' => $l['manufacturerAddress'] ?? null,
                    'pk' => $l['packerDetails'] ?? null,
                    'cc' => $l['consumerCareDetails'] ?? null,
                    'co' => $l['countryOfOrigin'] ?? 'India',
                    'veg' => !empty($l['vegetarianSymbol']) ? 1 : 0,
                    'fssai' => $l['fssaiLicenceNo'] ?? null,
                    'flv' => !empty($l['fssaiLogoVerified']) ? 1 : 0,
                    'vs' => $vs,
                    'vby' => $vs === 'verified' ? $admin['id'] : null,
                    'vat' => $vs === 'verified' ? date('Y-m-d H:i:s') : null,
                    'pid' => $id,
                ]);
            }

            Auth::logAdminActivity($pdo, $admin, 'product.compliance_update', 'product', (string)$id);
            $pdo->commit();
            Response::ok(['message' => 'Product compliance and label details updated.']);
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            Response::error('Failed to update compliance details: ' . $e->getMessage(), 422);
        }
    }

    public static function archiveProduct(int $id): void
    {
        $pdo = Database::getConnection();
        $admin = Auth::requireStaff($pdo, 'products.manage');
        $pdo->prepare("UPDATE products SET publish_status = 'archived' WHERE id = :id")->execute(['id' => $id]);
        Auth::logAdminActivity($pdo, $admin, 'product.archive', 'product', (string)$id);
        Response::ok(['message' => 'Product safely archived. Historical order snapshots remain intact.']);
    }

    public static function addVariant(int $productId): void
    {
        $pdo = Database::getConnection();
        $admin = Auth::requireStaff($pdo, 'products.manage');
        $in = Response::body();

        $title = trim((string)($in['title'] ?? ''));
        $pack = trim((string)($in['packSizeLabel'] ?? $title));
        $sku = trim((string)($in['sku'] ?? ('FLF-' . $productId . '-' . strtoupper(bin2hex(random_bytes(2))))));
        if ($title === '') {
            Response::error('Variant title is required.', 422);
        }

        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare("
                INSERT INTO product_variants (
                    product_id, sku, title, pack_size_label, net_quantity_value, net_quantity_unit,
                    weight_grams, price_paise, mrp_paise, unit_sale_price_display,
                    is_edition_variant, edition_badge, edition_description, is_default, is_active, confirm_required
                ) VALUES (:pid, :sku, :title, :pack, :nqv, :nqu, :wg, :pp, :mp, :usp, :iev, :eb, :ed, :def, :act, :cr)
            ");
            $stmt->execute([
                'pid' => $productId,
                'sku' => $sku,
                'title' => $title,
                'pack' => $pack,
                'nqv' => isset($in['netQuantityValue']) && $in['netQuantityValue'] !== '' ? (float)$in['netQuantityValue'] : null,
                'nqu' => $in['netQuantityUnit'] ?? null,
                'wg' => (int)($in['weightGrams'] ?? 0),
                'pp' => isset($in['pricePaise']) && $in['pricePaise'] !== '' && $in['pricePaise'] !== null ? (int)$in['pricePaise'] : null,
                'mp' => isset($in['mrpPaise']) && $in['mrpPaise'] !== '' && $in['mrpPaise'] !== null ? (int)$in['mrpPaise'] : null,
                'usp' => $in['unitSalePriceDisplay'] ?? null,
                'iev' => !empty($in['isEditionVariant']) ? 1 : 0,
                'eb' => $in['editionBadge'] ?? null,
                'ed' => $in['editionDescription'] ?? null,
                'def' => !empty($in['isDefault']) ? 1 : 0,
                'act' => array_key_exists('isActive', $in) ? (!empty($in['isActive']) ? 1 : 0) : 1,
                'cr' => !empty($in['confirmRequired']) ? 1 : 0,
            ]);
            $vid = (int)$pdo->lastInsertId();
            $pdo->prepare("INSERT INTO inventory (variant_id, stock_on_hand) VALUES (:vid, :stk)")
                ->execute(['vid' => $vid, 'stk' => max(0, (int)($in['stockOnHand'] ?? 0))]);
            Auth::logAdminActivity($pdo, $admin, 'variant.create', 'product_variant', (string)$vid, ['sku' => $sku]);
            $pdo->commit();
            Response::created(['variantId' => $vid]);
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            Response::error('Failed to add variant: ' . $e->getMessage(), 422);
        }
    }

    public static function updateVariant(int $variantId): void
    {
        $pdo = Database::getConnection();
        $admin = Auth::requireStaff($pdo, 'products.manage');
        $in = Response::body();

        $chk = $pdo->prepare("SELECT * FROM product_variants WHERE id = :id AND deleted_at IS NULL");
        $chk->execute(['id' => $variantId]);
        $ex = $chk->fetch();
        if (!$ex) {
            Response::error('Variant not found.', 404);
        }

        $pricePaise = array_key_exists('pricePaise', $in)
            ? (($in['pricePaise'] === null || $in['pricePaise'] === '') ? null : (int)$in['pricePaise'])
            : ($ex['price_paise'] !== null ? (int)$ex['price_paise'] : null);
        $mrpPaise = array_key_exists('mrpPaise', $in)
            ? (($in['mrpPaise'] === null || $in['mrpPaise'] === '') ? null : (int)$in['mrpPaise'])
            : ($ex['mrp_paise'] !== null ? (int)$ex['mrp_paise'] : null);

        $pdo->prepare("
            UPDATE product_variants SET
                title = :title,
                pack_size_label = :pack,
                weight_grams = :wg,
                price_paise = :pp,
                mrp_paise = :mp,
                unit_sale_price_display = :usp,
                is_active = :act,
                confirm_required = :cr
            WHERE id = :id
        ")->execute([
            'title' => trim((string)($in['title'] ?? $ex['title'])),
            'pack' => trim((string)($in['packSizeLabel'] ?? $ex['pack_size_label'])),
            'wg' => (int)($in['weightGrams'] ?? $ex['weight_grams']),
            'pp' => $pricePaise,
            'mp' => $mrpPaise,
            'usp' => array_key_exists('unitSalePriceDisplay', $in) ? $in['unitSalePriceDisplay'] : $ex['unit_sale_price_display'],
            'act' => array_key_exists('isActive', $in) ? (!empty($in['isActive']) ? 1 : 0) : $ex['is_active'],
            'cr' => array_key_exists('confirmRequired', $in) ? (!empty($in['confirmRequired']) ? 1 : 0) : $ex['confirm_required'],
            'id' => $variantId,
        ]);

        Auth::logAdminActivity($pdo, $admin, 'variant.update', 'product_variant', (string)$variantId, ['pricePaise' => $pricePaise, 'mrpPaise' => $mrpPaise]);
        Response::ok(['message' => 'Variant updated.']);
    }

    public static function deleteVariant(int $variantId): void
    {
        $pdo = Database::getConnection();
        $admin = Auth::requireStaff($pdo, 'products.manage');
        $chk = $pdo->prepare("SELECT product_id FROM product_variants WHERE id = :id AND deleted_at IS NULL LIMIT 1");
        $chk->execute(['id' => $variantId]);
        $row = $chk->fetch();
        if (!$row) {
            Response::error('Variant not found.', 404);
        }
        $cnt = $pdo->prepare("SELECT COUNT(*) FROM product_variants WHERE product_id = :pid AND deleted_at IS NULL");
        $cnt->execute(['pid' => (int)$row['product_id']]);
        if ((int)$cnt->fetchColumn() <= 1) {
            Response::error('A product must keep at least one active variant.', 422);
        }
        $pdo->prepare("UPDATE product_variants SET deleted_at = NOW(), is_active = 0 WHERE id = :id")->execute(['id' => $variantId]);
        Auth::logAdminActivity($pdo, $admin, 'variant.delete', 'product_variant', (string)$variantId);
        Response::ok(['message' => 'Variant removed.']);
    }

    public static function categories(): void
    {
        $pdo = Database::getConnection();
        Auth::requireStaff($pdo, 'categories.manage');
        $rows = $pdo->query("
            SELECT c.*, COUNT(p.id) AS product_count
            FROM categories c
            LEFT JOIN products p ON p.category_id = c.id AND p.deleted_at IS NULL
            WHERE c.deleted_at IS NULL
            GROUP BY c.id
            ORDER BY c.display_order ASC, c.id ASC
        ")->fetchAll();
        Response::ok(['categories' => $rows]);
    }

    public static function saveCategory(?int $id = null): void
    {
        $pdo = Database::getConnection();
        $admin = Auth::requireStaff($pdo, 'categories.manage');
        $in = Response::body();
        $name = trim((string)($in['name'] ?? ''));
        $slug = Response::slugify((string)($in['slug'] ?? $name));
        if ($name === '' || $slug === '') {
            Response::error('Category name and slug are required.', 422);
        }

        if ($id) {
            $pdo->prepare("UPDATE categories SET name=:n, slug=:s, tagline=:t, description=:d, hero_image=:hi, promo_title=:pt, promo_copy=:pc, display_order=:do, is_active=:ia WHERE id=:id")
                ->execute([
                    'n' => $name, 's' => $slug, 't' => $in['tagline'] ?? null, 'd' => $in['description'] ?? null,
                    'hi' => $in['hero_image'] ?? null, 'pt' => $in['promo_title'] ?? null, 'pc' => $in['promo_copy'] ?? null,
                    'do' => (int)($in['display_order'] ?? 0), 'ia' => array_key_exists('is_active', $in) ? (!empty($in['is_active']) ? 1 : 0) : 1,
                    'id' => $id,
                ]);
            Auth::logAdminActivity($pdo, $admin, 'category.update', 'category', (string)$id);
            Response::ok(['message' => 'Category updated.']);
        } else {
            $pdo->prepare("INSERT INTO categories (name, slug, tagline, description, hero_image, promo_title, promo_copy, display_order, is_active) VALUES (:n,:s,:t,:d,:hi,:pt,:pc,:do,:ia)")
                ->execute([
                    'n' => $name, 's' => $slug, 't' => $in['tagline'] ?? null, 'd' => $in['description'] ?? null,
                    'hi' => $in['hero_image'] ?? null, 'pt' => $in['promo_title'] ?? null, 'pc' => $in['promo_copy'] ?? null,
                    'do' => (int)($in['display_order'] ?? 5), 'ia' => 1,
                ]);
            $nid = (int)$pdo->lastInsertId();
            Auth::logAdminActivity($pdo, $admin, 'category.create', 'category', (string)$nid);
            Response::created(['id' => $nid]);
        }
    }

    public static function brands(): void
    {
        $pdo = Database::getConnection();
        Auth::requireStaff($pdo, 'brands.manage');
        Response::ok(['brands' => $pdo->query("SELECT * FROM brands ORDER BY id ASC")->fetchAll()]);
    }

    public static function updateBrand(int $id): void
    {
        $pdo = Database::getConnection();
        $admin = Auth::requireStaff($pdo, 'brands.manage');
        $in = Response::body();
        $pdo->prepare("UPDATE brands SET name=:n, legal_entity=:le, tagline=:t, description=:d, is_active=:ia WHERE id=:id")
            ->execute([
                'n' => trim((string)($in['name'] ?? 'Floof™')),
                'le' => trim((string)($in['legal_entity'] ?? 'M/s Primova Foods')),
                't' => $in['tagline'] ?? null,
                'd' => $in['description'] ?? null,
                'ia' => array_key_exists('is_active', $in) ? (!empty($in['is_active']) ? 1 : 0) : 1,
                'id' => $id,
            ]);
        Auth::logAdminActivity($pdo, $admin, 'brand.update', 'brand', (string)$id);
        Response::ok(['message' => 'Brand details updated.']);
    }

    public static function images(): void
    {
        $pdo = Database::getConnection();
        Auth::requireStaff($pdo, 'images.manage');
        $rows = $pdo->query("
            SELECT pi.*, p.name AS product_name, p.slug AS product_slug
            FROM product_images pi
            LEFT JOIN products p ON p.id = pi.product_id
            ORDER BY FIELD(pi.review_status, 'pending_review', 'approved', 'rejected'), pi.product_id ASC, pi.display_order ASC
        ")->fetchAll();
        Response::ok(['images' => $rows]);
    }

    public static function uploadImage(): void
    {
        $pdo = Database::getConnection();
        $admin = Auth::requireStaff($pdo, 'images.manage');

        if (empty($_FILES['image']) || $_FILES['image']['error'] !== UPLOAD_ERR_OK) {
            Response::error('Please upload a valid image file (PNG, JPG, WEBP up to 8 MB).', 422);
        }

        $file = $_FILES['image'];
        if ($file['size'] > 8 * 1024 * 1024) {
            Response::error('Image exceeds 8 MB size limit.', 422);
        }

        $finfo = new \finfo(FILEINFO_MIME_TYPE);
        $mime = $finfo->file($file['tmp_name']);
        $allowed = ['image/png' => 'png', 'image/jpeg' => 'jpg', 'image/webp' => 'webp'];
        if (!isset($allowed[$mime])) {
            Response::error('Unsupported image format. Allowed: PNG, JPG, WEBP.', 422);
        }

        $uploadDir = dirname(__DIR__, 2) . '/storage/uploads';
        if (!is_dir($uploadDir)) {
            @mkdir($uploadDir, 0755, true);
        }

        $safeBase = Response::slugify(pathinfo($file['name'], PATHINFO_FILENAME)) ?: 'floof-upload';
        $filename = $safeBase . '-' . bin2hex(random_bytes(4)) . '.' . $allowed[$mime];
        $dest = $uploadDir . '/' . $filename;
        if (!move_uploaded_file($file['tmp_name'], $dest)) {
            Response::error('Failed to store uploaded file.', 500);
        }

        $baseUrl = rtrim((string)Env::get('APP_URL', ''), '/');
        $publicApiUrl = ($baseUrl !== '' ? $baseUrl : '') . '/api/v1/uploads/' . $filename;

        $productId = isset($_POST['product_id']) && $_POST['product_id'] !== '' ? (int)$_POST['product_id'] : null;
        $role = in_array(($_POST['image_role'] ?? 'gallery'), ['main', 'gallery', 'lifestyle', 'packaging', 'label', 'campaign', 'review'], true)
            ? $_POST['image_role']
            : 'gallery';
        $alt = trim((string)($_POST['alt_text'] ?? $safeBase));

        $stmt = $pdo->prepare("
            INSERT INTO product_images (product_id, image_url, image_role, alt_text, review_status, review_note, display_order)
            VALUES (:pid, :url, :role, :alt, 'approved', 'Uploaded via Admin Media Manager', 1)
        ");
        $stmt->execute([
            'pid' => $productId,
            'url' => $publicApiUrl,
            'role' => $role,
            'alt' => $alt,
        ]);
        $imgId = (int)$pdo->lastInsertId();

        Auth::logAdminActivity($pdo, $admin, 'image.upload', 'product_image', (string)$imgId, ['url' => $publicApiUrl, 'productId' => $productId]);
        Response::created([
            'image' => [
                'id' => $imgId,
                'product_id' => $productId,
                'image_url' => $publicApiUrl,
                'image_role' => $role,
                'alt_text' => $alt,
                'review_status' => 'approved',
            ],
        ]);
    }

    public static function updateImage(int $id): void
    {
        $pdo = Database::getConnection();
        $admin = Auth::requireStaff($pdo, 'images.manage');
        $in = Response::body();

        $chk = $pdo->prepare("SELECT * FROM product_images WHERE id = :id LIMIT 1");
        $chk->execute(['id' => $id]);
        $ex = $chk->fetch();
        if (!$ex) {
            Response::error('Image not found.', 404);
        }

        $pdo->prepare("
            UPDATE product_images SET
                product_id = :pid,
                image_role = :role,
                alt_text = :alt,
                review_status = :rs,
                review_note = :rn,
                display_order = :ord
            WHERE id = :id
        ")->execute([
            'pid' => array_key_exists('productId', $in) ? ($in['productId'] ? (int)$in['productId'] : null) : $ex['product_id'],
            'role' => $in['imageRole'] ?? $ex['image_role'],
            'alt' => $in['altText'] ?? $ex['alt_text'],
            'rs' => $in['reviewStatus'] ?? $ex['review_status'],
            'rn' => $in['reviewNote'] ?? $ex['review_note'],
            'ord' => (int)($in['displayOrder'] ?? $ex['display_order']),
            'id' => $id,
        ]);

        Auth::logAdminActivity($pdo, $admin, 'image.update', 'product_image', (string)$id);
        Response::ok(['message' => 'Image mapping updated.']);
    }

    public static function reorderProductImages(int $productId): void
    {
        $pdo = Database::getConnection();
        $admin = Auth::requireStaff($pdo, 'images.manage');
        $in = Response::body();
        $orderIds = $in['imageIds'] ?? [];
        if (!is_array($orderIds)) {
            Response::error('imageIds array required.', 422);
        }
        $pdo->beginTransaction();
        foreach ($orderIds as $idx => $imgId) {
            $pdo->prepare("UPDATE product_images SET display_order = :ord WHERE id = :id AND product_id = :pid")
                ->execute(['ord' => $idx + 1, 'id' => (int)$imgId, 'pid' => $productId]);
        }
        $pdo->commit();
        Auth::logAdminActivity($pdo, $admin, 'image.reorder', 'product', (string)$productId);
        Response::ok(['message' => 'Gallery image order updated.']);
    }

    public static function deleteImage(int $id): void
    {
        $pdo = Database::getConnection();
        $admin = Auth::requireStaff($pdo, 'images.manage');
        $pdo->prepare("DELETE FROM product_images WHERE id = :id")->execute(['id' => $id]);
        Auth::logAdminActivity($pdo, $admin, 'image.delete', 'product_image', (string)$id);
        Response::ok(['message' => 'Image deleted.']);
    }

    public static function serveUploadedFile(string $filename): never
    {
        if (!preg_match('/^[a-zA-Z0-9_.-]+\.(png|jpg|jpeg|webp)$/i', $filename)) {
            Response::error('Invalid filename.', 400);
        }
        $path = dirname(__DIR__, 2) . '/storage/uploads/' . $filename;
        if (!is_file($path)) {
            Response::error('File not found.', 404);
        }
        $finfo = new \finfo(FILEINFO_MIME_TYPE);
        $mime = $finfo->file($path) ?: 'application/octet-stream';
        header('Content-Type: ' . $mime);
        header('Content-Length: ' . filesize($path));
        header('Cache-Control: public, max-age=604800');
        readfile($path);
        exit;
    }

    public static function inventory(): void
    {
        $pdo = Database::getConnection();
        Auth::requireStaff($pdo, 'inventory.manage');

        $items = $pdo->query("
            SELECT i.*, pv.sku, pv.title AS variant_title, pv.pack_size_label, pv.price_paise,
                   p.id AS product_id, p.name AS product_name, p.plain_name, p.publish_status, c.name AS category_name
            FROM inventory i
            INNER JOIN product_variants pv ON pv.id = i.variant_id AND pv.deleted_at IS NULL
            INNER JOIN products p ON p.id = pv.product_id AND p.deleted_at IS NULL
            INNER JOIN categories c ON c.id = p.category_id
            ORDER BY (i.stock_on_hand <= i.low_stock_threshold) DESC, p.display_order ASC, pv.id ASC
        ")->fetchAll();

        $movements = $pdo->query("
            SELECT im.*, pv.sku, p.name AS product_name, u.name AS admin_name
            FROM inventory_movements im
            INNER JOIN product_variants pv ON pv.id = im.variant_id
            INNER JOIN products p ON p.id = pv.product_id
            LEFT JOIN users u ON u.id = im.admin_user_id
            ORDER BY im.created_at DESC, im.id DESC
            LIMIT 100
        ")->fetchAll();

        Response::ok(['inventory' => $items, 'movements' => $movements]);
    }

    public static function adjustInventory(): void
    {
        $pdo = Database::getConnection();
        $admin = Auth::requireStaff($pdo, 'inventory.manage');
        $in = Response::body();

        $variantId = (int)($in['variantId'] ?? 0);
        $change = (int)($in['quantityChange'] ?? 0);
        $type = (string)($in['movementType'] ?? ($change >= 0 ? 'manual_addition' : 'manual_reduction'));
        $notes = trim((string)($in['notes'] ?? 'Manual stock adjustment'));
        $threshold = isset($in['lowStockThreshold']) ? max(0, (int)$in['lowStockThreshold']) : null;
        $batch = isset($in['batchNumber']) ? trim((string)$in['batchNumber']) : null;

        if ($variantId <= 0 || ($change === 0 && $threshold === null && $batch === null)) {
            Response::error('Valid variantId and non-zero adjustment or threshold update required.', 422);
        }

        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare("SELECT * FROM inventory WHERE variant_id = :vid FOR UPDATE");
            $stmt->execute(['vid' => $variantId]);
            $inv = $stmt->fetch();
            if (!$inv) {
                throw new \RuntimeException('Inventory record not found for variant.');
            }

            $newStock = (int)$inv['stock_on_hand'] + $change;
            if ($newStock < 0) {
                throw new \RuntimeException("Stock cannot go negative (Current: {$inv['stock_on_hand']}, Requested change: {$change}).");
            }

            $newThresh = $threshold ?? (int)$inv['low_stock_threshold'];
            $newBatch = $batch !== null ? ($batch !== '' ? $batch : null) : $inv['batch_number'];

            $pdo->prepare("UPDATE inventory SET stock_on_hand = :s, low_stock_threshold = :t, batch_number = :b WHERE variant_id = :vid")
                ->execute(['s' => $newStock, 't' => $newThresh, 'b' => $newBatch, 'vid' => $variantId]);

            if ($change !== 0) {
                $pdo->prepare("
                    INSERT INTO inventory_movements (variant_id, admin_user_id, movement_type, quantity_change, balance_after, notes)
                    VALUES (:vid, :aid, :mt, :chg, :bal, :notes)
                ")->execute([
                    'vid' => $variantId,
                    'aid' => $admin['id'],
                    'mt' => $type,
                    'chg' => $change,
                    'bal' => $newStock,
                    'notes' => $notes,
                ]);
            }

            Auth::logAdminActivity($pdo, $admin, 'inventory.adjust', 'product_variant', (string)$variantId, ['change' => $change, 'newStock' => $newStock]);
            $pdo->commit();
            Response::ok(['message' => "Stock updated to {$newStock} units.", 'stockOnHand' => $newStock]);
        } catch (\Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            Response::error($e->getMessage(), 422);
        }
    }
}
