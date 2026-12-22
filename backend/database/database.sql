-- ==============================================================================
-- FLOOF(TM) BY M/S PRIMOVA FOODS — COMPLETE NORMALIZED MYSQL / MARIADB SCHEMA
-- Compatible with MySQL 8.0+ and MariaDB 10.4+ / 11.4+ (cPanel Ready)
-- Currency: INR stored strictly in integer paise (BIGINT UNSIGNED)
-- ==============================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;
SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
SET time_zone = "+05:30";

-- --------------------------------------------------------
-- 1. ADMIN ROLES & PERMISSIONS (RBAC)
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `admin_roles` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `slug` VARCHAR(50) NOT NULL,
  `name` VARCHAR(100) NOT NULL,
  `description` VARCHAR(255) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_admin_roles_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `role_permissions` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `role_id` INT UNSIGNED NOT NULL,
  `permission_key` VARCHAR(80) NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_role_perm` (`role_id`, `permission_key`),
  CONSTRAINT `fk_role_perm_role` FOREIGN KEY (`role_id`) REFERENCES `admin_roles` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 2. USERS & CUSTOMER ADDRESSES
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(150) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `phone` VARCHAR(30) DEFAULT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` ENUM('customer', 'staff') NOT NULL DEFAULT 'customer',
  `admin_role_id` INT UNSIGNED DEFAULT NULL,
  `status` ENUM('active', 'inactive', 'flagged') NOT NULL DEFAULT 'active',
  `gstin` VARCHAR(30) DEFAULT NULL,
  `reset_token_hash` VARCHAR(128) DEFAULT NULL,
  `reset_expires_at` DATETIME DEFAULT NULL,
  `last_login_at` DATETIME DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_users_email` (`email`),
  KEY `idx_users_role` (`role`),
  KEY `idx_users_admin_role` (`admin_role_id`),
  CONSTRAINT `fk_users_admin_role` FOREIGN KEY (`admin_role_id`) REFERENCES `admin_roles` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `addresses` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `label` ENUM('Home', 'Work', 'Other') NOT NULL DEFAULT 'Home',
  `full_name` VARCHAR(150) NOT NULL,
  `phone` VARCHAR(30) NOT NULL,
  `street_line1` TEXT NOT NULL,
  `landmark` VARCHAR(180) DEFAULT NULL,
  `city` VARCHAR(100) NOT NULL,
  `state` VARCHAR(100) NOT NULL,
  `pincode` VARCHAR(10) NOT NULL,
  `country_code` CHAR(2) NOT NULL DEFAULT 'IN',
  `is_default` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_addresses_user` (`user_id`),
  CONSTRAINT `fk_addresses_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 3. BRANDS & CATEGORIES
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `brands` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(120) NOT NULL,
  `legal_entity` VARCHAR(180) NOT NULL,
  `slug` VARCHAR(100) NOT NULL,
  `tagline` VARCHAR(255) DEFAULT NULL,
  `description` TEXT DEFAULT NULL,
  `logo_url` VARCHAR(255) DEFAULT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_brands_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `categories` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(120) NOT NULL,
  `slug` VARCHAR(120) NOT NULL,
  `tagline` VARCHAR(255) DEFAULT NULL,
  `description` TEXT DEFAULT NULL,
  `hero_image` VARCHAR(255) DEFAULT NULL,
  `promo_title` VARCHAR(200) DEFAULT NULL,
  `promo_copy` TEXT DEFAULT NULL,
  `display_order` INT NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_categories_slug` (`slug`),
  KEY `idx_categories_order` (`display_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 4. PRODUCTS (CONTENT SEPARATE FROM VARIANTS)
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `products` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `brand_id` INT UNSIGNED NOT NULL,
  `category_id` INT UNSIGNED NOT NULL,
  `sku_prefix` VARCHAR(50) NOT NULL,
  `name` VARCHAR(200) NOT NULL,
  `plain_name` VARCHAR(220) NOT NULL,
  `slug` VARCHAR(160) NOT NULL,
  `tagline` VARCHAR(255) NOT NULL,
  `description_paragraphs` JSON NOT NULL,
  `how_to_make_title` VARCHAR(180) DEFAULT 'How to make',
  `how_to_make_steps` JSON DEFAULT NULL,
  `how_to_make_note` TEXT DEFAULT NULL,
  `adult_serving_note` TEXT DEFAULT NULL,
  `key_facts_summary` TEXT DEFAULT NULL,
  `pairings` VARCHAR(255) DEFAULT NULL,
  `allergen_summary` VARCHAR(255) DEFAULT NULL,
  `confirm_flags` JSON DEFAULT NULL,
  `name_status` ENUM('approved', 'proposed') NOT NULL DEFAULT 'approved',
  `publish_status` ENUM('draft', 'pending_review', 'published', 'archived') NOT NULL DEFAULT 'published',
  `is_featured` TINYINT(1) NOT NULL DEFAULT 0,
  `is_bestseller` TINYINT(1) NOT NULL DEFAULT 0,
  `is_new_arrival` TINYINT(1) NOT NULL DEFAULT 0,
  `is_product_of_week` TINYINT(1) NOT NULL DEFAULT 0,
  `seasonal_edition` VARCHAR(80) DEFAULT NULL,
  `health_claims_restricted` TINYINT(1) NOT NULL DEFAULT 0,
  `reconciliation_notes` TEXT DEFAULT NULL,
  `display_order` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_products_slug` (`slug`),
  KEY `idx_products_cat` (`category_id`),
  KEY `idx_products_status` (`publish_status`),
  KEY `idx_products_name_status` (`name_status`),
  CONSTRAINT `fk_products_brand` FOREIGN KEY (`brand_id`) REFERENCES `brands` (`id`),
  CONSTRAINT `fk_products_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 5. PRODUCT VARIANTS (PACK SIZES, EDITIONS & PAISE PRICING)
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `product_variants` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `product_id` INT UNSIGNED NOT NULL,
  `sku` VARCHAR(80) NOT NULL,
  `title` VARCHAR(160) NOT NULL,
  `pack_size_label` VARCHAR(160) NOT NULL,
  `net_quantity_value` DECIMAL(10,2) DEFAULT NULL,
  `net_quantity_unit` VARCHAR(30) DEFAULT NULL,
  `weight_grams` INT UNSIGNED NOT NULL DEFAULT 0,
  `price_paise` BIGINT UNSIGNED DEFAULT NULL,
  `mrp_paise` BIGINT UNSIGNED DEFAULT NULL,
  `unit_sale_price_display` VARCHAR(80) DEFAULT NULL,
  `is_edition_variant` TINYINT(1) NOT NULL DEFAULT 0,
  `edition_badge` VARCHAR(80) DEFAULT NULL,
  `edition_description` TEXT DEFAULT NULL,
  `is_default` TINYINT(1) NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `confirm_required` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` TIMESTAMP NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_variants_sku` (`sku`),
  KEY `idx_variants_product` (`product_id`),
  CONSTRAINT `fk_variants_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 6. PRODUCT IMAGES, BADGES, INGREDIENTS, NUTRITION & LABELS
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `product_images` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `product_id` INT UNSIGNED DEFAULT NULL,
  `image_url` VARCHAR(255) NOT NULL,
  `image_role` ENUM('main', 'gallery', 'lifestyle', 'packaging', 'label', 'campaign', 'review') NOT NULL DEFAULT 'gallery',
  `alt_text` VARCHAR(255) DEFAULT NULL,
  `review_status` ENUM('approved', 'pending_review', 'rejected') NOT NULL DEFAULT 'approved',
  `review_note` TEXT DEFAULT NULL,
  `display_order` INT NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_pimg_product` (`product_id`),
  KEY `idx_pimg_review` (`review_status`),
  CONSTRAINT `fk_pimg_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `product_badges` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `product_id` INT UNSIGNED NOT NULL,
  `badge_label` VARCHAR(80) NOT NULL,
  `badge_type` ENUM('dietary', 'seasonal', 'claim') NOT NULL DEFAULT 'dietary',
  `display_order` INT NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_pbadge_product` (`product_id`),
  CONSTRAINT `fk_pbadge_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `product_ingredients` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `product_id` INT UNSIGNED NOT NULL,
  `ingredients_text` TEXT DEFAULT NULL,
  `allergen_declaration` TEXT DEFAULT NULL,
  `verification_status` ENUM('pending_final_label', 'verified') NOT NULL DEFAULT 'pending_final_label',
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_ping_product` (`product_id`),
  CONSTRAINT `fk_ping_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `product_nutritional_facts` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `product_id` INT UNSIGNED NOT NULL,
  `serving_size` VARCHAR(100) DEFAULT NULL,
  `servings_per_pack` VARCHAR(50) DEFAULT NULL,
  `energy_kcal` VARCHAR(40) DEFAULT NULL,
  `protein_g` VARCHAR(40) DEFAULT NULL,
  `carbohydrate_g` VARCHAR(40) DEFAULT NULL,
  `total_sugars_g` VARCHAR(40) DEFAULT NULL,
  `added_sugars_g` VARCHAR(40) DEFAULT NULL,
  `total_fat_g` VARCHAR(40) DEFAULT NULL,
  `saturated_fat_g` VARCHAR(40) DEFAULT NULL,
  `trans_fat_g` VARCHAR(40) DEFAULT NULL,
  `sodium_mg` VARCHAR(40) DEFAULT NULL,
  `extra_nutrients_json` JSON DEFAULT NULL,
  `verification_status` ENUM('pending_final_label', 'verified') NOT NULL DEFAULT 'pending_final_label',
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_pnut_product` (`product_id`),
  CONSTRAINT `fk_pnut_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `product_labels` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `product_id` INT UNSIGNED NOT NULL,
  `net_quantity` VARCHAR(120) DEFAULT NULL,
  `mrp_inclusive_taxes` VARCHAR(120) DEFAULT NULL,
  `unit_sale_price` VARCHAR(120) DEFAULT NULL,
  `manufacturer_name` VARCHAR(255) DEFAULT NULL,
  `manufacturer_address` TEXT DEFAULT NULL,
  `packer_details` TEXT DEFAULT NULL,
  `consumer_care_details` TEXT DEFAULT NULL,
  `country_of_origin` VARCHAR(100) NOT NULL DEFAULT 'India',
  `vegetarian_symbol` TINYINT(1) NOT NULL DEFAULT 1,
  `fssai_licence_no` VARCHAR(32) DEFAULT NULL,
  `fssai_logo_verified` TINYINT(1) NOT NULL DEFAULT 0,
  `verification_status` ENUM('pending_final_label', 'verified') NOT NULL DEFAULT 'pending_final_label',
  `verified_by_user_id` INT UNSIGNED DEFAULT NULL,
  `verified_at` TIMESTAMP NULL DEFAULT NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_plabel_product` (`product_id`),
  CONSTRAINT `fk_plabel_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 7. INVENTORY & AUDIT MOVEMENTS
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `inventory` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `variant_id` INT UNSIGNED NOT NULL,
  `stock_on_hand` INT NOT NULL DEFAULT 0,
  `stock_reserved` INT NOT NULL DEFAULT 0,
  `low_stock_threshold` INT NOT NULL DEFAULT 10,
  `warehouse_location` VARCHAR(150) NOT NULL DEFAULT 'Delhi NCR Hub',
  `batch_number` VARCHAR(60) DEFAULT NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_inventory_variant` (`variant_id`),
  CONSTRAINT `fk_inv_variant` FOREIGN KEY (`variant_id`) REFERENCES `product_variants` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `inventory_movements` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `variant_id` INT UNSIGNED NOT NULL,
  `order_id` INT UNSIGNED DEFAULT NULL,
  `admin_user_id` INT UNSIGNED DEFAULT NULL,
  `movement_type` ENUM('initial_seed', 'restock', 'manual_addition', 'manual_reduction', 'damage_spoilage', 'cycle_correction', 'order_reservation', 'order_deduction', 'order_cancellation_restore') NOT NULL,
  `quantity_change` INT NOT NULL,
  `balance_after` INT NOT NULL,
  `notes` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_im_variant` (`variant_id`),
  KEY `idx_im_created` (`created_at`),
  CONSTRAINT `fk_im_variant` FOREIGN KEY (`variant_id`) REFERENCES `product_variants` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 8. CARTS, WISHLISTS, COUPONS & SHIPPING ZONES
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `carts` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED DEFAULT NULL,
  `guest_token` VARCHAR(80) DEFAULT NULL,
  `coupon_code` VARCHAR(50) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_carts_guest` (`guest_token`),
  KEY `idx_carts_user` (`user_id`),
  CONSTRAINT `fk_carts_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `cart_items` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `cart_id` INT UNSIGNED NOT NULL,
  `variant_id` INT UNSIGNED NOT NULL,
  `quantity` INT UNSIGNED NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_cart_variant` (`cart_id`, `variant_id`),
  CONSTRAINT `fk_ci_cart` FOREIGN KEY (`cart_id`) REFERENCES `carts` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_ci_variant` FOREIGN KEY (`variant_id`) REFERENCES `product_variants` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `wishlists` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_wishlists_user` (`user_id`),
  CONSTRAINT `fk_wl_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `wishlist_items` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `wishlist_id` INT UNSIGNED NOT NULL,
  `product_id` INT UNSIGNED NOT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_wl_item` (`wishlist_id`, `product_id`),
  CONSTRAINT `fk_wli_wishlist` FOREIGN KEY (`wishlist_id`) REFERENCES `wishlists` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_wli_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `coupons` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `code` VARCHAR(50) NOT NULL,
  `description` VARCHAR(255) DEFAULT NULL,
  `discount_type` ENUM('percentage', 'fixed_paise') NOT NULL DEFAULT 'percentage',
  `discount_value` BIGINT UNSIGNED NOT NULL,
  `min_order_paise` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  `max_discount_paise` BIGINT UNSIGNED DEFAULT NULL,
  `usage_limit` INT UNSIGNED DEFAULT NULL,
  `used_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `starts_at` DATE DEFAULT NULL,
  `expires_at` DATE DEFAULT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_coupons_code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `shipping_zones` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `zone_name` VARCHAR(120) NOT NULL,
  `state_name` VARCHAR(100) NOT NULL,
  `pincode_prefix` VARCHAR(6) DEFAULT NULL,
  `standard_shipping_paise` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  `free_shipping_threshold_paise` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  `estimated_days_label` VARCHAR(80) DEFAULT 'Standard Pan-India Delivery',
  `is_serviceable` TINYINT(1) NOT NULL DEFAULT 1,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_sz_state` (`state_name`),
  KEY `idx_sz_prefix` (`pincode_prefix`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 9. ORDERS, SNAPSHOT ITEMS & FULFILMENT HISTORY
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `orders` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_number` VARCHAR(60) NOT NULL,
  `user_id` INT UNSIGNED DEFAULT NULL,
  `customer_name` VARCHAR(150) NOT NULL,
  `customer_email` VARCHAR(191) NOT NULL,
  `customer_phone` VARCHAR(30) NOT NULL,
  `shipping_street` TEXT NOT NULL,
  `shipping_landmark` VARCHAR(180) DEFAULT NULL,
  `shipping_city` VARCHAR(100) NOT NULL,
  `shipping_state` VARCHAR(100) NOT NULL,
  `shipping_pincode` VARCHAR(10) NOT NULL,
  `subtotal_paise` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  `discount_paise` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  `coupon_code` VARCHAR(50) DEFAULT NULL,
  `shipping_paise` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  `total_paise` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  `currency` CHAR(3) NOT NULL DEFAULT 'INR',
  `payment_gateway_status` ENUM('coming_soon', 'pending_integration', 'offline_pending') NOT NULL DEFAULT 'coming_soon',
  `payment_method_label` VARCHAR(120) NOT NULL DEFAULT 'Online Payments Coming Soon',
  `fulfilment_status` ENUM('placed', 'confirmed', 'packed', 'dispatched', 'in_transit', 'delivered', 'cancelled') NOT NULL DEFAULT 'placed',
  `courier_name` VARCHAR(120) DEFAULT NULL,
  `awb_number` VARCHAR(120) DEFAULT NULL,
  `tracking_url` VARCHAR(255) DEFAULT NULL,
  `customer_notes` TEXT DEFAULT NULL,
  `internal_notes` TEXT DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_orders_number` (`order_number`),
  KEY `idx_orders_user` (`user_id`),
  KEY `idx_orders_email` (`customer_email`),
  KEY `idx_orders_status` (`fulfilment_status`),
  CONSTRAINT `fk_orders_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `order_items` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_id` INT UNSIGNED NOT NULL,
  `product_id` INT UNSIGNED DEFAULT NULL,
  `variant_id` INT UNSIGNED DEFAULT NULL,
  `product_name_snapshot` VARCHAR(200) NOT NULL,
  `plain_name_snapshot` VARCHAR(220) NOT NULL,
  `variant_title_snapshot` VARCHAR(160) NOT NULL,
  `sku_snapshot` VARCHAR(80) NOT NULL,
  `pack_size_snapshot` VARCHAR(160) NOT NULL,
  `unit_price_paise` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  `quantity` INT UNSIGNED NOT NULL DEFAULT 1,
  `line_total_paise` BIGINT UNSIGNED NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_oi_order` (`order_id`),
  CONSTRAINT `fk_oi_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_oi_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_oi_variant` FOREIGN KEY (`variant_id`) REFERENCES `product_variants` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `order_status_history` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_id` INT UNSIGNED NOT NULL,
  `status` VARCHAR(60) NOT NULL,
  `note` TEXT DEFAULT NULL,
  `courier_name` VARCHAR(120) DEFAULT NULL,
  `awb_number` VARCHAR(120) DEFAULT NULL,
  `changed_by_user_id` INT UNSIGNED DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_osh_order` (`order_id`),
  CONSTRAINT `fk_osh_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 10. REVIEWS, CONTACT ENQUIRIES & NEWSLETTER
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `reviews` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `product_id` INT UNSIGNED NOT NULL,
  `user_id` INT UNSIGNED DEFAULT NULL,
  `author_name` VARCHAR(120) NOT NULL,
  `author_city` VARCHAR(100) DEFAULT NULL,
  `rating` TINYINT UNSIGNED NOT NULL,
  `title` VARCHAR(200) DEFAULT NULL,
  `comment` TEXT NOT NULL,
  `status` ENUM('pending', 'approved', 'rejected') NOT NULL DEFAULT 'pending',
  `is_verified_buyer` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_reviews_product` (`product_id`),
  KEY `idx_reviews_status` (`status`),
  CONSTRAINT `fk_rev_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_rev_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `contact_enquiries` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `ticket_number` VARCHAR(40) NOT NULL,
  `full_name` VARCHAR(150) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `phone` VARCHAR(30) NOT NULL,
  `city` VARCHAR(100) NOT NULL,
  `enquiry_type` ENUM(
    'Order Support',
    'Product Question',
    'Feedback',
    'Retail or Distribution',
    'Café/Restaurant/Bar',
    'Corporate Gifting or Bulk Order',
    'Collaboration or Media',
    'Careers',
    'Other'
  ) NOT NULL,
  `order_id_ref` VARCHAR(60) DEFAULT NULL,
  `message` TEXT NOT NULL,
  `status` ENUM('new', 'in_progress', 'resolved', 'closed') NOT NULL DEFAULT 'new',
  `internal_notes` TEXT DEFAULT NULL,
  `email_dispatched` TINYINT(1) NOT NULL DEFAULT 0,
  `ip_address` VARCHAR(45) DEFAULT NULL,
  `assigned_to_user_id` INT UNSIGNED DEFAULT NULL,
  `resolved_at` TIMESTAMP NULL DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_ce_ticket` (`ticket_number`),
  KEY `idx_ce_type` (`enquiry_type`),
  KEY `idx_ce_status` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `newsletter_subscribers` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `email` VARCHAR(191) NOT NULL,
  `status` ENUM('subscribed', 'unsubscribed') NOT NULL DEFAULT 'subscribed',
  `subscribed_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_ns_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- --------------------------------------------------------
-- 11. CMS, BANNERS, GALLERY, SETTINGS, NOTIFICATIONS & AUDIT LOGS
-- --------------------------------------------------------
CREATE TABLE IF NOT EXISTS `homepage_banners` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `placement` ENUM('announcement_bar', 'hero', 'promo_strip', 'category_feature') NOT NULL DEFAULT 'hero',
  `title` VARCHAR(220) NOT NULL,
  `subtitle` TEXT DEFAULT NULL,
  `cta_label` VARCHAR(100) DEFAULT NULL,
  `cta_link` VARCHAR(255) DEFAULT NULL,
  `image_url` VARCHAR(255) DEFAULT NULL,
  `mobile_image_url` VARCHAR(255) DEFAULT NULL,
  `display_order` INT NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `homepage_sections` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `section_key` VARCHAR(80) NOT NULL,
  `heading` VARCHAR(220) NOT NULL,
  `subheading` TEXT DEFAULT NULL,
  `body_text` TEXT DEFAULT NULL,
  `cta_label` VARCHAR(100) DEFAULT NULL,
  `cta_link` VARCHAR(255) DEFAULT NULL,
  `config_json` JSON DEFAULT NULL,
  `display_order` INT NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_hs_key` (`section_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `gallery_images` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `title` VARCHAR(200) NOT NULL,
  `category_tag` VARCHAR(80) NOT NULL DEFAULT 'lifestyle',
  `image_url` VARCHAR(255) NOT NULL,
  `caption` VARCHAR(255) DEFAULT NULL,
  `product_id` INT UNSIGNED DEFAULT NULL,
  `display_order` INT NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_gal_tag` (`category_tag`),
  CONSTRAINT `fk_gal_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `content_pages` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `slug` VARCHAR(100) NOT NULL,
  `title` VARCHAR(200) NOT NULL,
  `subtitle` VARCHAR(255) DEFAULT NULL,
  `sections_json` JSON NOT NULL,
  `status` ENUM('draft', 'published') NOT NULL DEFAULT 'published',
  `client_approval_note` VARCHAR(255) DEFAULT NULL,
  `updated_by_user_id` INT UNSIGNED DEFAULT NULL,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_cp_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `site_settings` (
  `setting_key` VARCHAR(100) NOT NULL,
  `setting_value` TEXT NOT NULL,
  `setting_group` VARCHAR(60) NOT NULL DEFAULT 'general',
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`setting_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `notifications` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `title` VARCHAR(180) NOT NULL,
  `message` TEXT NOT NULL,
  `category` ENUM('order', 'inventory', 'enquiry', 'review', 'system') NOT NULL DEFAULT 'system',
  `link` VARCHAR(255) DEFAULT NULL,
  `is_read` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_notif_read` (`is_read`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `admin_activity_logs` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `admin_user_id` INT UNSIGNED DEFAULT NULL,
  `admin_email` VARCHAR(191) DEFAULT NULL,
  `action` VARCHAR(100) NOT NULL,
  `entity_type` VARCHAR(80) NOT NULL,
  `entity_id` VARCHAR(80) DEFAULT NULL,
  `details_json` JSON DEFAULT NULL,
  `ip_address` VARCHAR(45) DEFAULT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_aal_entity` (`entity_type`, `entity_id`),
  KEY `idx_aal_created` (`created_at`),
  CONSTRAINT `fk_aal_user` FOREIGN KEY (`admin_user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;

-- ==============================================================================
-- FLOOF(TM) BY M/S PRIMOVA FOODS — APPROVED CLIENT COPY & CATALOGUE SEEDER
-- Source of truth: Primova Foods & Floof Website Copy DOCX + Client Image ZIP
-- Zero invented prices, ingredients, nutrition facts, reviews, or FSSAI numbers.
-- ==============================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- 1. ADMIN ROLES & PERMISSIONS
INSERT INTO `admin_roles` (`id`, `slug`, `name`, `description`) VALUES (1, 'super_admin', 'Super Admin', 'Full platform governance, staff RBAC, settings, and audit logs') ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `description`=VALUES(`description`);
INSERT INTO `admin_roles` (`id`, `slug`, `name`, `description`) VALUES (2, 'catalogue_manager', 'Catalogue Manager', 'Manage products, categories, images, labels, CMS pages, and reviews') ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `description`=VALUES(`description`);
INSERT INTO `admin_roles` (`id`, `slug`, `name`, `description`) VALUES (3, 'inventory_manager', 'Inventory Manager', 'Manage stock levels, adjustments, low-stock alerts, and stock history') ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `description`=VALUES(`description`);
INSERT INTO `admin_roles` (`id`, `slug`, `name`, `description`) VALUES (4, 'fulfilment_manager', 'Fulfilment Manager', 'Manage orders, packing, courier/AWB assignment, and stock reconciliation') ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `description`=VALUES(`description`);
INSERT INTO `admin_roles` (`id`, `slug`, `name`, `description`) VALUES (5, 'customer_support', 'Customer Support', 'Manage contact enquiries, customer accounts, orders view, and reviews') ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `description`=VALUES(`description`);
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_key`) VALUES (1, 'dashboard.view');
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_key`) VALUES (1, 'products.manage');
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_key`) VALUES (1, 'categories.manage');
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_key`) VALUES (1, 'brands.manage');
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_key`) VALUES (1, 'images.manage');
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_key`) VALUES (1, 'inventory.manage');
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_key`) VALUES (1, 'orders.manage');
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_key`) VALUES (1, 'customers.view');
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_key`) VALUES (1, 'coupons.manage');
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_key`) VALUES (1, 'reviews.manage');
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_key`) VALUES (1, 'enquiries.manage');
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_key`) VALUES (1, 'content.manage');
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_key`) VALUES (1, 'gallery.manage');
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_key`) VALUES (1, 'reports.view');
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_key`) VALUES (1, 'staff.manage');
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_key`) VALUES (1, 'settings.manage');
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_key`) VALUES (1, 'audit.view');
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_key`) VALUES (2, 'dashboard.view');
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_key`) VALUES (2, 'products.manage');
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_key`) VALUES (2, 'categories.manage');
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_key`) VALUES (2, 'brands.manage');
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_key`) VALUES (2, 'images.manage');
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_key`) VALUES (2, 'reviews.manage');
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_key`) VALUES (2, 'content.manage');
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_key`) VALUES (2, 'gallery.manage');
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_key`) VALUES (3, 'dashboard.view');
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_key`) VALUES (3, 'inventory.manage');
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_key`) VALUES (3, 'products.view');
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_key`) VALUES (3, 'orders.view');
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_key`) VALUES (3, 'reports.view');
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_key`) VALUES (4, 'dashboard.view');
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_key`) VALUES (4, 'orders.manage');
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_key`) VALUES (4, 'inventory.view');
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_key`) VALUES (4, 'reports.view');
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_key`) VALUES (5, 'dashboard.view');
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_key`) VALUES (5, 'enquiries.manage');
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_key`) VALUES (5, 'customers.view');
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_key`) VALUES (5, 'orders.view');
INSERT IGNORE INTO `role_permissions` (`role_id`, `permission_key`) VALUES (5, 'reviews.manage');

-- 2. INITIAL STAFF ACCOUNTS & MIGRATED CUSTOMER
INSERT INTO `users` (`id`, `name`, `email`, `phone`, `password_hash`, `role`, `admin_role_id`, `status`) VALUES (1, 'Priyanshi Garg (Super Admin)', 'admin@primovafoods.com', '+91 70422 37770', '$2y$10$Q/2DZhOju1hDU6Jd3PBJ1ueHEl0IwJh4H00FSAVvTuOC7/Risp5L6', 'staff', 1, 'active') ON DUPLICATE KEY UPDATE `name`=VALUES(`name`);
INSERT INTO `users` (`id`, `name`, `email`, `phone`, `password_hash`, `role`, `admin_role_id`, `status`) VALUES (2, 'Catalogue Team', 'catalogue@primovafoods.com', '+91 70422 37770', '$2y$10$Q/2DZhOju1hDU6Jd3PBJ1ueHEl0IwJh4H00FSAVvTuOC7/Risp5L6', 'staff', 2, 'active') ON DUPLICATE KEY UPDATE `name`=VALUES(`name`);
INSERT INTO `users` (`id`, `name`, `email`, `phone`, `password_hash`, `role`, `admin_role_id`, `status`) VALUES (3, 'Inventory Team', 'inventory@primovafoods.com', '+91 70422 37770', '$2y$10$Q/2DZhOju1hDU6Jd3PBJ1ueHEl0IwJh4H00FSAVvTuOC7/Risp5L6', 'staff', 3, 'active') ON DUPLICATE KEY UPDATE `name`=VALUES(`name`);
INSERT INTO `users` (`id`, `name`, `email`, `phone`, `password_hash`, `role`, `admin_role_id`, `status`) VALUES (4, 'Fulfilment Team', 'fulfilment@primovafoods.com', '+91 70422 37770', '$2y$10$Q/2DZhOju1hDU6Jd3PBJ1ueHEl0IwJh4H00FSAVvTuOC7/Risp5L6', 'staff', 4, 'active') ON DUPLICATE KEY UPDATE `name`=VALUES(`name`);
INSERT INTO `users` (`id`, `name`, `email`, `phone`, `password_hash`, `role`, `admin_role_id`, `status`) VALUES (5, 'Customer Support Team', 'support@primovafoods.com', '+91 70422 37770', '$2y$10$Q/2DZhOju1hDU6Jd3PBJ1ueHEl0IwJh4H00FSAVvTuOC7/Risp5L6', 'staff', 5, 'active') ON DUPLICATE KEY UPDATE `name`=VALUES(`name`);
INSERT INTO `users` (`id`, `name`, `email`, `phone`, `password_hash`, `role`, `admin_role_id`, `status`) VALUES (6, 'Aaditya Vikram', 'aadi@primovafoods.in', '+91 98765 43210', '$2y$10$QkXl5cTq1Y5yQxPZ6XhM..L8eBq5FkE3gV.6eR6n0C3eP4zK0dM2S', 'customer', NULL, 'active') ON DUPLICATE KEY UPDATE `name`=VALUES(`name`);

-- 3. BRAND: FLOOF(TM) BY M/S PRIMOVA FOODS
INSERT INTO `brands` (`id`, `name`, `legal_entity`, `slug`, `tagline`, `description`, `is_active`) VALUES (1, 'Floof™', 'M/s Primova Foods', 'floof', 'Big flavour. Zero fuss.', 'Primova Foods is a food company based in New Delhi that makes flavour-forward products for young India. Our consumer brand, Floof™, offers 28 products across four categories: pancake mixes, milkshake mixes, mocktail mixes and snack seasonings.', 1) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `description`=VALUES(`description`);

-- 4. CATEGORIES (4 APPROVED RANGES)
INSERT INTO `categories` (`id`, `name`, `slug`, `tagline`, `description`, `hero_image`, `promo_title`, `promo_copy`, `display_order`, `is_active`) VALUES (1, 'Pancakes & Bakes', 'pancakes-bakes', 'Add milk. Shake. Pour.', 'Café-style pancakes without the mixing bowl. Our pancake mixes are made to be cooked with milk and shaken in the reusable Floof shaker, so batter is ready in moments and there''s almost nothing to wash up. Start with the Starter Shaker Kit, then choose from four pancake flavours in 150 g pouches. For something sweeter, Mug Life makes a warm chocolate lava cake in a mug, in minutes.', '/images/floof/lifestyle/vanilla-cloud-pancake-delight-10.png', 'Add milk. Shake. Pour.', 'No bowl to wash, no whisk needed. Egg-free recipes cooked with milk for a richer, creamier pancake.', 1, 1) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `description`=VALUES(`description`);
INSERT INTO `categories` (`id`, `name`, `slug`, `tagline`, `description`, `hero_image`, `promo_title`, `promo_copy`, `display_order`, `is_active`) VALUES (2, 'Milkshake Mixes', 'milkshake-mixes', 'Your café shake, made at home.', 'Add our mix to chilled milk and you have a thick, flavourful shake in moments. The range covers the classics (chocolate, butterscotch, strawberry and cold coffee) alongside Indian favourites like rose milk and kesar badam, plus seasonal editions for summer and the festive season. Every mix comes in a 150 g pouch.', NULL, 'Your café shake, made at home.', '150 g pouches in classic flavours and Indian favourites — stir or shake into chilled milk.', 2, 1) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `description`=VALUES(`description`);
INSERT INTO `categories` (`id`, `name`, `slug`, `tagline`, `description`, `hero_image`, `promo_title`, `promo_copy`, `display_order`, `is_active`) VALUES (3, 'Mocktail Mixes', 'mocktail-mixes', 'One sachet. One glass. Instant party.', 'Each sachet turns chilled water or soda into a bright, bar-style drink. Our adult flavours are inspired by classic cocktails and double as mixers, while Shikanji Shake-Up and Melon Drama are made for the whole family. In summer, look out for our desi drops: jaljeera and aam panna.', '/images/floof/brand-campaigns/floof-mocktail-mix-collection.png', 'One sachet. One glass. Instant party.', 'Single-serve sachets, 8 × 14 g per carton (confirm). Dissolve in 60 ml water first, fill with ice, top up to 200 ml.', 3, 1) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `description`=VALUES(`description`);
INSERT INTO `categories` (`id`, `name`, `slug`, `tagline`, `description`, `hero_image`, `promo_title`, `promo_copy`, `display_order`, `is_active`) VALUES (4, 'Snack Seasonings', 'snack-seasonings', 'Shake it on. Level it up.', 'The flavours you love on packaged snacks, ready to sprinkle on food you make yourself. Shake them over fries, popcorn, momos, wings, pakodas and pizza. Six flavours, from cheesy and smoky to tangy desi masala.', '/images/floof/lifestyle/floof-chatpata-masala-snack-magic-3.png', 'Shake it on. Level it up.', 'Sprinkle-top jars made to shake over hot fries, popcorn, momos, wings, pakodas and pizza.', 4, 1) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `description`=VALUES(`description`);

-- 5. PRODUCTS, VARIANTS, BADGES, LABELS, NUTRITION, INGREDIENTS & INVENTORY
INSERT INTO `products` (`id`, `brand_id`, `category_id`, `sku_prefix`, `name`, `plain_name`, `slug`, `tagline`, `description_paragraphs`, `how_to_make_title`, `how_to_make_steps`, `how_to_make_note`, `adult_serving_note`, `key_facts_summary`, `pairings`, `allergen_summary`, `confirm_flags`, `name_status`, `publish_status`, `is_featured`, `is_bestseller`, `is_new_arrival`, `is_product_of_week`, `seasonal_edition`, `health_claims_restricted`, `reconciliation_notes`, `display_order`) VALUES (1, 1, 1, 'FLF-PNC-VC', 'Vanilla Cloud', 'Classic Vanilla Pancake Mix', 'vanilla-cloud', 'Soft, fluffy, and good with anything.', '["Vanilla Cloud is the pancake everything else is measured against. It cooks up light and fluffy, with a gentle vanilla aroma and a buttery, café-style finish. We add milk solids to the mix and cook it with milk, which gives a richer, creamier pancake than water-based mixes.","It''s the easiest place to start if you''re new to Floof, and the best base for toppings. Stack it high with honey and butter, add fresh fruit and cream, or go all out with chocolate sauce and sprinkles."]', 'How to make (shaker method)', '["Empty one 150 g pouch into your Floof shaker.","Add cold toned milk up to the fill line, about 190 ml (confirm). With full-cream milk, add about 10 ml more (confirm).","Close the lid and shake until the batter is smooth.","Heat a lightly greased non-stick pan on medium heat.","Pour the batter straight from the shaker. Flip when bubbles form on top, and cook until both sides are golden.","Use the batter straight away, or refrigerate it and use it within 24 hours. Wash the shaker right after use."]', '**No shaker?** Whisk the pouch with the same amount of milk in a bowl until smooth, then cook the same way.', NULL, '150 g pouch · made with milk · contains wheat (gluten) and milk (confirm on final label)', 'Milk (about 190 ml toned milk or +10 ml full-cream milk, confirm)', 'Contains wheat (gluten) and milk (confirm on final label)', '["190 ml cold toned milk / +10 ml full-cream milk (confirm)","Allergens confirm on final label","Price & MRP pending final label"]', 'approved', 'published', 1, 1, 0, 1, NULL, 0, NULL, 1) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `plain_name`=VALUES(`plain_name`);
INSERT INTO `product_variants` (`id`, `product_id`, `sku`, `title`, `pack_size_label`, `net_quantity_value`, `net_quantity_unit`, `weight_grams`, `price_paise`, `mrp_paise`, `unit_sale_price_display`, `is_edition_variant`, `edition_badge`, `edition_description`, `is_default`, `is_active`, `confirm_required`) VALUES (1, 1, 'FLF-PNC-VC-150G', '150 g Pouch', '150 g pouch', 150, 'g', 150, NULL, NULL, NULL, 0, NULL, NULL, 1, 1, 0) ON DUPLICATE KEY UPDATE `title`=VALUES(`title`);
INSERT IGNORE INTO `inventory` (`variant_id`, `stock_on_hand`, `stock_reserved`, `low_stock_threshold`, `warehouse_location`) VALUES (1, 0, 0, 10, 'New Delhi Hub');
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (1, 'Vegetarian', 'dietary', 1);
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (1, 'Egg-free', 'dietary', 2);
INSERT IGNORE INTO `product_ingredients` (`product_id`, `ingredients_text`, `allergen_declaration`, `verification_status`) VALUES (1, NULL, 'Contains wheat (gluten) and milk (confirm on final label)', 'pending_final_label');
INSERT IGNORE INTO `product_nutritional_facts` (`product_id`, `verification_status`) VALUES (1, 'pending_final_label');
INSERT IGNORE INTO `product_labels` (`product_id`, `net_quantity`, `country_of_origin`, `consumer_care_details`, `vegetarian_symbol`, `verification_status`) VALUES (1, '150 g pouch', 'India', 'M/s Primova Foods, 7/15 Roop Nagar, Delhi 110007, India | primovafoods@gmail.com | +91 70422 37770', 1, 'pending_final_label');
INSERT INTO `products` (`id`, `brand_id`, `category_id`, `sku_prefix`, `name`, `plain_name`, `slug`, `tagline`, `description_paragraphs`, `how_to_make_title`, `how_to_make_steps`, `how_to_make_note`, `adult_serving_note`, `key_facts_summary`, `pairings`, `allergen_summary`, `confirm_flags`, `name_status`, `publish_status`, `is_featured`, `is_bestseller`, `is_new_arrival`, `is_product_of_week`, `seasonal_edition`, `health_claims_restricted`, `reconciliation_notes`, `display_order`) VALUES (2, 1, 1, 'FLF-PNC-GH', 'Golden Hour', 'Butterscotch Pancake Mix', 'golden-hour-pancake', 'Warm, buttery, caramel-sweet.', '["Golden Hour brings the taste of butterscotch to your breakfast plate. Brown sugar and butterscotch flavour give these pancakes a toffee-like sweetness and a deep golden colour, with a buttery note in every bite.","Serve them warm with a drizzle of caramel sauce, a scoop of ice cream, or sliced banana and a sprinkle of crushed nuts. They''re a weekend-morning favourite and an easy dessert after dinner."]', 'How to make (shaker method)', '["Empty one 150 g pouch into your Floof shaker.","Add cold toned milk up to the fill line, about 190 ml (confirm). With full-cream milk, add about 10 ml more (confirm).","Close the lid and shake until the batter is smooth.","Heat a lightly greased non-stick pan on medium heat.","Pour the batter straight from the shaker. Flip when bubbles form on top, and cook until both sides are golden.","Use the batter straight away, or refrigerate it and use it within 24 hours. Wash the shaker right after use."]', '**No shaker?** Whisk the pouch with the same amount of milk in a bowl until smooth, then cook the same way.', NULL, '150 g pouch · made with milk · contains wheat (gluten) and milk (confirm on final label)', 'Milk (about 190 ml toned milk, confirm)', 'Contains wheat (gluten) and milk (confirm on final label)', '["190 ml cold toned milk / +10 ml full-cream milk (confirm)","Allergens confirm on final label","Price & MRP pending final label","Product photography pending"]', 'approved', 'published', 1, 0, 1, 0, NULL, 0, NULL, 2) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `plain_name`=VALUES(`plain_name`);
INSERT INTO `product_variants` (`id`, `product_id`, `sku`, `title`, `pack_size_label`, `net_quantity_value`, `net_quantity_unit`, `weight_grams`, `price_paise`, `mrp_paise`, `unit_sale_price_display`, `is_edition_variant`, `edition_badge`, `edition_description`, `is_default`, `is_active`, `confirm_required`) VALUES (2, 2, 'FLF-PNC-GH-150G', '150 g Pouch', '150 g pouch', 150, 'g', 150, NULL, NULL, NULL, 0, NULL, NULL, 1, 1, 0) ON DUPLICATE KEY UPDATE `title`=VALUES(`title`);
INSERT IGNORE INTO `inventory` (`variant_id`, `stock_on_hand`, `stock_reserved`, `low_stock_threshold`, `warehouse_location`) VALUES (2, 0, 0, 10, 'New Delhi Hub');
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (2, 'Vegetarian', 'dietary', 1);
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (2, 'Egg-free', 'dietary', 2);
INSERT IGNORE INTO `product_ingredients` (`product_id`, `ingredients_text`, `allergen_declaration`, `verification_status`) VALUES (2, NULL, 'Contains wheat (gluten) and milk (confirm on final label)', 'pending_final_label');
INSERT IGNORE INTO `product_nutritional_facts` (`product_id`, `verification_status`) VALUES (2, 'pending_final_label');
INSERT IGNORE INTO `product_labels` (`product_id`, `net_quantity`, `country_of_origin`, `consumer_care_details`, `vegetarian_symbol`, `verification_status`) VALUES (2, '150 g pouch', 'India', 'M/s Primova Foods, 7/15 Roop Nagar, Delhi 110007, India | primovafoods@gmail.com | +91 70422 37770', 1, 'pending_final_label');
INSERT INTO `products` (`id`, `brand_id`, `category_id`, `sku_prefix`, `name`, `plain_name`, `slug`, `tagline`, `description_paragraphs`, `how_to_make_title`, `how_to_make_steps`, `how_to_make_note`, `adult_serving_note`, `key_facts_summary`, `pairings`, `allergen_summary`, `confirm_flags`, `name_status`, `publish_status`, `is_featured`, `is_bestseller`, `is_new_arrival`, `is_product_of_week`, `seasonal_edition`, `health_claims_restricted`, `reconciliation_notes`, `display_order`) VALUES (3, 1, 1, 'FLF-PNC-CN', 'Choconana', 'Chocolate Banana Pancake Mix', 'choconana', 'Chocolate first, banana second, gone in minutes.', '["Choconana is our chocolate pancake, with a twist. Rich cocoa gives it a deep chocolate flavour and colour, and real banana powder adds a soft, fruity sweetness that makes it taste like a chocolate-banana dessert.","Top it with sliced bananas and chocolate sauce, a spoonful of peanut butter, or whipped cream. It''s a hit with kids, and with anyone who thinks breakfast should feel like a treat."]', 'How to make (shaker method)', '["Empty one 150 g pouch into your Floof shaker.","Add cold toned milk up to the fill line, about 190 ml (confirm). With full-cream milk, add about 10 ml more (confirm).","Close the lid and shake until the batter is smooth.","Heat a lightly greased non-stick pan on medium heat.","Pour the batter straight from the shaker. Flip when bubbles form on top, and cook until both sides are golden.","Use the batter straight away, or refrigerate it and use it within 24 hours. Wash the shaker right after use."]', '**No shaker?** Whisk the pouch with the same amount of milk in a bowl until smooth, then cook the same way.', NULL, '150 g pouch · made with milk · contains wheat (gluten) and milk (confirm on final label)', 'Milk (about 190 ml toned milk, confirm)', 'Contains wheat (gluten) and milk (confirm on final label)', '["190 ml cold toned milk / +10 ml full-cream milk (confirm)","Allergens confirm on final label","Price & MRP pending final label"]', 'approved', 'published', 1, 1, 0, 0, NULL, 0, NULL, 3) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `plain_name`=VALUES(`plain_name`);
INSERT INTO `product_variants` (`id`, `product_id`, `sku`, `title`, `pack_size_label`, `net_quantity_value`, `net_quantity_unit`, `weight_grams`, `price_paise`, `mrp_paise`, `unit_sale_price_display`, `is_edition_variant`, `edition_badge`, `edition_description`, `is_default`, `is_active`, `confirm_required`) VALUES (3, 3, 'FLF-PNC-CN-150G', '150 g Pouch', '150 g pouch', 150, 'g', 150, NULL, NULL, NULL, 0, NULL, NULL, 1, 1, 0) ON DUPLICATE KEY UPDATE `title`=VALUES(`title`);
INSERT IGNORE INTO `inventory` (`variant_id`, `stock_on_hand`, `stock_reserved`, `low_stock_threshold`, `warehouse_location`) VALUES (3, 0, 0, 10, 'New Delhi Hub');
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (3, 'Vegetarian', 'dietary', 1);
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (3, 'Egg-free', 'dietary', 2);
INSERT IGNORE INTO `product_ingredients` (`product_id`, `ingredients_text`, `allergen_declaration`, `verification_status`) VALUES (3, NULL, 'Contains wheat (gluten) and milk (confirm on final label)', 'pending_final_label');
INSERT IGNORE INTO `product_nutritional_facts` (`product_id`, `verification_status`) VALUES (3, 'pending_final_label');
INSERT IGNORE INTO `product_labels` (`product_id`, `net_quantity`, `country_of_origin`, `consumer_care_details`, `vegetarian_symbol`, `verification_status`) VALUES (3, '150 g pouch', 'India', 'M/s Primova Foods, 7/15 Roop Nagar, Delhi 110007, India | primovafoods@gmail.com | +91 70422 37770', 1, 'pending_final_label');
INSERT INTO `products` (`id`, `brand_id`, `category_id`, `sku_prefix`, `name`, `plain_name`, `slug`, `tagline`, `description_paragraphs`, `how_to_make_title`, `how_to_make_steps`, `how_to_make_note`, `adult_serving_note`, `key_facts_summary`, `pairings`, `allergen_summary`, `confirm_flags`, `name_status`, `publish_status`, `is_featured`, `is_bestseller`, `is_new_arrival`, `is_product_of_week`, `seasonal_edition`, `health_claims_restricted`, `reconciliation_notes`, `display_order`) VALUES (4, 1, 1, 'FLF-PNC-NB', 'Nana Bread', 'Banana Bread Pancake Mix', 'nana-bread', 'Banana bread, in pancake form.', '["Nana Bread takes everything people love about banana bread and turns it into a quick pancake. Banana, brown sugar and a warm touch of cinnamon give it a cosy, bakery-style flavour and a naturally golden-brown colour.","Serve it with butter and maple syrup, a dollop of yoghurt, or toasted nuts and honey. It''s made for slow Sunday breakfasts and rainy afternoons."]', 'How to make (shaker method)', '["Empty one 150 g pouch into your Floof shaker.","Add cold toned milk up to the fill line, about 190 ml (confirm). With full-cream milk, add about 10 ml more (confirm).","Close the lid and shake until the batter is smooth.","Heat a lightly greased non-stick pan on medium heat.","Pour the batter straight from the shaker. Flip when bubbles form on top, and cook until both sides are golden.","Use the batter straight away, or refrigerate it and use it within 24 hours. Wash the shaker right after use."]', '**No shaker?** Whisk the pouch with the same amount of milk in a bowl until smooth, then cook the same way.', NULL, '150 g pouch · made with milk · contains wheat (gluten) and milk (confirm on final label)', 'Milk (about 190 ml toned milk, confirm)', 'Contains wheat (gluten) and milk (confirm on final label)', '["190 ml cold toned milk / +10 ml full-cream milk (confirm)","Allergens confirm on final label","Price & MRP pending final label","Product photography pending"]', 'approved', 'published', 0, 0, 1, 0, NULL, 0, NULL, 4) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `plain_name`=VALUES(`plain_name`);
INSERT INTO `product_variants` (`id`, `product_id`, `sku`, `title`, `pack_size_label`, `net_quantity_value`, `net_quantity_unit`, `weight_grams`, `price_paise`, `mrp_paise`, `unit_sale_price_display`, `is_edition_variant`, `edition_badge`, `edition_description`, `is_default`, `is_active`, `confirm_required`) VALUES (4, 4, 'FLF-PNC-NB-150G', '150 g Pouch', '150 g pouch', 150, 'g', 150, NULL, NULL, NULL, 0, NULL, NULL, 1, 1, 0) ON DUPLICATE KEY UPDATE `title`=VALUES(`title`);
INSERT IGNORE INTO `inventory` (`variant_id`, `stock_on_hand`, `stock_reserved`, `low_stock_threshold`, `warehouse_location`) VALUES (4, 0, 0, 10, 'New Delhi Hub');
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (4, 'Vegetarian', 'dietary', 1);
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (4, 'Egg-free', 'dietary', 2);
INSERT IGNORE INTO `product_ingredients` (`product_id`, `ingredients_text`, `allergen_declaration`, `verification_status`) VALUES (4, NULL, 'Contains wheat (gluten) and milk (confirm on final label)', 'pending_final_label');
INSERT IGNORE INTO `product_nutritional_facts` (`product_id`, `verification_status`) VALUES (4, 'pending_final_label');
INSERT IGNORE INTO `product_labels` (`product_id`, `net_quantity`, `country_of_origin`, `consumer_care_details`, `vegetarian_symbol`, `verification_status`) VALUES (4, '150 g pouch', 'India', 'M/s Primova Foods, 7/15 Roop Nagar, Delhi 110007, India | primovafoods@gmail.com | +91 70422 37770', 1, 'pending_final_label');
INSERT INTO `products` (`id`, `brand_id`, `category_id`, `sku_prefix`, `name`, `plain_name`, `slug`, `tagline`, `description_paragraphs`, `how_to_make_title`, `how_to_make_steps`, `how_to_make_note`, `adult_serving_note`, `key_facts_summary`, `pairings`, `allergen_summary`, `confirm_flags`, `name_status`, `publish_status`, `is_featured`, `is_bestseller`, `is_new_arrival`, `is_product_of_week`, `seasonal_edition`, `health_claims_restricted`, `reconciliation_notes`, `display_order`) VALUES (5, 1, 1, 'FLF-PNC-SK', 'Starter Shaker Kit', 'Floof Pancake Shaker + Pancake Mix', 'starter-shaker-kit', 'Everything you need for your first stack.', '["The Starter Shaker Kit is the easiest way to begin with Floof. It includes our reusable pancake shaker and two 150 g pouches of pancake mix (flavours to confirm). Pour in a pouch, add milk to the line printed on the bottle, shake, and pour straight onto the pan.","The shaker holds about 500 ml (confirm), has a wide mouth for easy filling and cleaning, and a whisk ball inside that breaks up lumps as you shake. Once you have it, you can refill it with any Floof pancake mix, so every breakfast after this one is just as simple."]', 'How to make (shaker method)', '["Empty one 150 g pouch into your Floof shaker.","Add cold toned milk up to the fill line, about 190 ml (confirm). With full-cream milk, add about 10 ml more (confirm).","Close the lid and shake until the batter is smooth.","Heat a lightly greased non-stick pan on medium heat.","Pour the batter straight from the shaker. Flip when bubbles form on top, and cook until both sides are golden.","Use the batter straight away, or refrigerate it and use it within 24 hours. Wash the shaker right after use."]', NULL, NULL, 'reusable shaker with printed milk fill line and whisk ball · two 150 g pancake mix pouches · hand-wash the shaker after each use (confirm care instructions with the shaker supplier)', 'Milk to fill line', 'Contains wheat (gluten) and milk (confirm on final label)', '["Two 150 g pancake pouch flavours to confirm","Shaker 500 ml capacity (confirm)","Hand-wash care instructions (confirm with shaker supplier)","Price & MRP pending final label","Product photography pending"]', 'approved', 'published', 1, 1, 0, 0, NULL, 0, NULL, 5) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `plain_name`=VALUES(`plain_name`);
INSERT INTO `product_variants` (`id`, `product_id`, `sku`, `title`, `pack_size_label`, `net_quantity_value`, `net_quantity_unit`, `weight_grams`, `price_paise`, `mrp_paise`, `unit_sale_price_display`, `is_edition_variant`, `edition_badge`, `edition_description`, `is_default`, `is_active`, `confirm_required`) VALUES (5, 5, 'FLF-PNC-SK-KIT', 'Starter Shaker + 2 × 150 g Pouches (flavours to confirm)', 'Shaker (~500 ml confirm) + two 150 g pouches (flavours to confirm)', 300, 'g', 550, NULL, NULL, NULL, 0, NULL, NULL, 1, 1, 1) ON DUPLICATE KEY UPDATE `title`=VALUES(`title`);
INSERT IGNORE INTO `inventory` (`variant_id`, `stock_on_hand`, `stock_reserved`, `low_stock_threshold`, `warehouse_location`) VALUES (5, 0, 0, 10, 'New Delhi Hub');
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (5, 'Vegetarian', 'dietary', 1);
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (5, 'Egg-free', 'dietary', 2);
INSERT IGNORE INTO `product_ingredients` (`product_id`, `ingredients_text`, `allergen_declaration`, `verification_status`) VALUES (5, NULL, 'Contains wheat (gluten) and milk (confirm on final label)', 'pending_final_label');
INSERT IGNORE INTO `product_nutritional_facts` (`product_id`, `verification_status`) VALUES (5, 'pending_final_label');
INSERT IGNORE INTO `product_labels` (`product_id`, `net_quantity`, `country_of_origin`, `consumer_care_details`, `vegetarian_symbol`, `verification_status`) VALUES (5, 'Shaker (~500 ml confirm) + two 150 g pouches (flavours to confirm)', 'India', 'M/s Primova Foods, 7/15 Roop Nagar, Delhi 110007, India | primovafoods@gmail.com | +91 70422 37770', 1, 'pending_final_label');
INSERT INTO `products` (`id`, `brand_id`, `category_id`, `sku_prefix`, `name`, `plain_name`, `slug`, `tagline`, `description_paragraphs`, `how_to_make_title`, `how_to_make_steps`, `how_to_make_note`, `adult_serving_note`, `key_facts_summary`, `pairings`, `allergen_summary`, `confirm_flags`, `name_status`, `publish_status`, `is_featured`, `is_bestseller`, `is_new_arrival`, `is_product_of_week`, `seasonal_edition`, `health_claims_restricted`, `reconciliation_notes`, `display_order`) VALUES (6, 1, 1, 'FLF-PNC-ML', 'Mug Life', 'Chocolate Lava Mug Cake Mix', 'mug-life', 'Warm chocolate cake, ready in about a minute.', '["Mug Life is a single-serve chocolate cake you make in a mug, in the microwave. Each sachet makes one cake, with alkalised cocoa for a deep chocolate flavour and chocolate chunks that melt into a gooey centre.","It''s the answer to late-night cravings, movie nights and \\"I want dessert now\\" moments. Eat it straight from the mug, or top it with a scoop of ice cream while it''s still warm."]', 'How to make', '["Empty one 40 g sachet into a microwave-safe mug that holds at least 350 ml.","Add about 45 ml milk (confirm) and stir for about 20 seconds until smooth.","Microwave on high for 60–70 seconds at 800 W (confirm; times vary by microwave).","Let it rest for 1 minute before eating. The mug will be hot."]', NULL, NULL, 'carton of 4 × 40 g sachets (confirm) · made with milk · contains wheat (gluten) and milk (confirm on final label)', 'About 45 ml milk (confirm)', 'Contains wheat (gluten) and milk (confirm on final label)', '["Carton of 4 x 40 g sachets (confirm)","45 ml milk (confirm)","60-70 seconds at 800 W (confirm)","Diwali Mug Edition sachet count & whether variant or standalone SKU (confirm)","Price & MRP pending final label","Product photography pending"]', 'approved', 'published', 1, 0, 1, 0, 'Diwali Edition', 0, 'Includes Heading4 sub-section ''Mug Life: Diwali Mug Edition'' as an edition variant (confirm in Admin Import Review if client prefers a standalone SKU).', 6) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `plain_name`=VALUES(`plain_name`);
INSERT INTO `product_variants` (`id`, `product_id`, `sku`, `title`, `pack_size_label`, `net_quantity_value`, `net_quantity_unit`, `weight_grams`, `price_paise`, `mrp_paise`, `unit_sale_price_display`, `is_edition_variant`, `edition_badge`, `edition_description`, `is_default`, `is_active`, `confirm_required`) VALUES (6, 6, 'FLF-PNC-ML-4X40', 'Standard Carton — 4 × 40 g sachets (confirm)', 'carton of 4 × 40 g sachets (confirm)', 160, 'g', 160, NULL, NULL, NULL, 0, NULL, NULL, 1, 1, 1) ON DUPLICATE KEY UPDATE `title`=VALUES(`title`);
INSERT IGNORE INTO `inventory` (`variant_id`, `stock_on_hand`, `stock_reserved`, `low_stock_threshold`, `warehouse_location`) VALUES (6, 0, 0, 10, 'New Delhi Hub');
INSERT INTO `product_variants` (`id`, `product_id`, `sku`, `title`, `pack_size_label`, `net_quantity_value`, `net_quantity_unit`, `weight_grams`, `price_paise`, `mrp_paise`, `unit_sale_price_display`, `is_edition_variant`, `edition_badge`, `edition_description`, `is_default`, `is_active`, `confirm_required`) VALUES (7, 6, 'FLF-PNC-ML-DIWALI', 'Mug Life: Diwali Mug Edition (Gift Box + Ceramic Floof Mug)', 'Ceramic Floof mug + four Mug Life sachets (confirm)', 160, 'g', 480, NULL, NULL, NULL, 1, 'Diwali Edition', '**A festive gift that makes its own dessert.** Our Diwali Mug Edition pairs Mug Life with a ceramic Floof mug that has a milk fill line marked inside, so getting the amount right is easy. It comes in a gift box with four Mug Life sachets (confirm), ready to give to friends, family or colleagues. Available for the festive season while stocks last.', 0, 1, 1) ON DUPLICATE KEY UPDATE `title`=VALUES(`title`);
INSERT IGNORE INTO `inventory` (`variant_id`, `stock_on_hand`, `stock_reserved`, `low_stock_threshold`, `warehouse_location`) VALUES (7, 0, 0, 10, 'New Delhi Hub');
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (6, 'Vegetarian', 'dietary', 1);
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (6, 'Egg-free', 'dietary', 2);
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (6, 'Diwali Edition', 'seasonal', 3);
INSERT IGNORE INTO `product_ingredients` (`product_id`, `ingredients_text`, `allergen_declaration`, `verification_status`) VALUES (6, NULL, 'Contains wheat (gluten) and milk (confirm on final label)', 'pending_final_label');
INSERT IGNORE INTO `product_nutritional_facts` (`product_id`, `verification_status`) VALUES (6, 'pending_final_label');
INSERT IGNORE INTO `product_labels` (`product_id`, `net_quantity`, `country_of_origin`, `consumer_care_details`, `vegetarian_symbol`, `verification_status`) VALUES (6, 'carton of 4 × 40 g sachets (confirm)', 'India', 'M/s Primova Foods, 7/15 Roop Nagar, Delhi 110007, India | primovafoods@gmail.com | +91 70422 37770', 1, 'pending_final_label');
INSERT INTO `products` (`id`, `brand_id`, `category_id`, `sku_prefix`, `name`, `plain_name`, `slug`, `tagline`, `description_paragraphs`, `how_to_make_title`, `how_to_make_steps`, `how_to_make_note`, `adult_serving_note`, `key_facts_summary`, `pairings`, `allergen_summary`, `confirm_flags`, `name_status`, `publish_status`, `is_featured`, `is_bestseller`, `is_new_arrival`, `is_product_of_week`, `seasonal_edition`, `health_claims_restricted`, `reconciliation_notes`, `display_order`) VALUES (7, 1, 2, 'FLF-MLK-CL', 'Cocoa Loco', 'Chocolate Milkshake Mix', 'cocoa-loco', 'Proper chocolate, no compromise.', '["Cocoa Loco makes a rich, chocolatey shake with a deep cocoa flavour, the kind you''d order at a café. It mixes into chilled milk in moments.","When the weather turns cold, stir it into warm milk for a cosy cup of hot chocolate. Top it with whipped cream, marshmallows or a sprinkle of cocoa."]', 'How to make', '["Pour 200 ml chilled milk into a glass or shaker (confirm).","Add [serving size, in spoons or grams] of the mix (to be set after trials).","Shake or stir well until fully mixed. Add ice if you like it extra cold."]', NULL, NULL, '150 g pouch · serve cold or warm · contains milk (confirm on final label)', 'Chilled or warm milk (200 ml confirm)', 'Contains milk (confirm on final label)', '["200 ml chilled milk (confirm)","Serving size in spoons or grams (to be set after trials)","Allergens confirm on final label","Price & MRP pending final label","Product photography pending"]', 'approved', 'published', 1, 1, 0, 0, NULL, 1, NULL, 7) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `plain_name`=VALUES(`plain_name`);
INSERT INTO `product_variants` (`id`, `product_id`, `sku`, `title`, `pack_size_label`, `net_quantity_value`, `net_quantity_unit`, `weight_grams`, `price_paise`, `mrp_paise`, `unit_sale_price_display`, `is_edition_variant`, `edition_badge`, `edition_description`, `is_default`, `is_active`, `confirm_required`) VALUES (8, 7, 'FLF-MLK-CL-150G', '150 g Pouch', '150 g pouch', 150, 'g', 150, NULL, NULL, NULL, 0, NULL, NULL, 1, 1, 0) ON DUPLICATE KEY UPDATE `title`=VALUES(`title`);
INSERT IGNORE INTO `inventory` (`variant_id`, `stock_on_hand`, `stock_reserved`, `low_stock_threshold`, `warehouse_location`) VALUES (8, 0, 0, 10, 'New Delhi Hub');
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (7, 'Vegetarian', 'dietary', 1);
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (7, 'Egg-free', 'dietary', 2);
INSERT IGNORE INTO `product_ingredients` (`product_id`, `ingredients_text`, `allergen_declaration`, `verification_status`) VALUES (7, NULL, 'Contains milk (confirm on final label)', 'pending_final_label');
INSERT IGNORE INTO `product_nutritional_facts` (`product_id`, `verification_status`) VALUES (7, 'pending_final_label');
INSERT IGNORE INTO `product_labels` (`product_id`, `net_quantity`, `country_of_origin`, `consumer_care_details`, `vegetarian_symbol`, `verification_status`) VALUES (7, '150 g pouch', 'India', 'M/s Primova Foods, 7/15 Roop Nagar, Delhi 110007, India | primovafoods@gmail.com | +91 70422 37770', 1, 'pending_final_label');
INSERT INTO `products` (`id`, `brand_id`, `category_id`, `sku_prefix`, `name`, `plain_name`, `slug`, `tagline`, `description_paragraphs`, `how_to_make_title`, `how_to_make_steps`, `how_to_make_note`, `adult_serving_note`, `key_facts_summary`, `pairings`, `allergen_summary`, `confirm_flags`, `name_status`, `publish_status`, `is_featured`, `is_bestseller`, `is_new_arrival`, `is_product_of_week`, `seasonal_edition`, `health_claims_restricted`, `reconciliation_notes`, `display_order`) VALUES (8, 1, 2, 'FLF-MLK-GH', 'Golden Hour', 'Butterscotch Milkshake Mix', 'golden-hour-milkshake', 'Butterscotch, the drinkable way.', '["Our Golden Hour shake has the same warm, buttery caramel flavour as our Golden Hour pancakes, now in a glass. It''s smooth, sweet and nostalgic, like the butterscotch you grew up with.","Pair it with a stack of Golden Hour pancakes for a full butterscotch breakfast, or add a scoop of vanilla ice cream for a thicker shake."]', 'How to make', '["Pour 200 ml chilled milk into a glass or shaker (confirm).","Add [serving size, in spoons or grams] of the mix (to be set after trials).","Shake or stir well until fully mixed. Add ice if you like it extra cold."]', NULL, NULL, '150 g pouch · serve chilled · contains milk (confirm on final label)', 'Chilled milk (200 ml confirm)', 'Contains milk (confirm on final label)', '["200 ml chilled milk (confirm)","Serving size in spoons or grams (to be set after trials)","Price & MRP pending final label","Product photography pending"]', 'approved', 'published', 0, 0, 0, 0, NULL, 1, NULL, 8) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `plain_name`=VALUES(`plain_name`);
INSERT INTO `product_variants` (`id`, `product_id`, `sku`, `title`, `pack_size_label`, `net_quantity_value`, `net_quantity_unit`, `weight_grams`, `price_paise`, `mrp_paise`, `unit_sale_price_display`, `is_edition_variant`, `edition_badge`, `edition_description`, `is_default`, `is_active`, `confirm_required`) VALUES (9, 8, 'FLF-MLK-GH-150G', '150 g Pouch', '150 g pouch', 150, 'g', 150, NULL, NULL, NULL, 0, NULL, NULL, 1, 1, 0) ON DUPLICATE KEY UPDATE `title`=VALUES(`title`);
INSERT IGNORE INTO `inventory` (`variant_id`, `stock_on_hand`, `stock_reserved`, `low_stock_threshold`, `warehouse_location`) VALUES (9, 0, 0, 10, 'New Delhi Hub');
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (8, 'Vegetarian', 'dietary', 1);
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (8, 'Egg-free', 'dietary', 2);
INSERT IGNORE INTO `product_ingredients` (`product_id`, `ingredients_text`, `allergen_declaration`, `verification_status`) VALUES (8, NULL, 'Contains milk (confirm on final label)', 'pending_final_label');
INSERT IGNORE INTO `product_nutritional_facts` (`product_id`, `verification_status`) VALUES (8, 'pending_final_label');
INSERT IGNORE INTO `product_labels` (`product_id`, `net_quantity`, `country_of_origin`, `consumer_care_details`, `vegetarian_symbol`, `verification_status`) VALUES (8, '150 g pouch', 'India', 'M/s Primova Foods, 7/15 Roop Nagar, Delhi 110007, India | primovafoods@gmail.com | +91 70422 37770', 1, 'pending_final_label');
INSERT INTO `products` (`id`, `brand_id`, `category_id`, `sku_prefix`, `name`, `plain_name`, `slug`, `tagline`, `description_paragraphs`, `how_to_make_title`, `how_to_make_steps`, `how_to_make_note`, `adult_serving_note`, `key_facts_summary`, `pairings`, `allergen_summary`, `confirm_flags`, `name_status`, `publish_status`, `is_featured`, `is_bestseller`, `is_new_arrival`, `is_product_of_week`, `seasonal_edition`, `health_claims_restricted`, `reconciliation_notes`, `display_order`) VALUES (9, 1, 2, 'FLF-MLK-BM', 'Berry Much', 'Strawberry Milkshake Mix', 'berry-much', 'Pretty in pink, sweet in every sip.', '["Berry Much makes a bright pink strawberry shake with a sweet, fruity flavour. It''s a favourite with kids and a treat for anyone who loves a classic strawberry milkshake.","Serve it chilled with ice, or blend it with fresh strawberries and ice cream for an extra-thick shake."]', 'How to make', '["Pour 200 ml chilled milk into a glass or shaker (confirm).","Add [serving size, in spoons or grams] of the mix (to be set after trials).","Shake or stir well until fully mixed. Add ice if you like it extra cold."]', NULL, NULL, '150 g pouch · serve chilled · contains milk (confirm on final label)', 'Chilled milk (200 ml confirm)', 'Contains milk (confirm on final label)', '["200 ml chilled milk (confirm)","Serving size in spoons or grams (to be set after trials)","Price & MRP pending final label","Product photography pending"]', 'approved', 'published', 1, 0, 1, 0, NULL, 1, NULL, 9) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `plain_name`=VALUES(`plain_name`);
INSERT INTO `product_variants` (`id`, `product_id`, `sku`, `title`, `pack_size_label`, `net_quantity_value`, `net_quantity_unit`, `weight_grams`, `price_paise`, `mrp_paise`, `unit_sale_price_display`, `is_edition_variant`, `edition_badge`, `edition_description`, `is_default`, `is_active`, `confirm_required`) VALUES (10, 9, 'FLF-MLK-BM-150G', '150 g Pouch', '150 g pouch', 150, 'g', 150, NULL, NULL, NULL, 0, NULL, NULL, 1, 1, 0) ON DUPLICATE KEY UPDATE `title`=VALUES(`title`);
INSERT IGNORE INTO `inventory` (`variant_id`, `stock_on_hand`, `stock_reserved`, `low_stock_threshold`, `warehouse_location`) VALUES (10, 0, 0, 10, 'New Delhi Hub');
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (9, 'Vegetarian', 'dietary', 1);
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (9, 'Egg-free', 'dietary', 2);
INSERT IGNORE INTO `product_ingredients` (`product_id`, `ingredients_text`, `allergen_declaration`, `verification_status`) VALUES (9, NULL, 'Contains milk (confirm on final label)', 'pending_final_label');
INSERT IGNORE INTO `product_nutritional_facts` (`product_id`, `verification_status`) VALUES (9, 'pending_final_label');
INSERT IGNORE INTO `product_labels` (`product_id`, `net_quantity`, `country_of_origin`, `consumer_care_details`, `vegetarian_symbol`, `verification_status`) VALUES (9, '150 g pouch', 'India', 'M/s Primova Foods, 7/15 Roop Nagar, Delhi 110007, India | primovafoods@gmail.com | +91 70422 37770', 1, 'pending_final_label');
INSERT INTO `products` (`id`, `brand_id`, `category_id`, `sku_prefix`, `name`, `plain_name`, `slug`, `tagline`, `description_paragraphs`, `how_to_make_title`, `how_to_make_steps`, `how_to_make_note`, `adult_serving_note`, `key_facts_summary`, `pairings`, `allergen_summary`, `confirm_flags`, `name_status`, `publish_status`, `is_featured`, `is_bestseller`, `is_new_arrival`, `is_product_of_week`, `seasonal_edition`, `health_claims_restricted`, `reconciliation_notes`, `display_order`) VALUES (10, 1, 2, 'FLF-MLK-BH', 'Brew-ha-ha', 'Cold Coffee Mix', 'brew-ha-ha', 'Café cold coffee, minus the café bill.', '["Brew-ha-ha makes a creamy, sweet cold coffee with a proper coffee kick. Mix it with chilled milk and ice for the cold coffee you''d usually queue for.","It''s made for long study sessions, slow afternoons and anyone who needs their coffee cold. Add a scoop of ice cream for a coffee float."]', 'How to make', '["Pour 200 ml chilled milk into a glass or shaker (confirm).","Add [serving size, in spoons or grams] of the mix (to be set after trials).","Shake or stir well until fully mixed. Add ice if you like it extra cold."]', NULL, NULL, '150 g pouch · serve chilled · contains coffee and milk (confirm on final label)', 'Chilled milk (200 ml confirm)', 'Contains coffee and milk (confirm on final label)', '["200 ml chilled milk (confirm)","Serving size in spoons or grams (to be set after trials)","Price & MRP pending final label","Product photography pending"]', 'approved', 'published', 1, 1, 0, 0, NULL, 1, NULL, 10) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `plain_name`=VALUES(`plain_name`);
INSERT INTO `product_variants` (`id`, `product_id`, `sku`, `title`, `pack_size_label`, `net_quantity_value`, `net_quantity_unit`, `weight_grams`, `price_paise`, `mrp_paise`, `unit_sale_price_display`, `is_edition_variant`, `edition_badge`, `edition_description`, `is_default`, `is_active`, `confirm_required`) VALUES (11, 10, 'FLF-MLK-BH-150G', '150 g Pouch', '150 g pouch', 150, 'g', 150, NULL, NULL, NULL, 0, NULL, NULL, 1, 1, 0) ON DUPLICATE KEY UPDATE `title`=VALUES(`title`);
INSERT IGNORE INTO `inventory` (`variant_id`, `stock_on_hand`, `stock_reserved`, `low_stock_threshold`, `warehouse_location`) VALUES (11, 0, 0, 10, 'New Delhi Hub');
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (10, 'Vegetarian', 'dietary', 1);
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (10, 'Egg-free', 'dietary', 2);
INSERT IGNORE INTO `product_ingredients` (`product_id`, `ingredients_text`, `allergen_declaration`, `verification_status`) VALUES (10, NULL, 'Contains coffee and milk (confirm on final label)', 'pending_final_label');
INSERT IGNORE INTO `product_nutritional_facts` (`product_id`, `verification_status`) VALUES (10, 'pending_final_label');
INSERT IGNORE INTO `product_labels` (`product_id`, `net_quantity`, `country_of_origin`, `consumer_care_details`, `vegetarian_symbol`, `verification_status`) VALUES (10, '150 g pouch', 'India', 'M/s Primova Foods, 7/15 Roop Nagar, Delhi 110007, India | primovafoods@gmail.com | +91 70422 37770', 1, 'pending_final_label');
INSERT INTO `products` (`id`, `brand_id`, `category_id`, `sku_prefix`, `name`, `plain_name`, `slug`, `tagline`, `description_paragraphs`, `how_to_make_title`, `how_to_make_steps`, `how_to_make_note`, `adult_serving_note`, `key_facts_summary`, `pairings`, `allergen_summary`, `confirm_flags`, `name_status`, `publish_status`, `is_featured`, `is_bestseller`, `is_new_arrival`, `is_product_of_week`, `seasonal_edition`, `health_claims_restricted`, `reconciliation_notes`, `display_order`) VALUES (11, 1, 2, 'FLF-MLK-GL', 'Gulabo', 'Rose Milk Mix', 'gulabo', 'The rose milk you remember.', '["Gulabo brings back the classic Indian rose milk: delicate, floral, gently sweet and a soft shade of pink. It tastes just like the rose milk sold at sweet shops and summer stalls.","Serve it ice-cold on a hot day, or add a few soaked sabja (basil) seeds and a scoop of ice cream to make a quick falooda-style drink."]', 'How to make', '["Pour 200 ml chilled milk into a glass or shaker (confirm).","Add [serving size, in spoons or grams] of the mix (to be set after trials).","Shake or stir well until fully mixed. Add ice if you like it extra cold."]', NULL, NULL, '150 g pouch · serve chilled · contains milk (confirm on final label)', 'Chilled milk (200 ml confirm)', 'Contains milk (confirm on final label)', '["200 ml chilled milk (confirm)","Serving size in spoons or grams (to be set after trials)","Price & MRP pending final label","Product photography pending"]', 'approved', 'published', 0, 0, 0, 0, NULL, 1, NULL, 11) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `plain_name`=VALUES(`plain_name`);
INSERT INTO `product_variants` (`id`, `product_id`, `sku`, `title`, `pack_size_label`, `net_quantity_value`, `net_quantity_unit`, `weight_grams`, `price_paise`, `mrp_paise`, `unit_sale_price_display`, `is_edition_variant`, `edition_badge`, `edition_description`, `is_default`, `is_active`, `confirm_required`) VALUES (12, 11, 'FLF-MLK-GL-150G', '150 g Pouch', '150 g pouch', 150, 'g', 150, NULL, NULL, NULL, 0, NULL, NULL, 1, 1, 0) ON DUPLICATE KEY UPDATE `title`=VALUES(`title`);
INSERT IGNORE INTO `inventory` (`variant_id`, `stock_on_hand`, `stock_reserved`, `low_stock_threshold`, `warehouse_location`) VALUES (12, 0, 0, 10, 'New Delhi Hub');
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (11, 'Vegetarian', 'dietary', 1);
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (11, 'Egg-free', 'dietary', 2);
INSERT IGNORE INTO `product_ingredients` (`product_id`, `ingredients_text`, `allergen_declaration`, `verification_status`) VALUES (11, NULL, 'Contains milk (confirm on final label)', 'pending_final_label');
INSERT IGNORE INTO `product_nutritional_facts` (`product_id`, `verification_status`) VALUES (11, 'pending_final_label');
INSERT IGNORE INTO `product_labels` (`product_id`, `net_quantity`, `country_of_origin`, `consumer_care_details`, `vegetarian_symbol`, `verification_status`) VALUES (11, '150 g pouch', 'India', 'M/s Primova Foods, 7/15 Roop Nagar, Delhi 110007, India | primovafoods@gmail.com | +91 70422 37770', 1, 'pending_final_label');
INSERT INTO `products` (`id`, `brand_id`, `category_id`, `sku_prefix`, `name`, `plain_name`, `slug`, `tagline`, `description_paragraphs`, `how_to_make_title`, `how_to_make_steps`, `how_to_make_note`, `adult_serving_note`, `key_facts_summary`, `pairings`, `allergen_summary`, `confirm_flags`, `name_status`, `publish_status`, `is_featured`, `is_bestseller`, `is_new_arrival`, `is_product_of_week`, `seasonal_edition`, `health_claims_restricted`, `reconciliation_notes`, `display_order`) VALUES (12, 1, 2, 'FLF-MLK-AJ', 'Aam Jam', 'Mango Milkshake Mix', 'aam-jam', 'Mango season, in a glass.', '["Aam Jam is our summer special: a thick, sweet mango shake inspired by ripe Indian mangoes. It''s everything people wait all year for, available whenever the craving hits during the summer months.","Serve it chilled with ice, or blend it with a little mango pulp and ice cream for a richer shake. Available in summer while stocks last."]', 'How to make', '["Pour 200 ml chilled milk into a glass or shaker (confirm).","Add [serving size, in spoons or grams] of the mix (to be set after trials).","Shake or stir well until fully mixed. Add ice if you like it extra cold."]', NULL, NULL, '150 g pouch · serve chilled · seasonal · contains milk (confirm on final label)', 'Chilled milk (200 ml confirm)', 'Contains milk (confirm on final label)', '["200 ml chilled milk (confirm)","Serving size in spoons or grams (to be set after trials)","Price & MRP pending final label","Product photography pending"]', 'approved', 'published', 0, 0, 1, 0, 'Summer Edition', 1, NULL, 12) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `plain_name`=VALUES(`plain_name`);
INSERT INTO `product_variants` (`id`, `product_id`, `sku`, `title`, `pack_size_label`, `net_quantity_value`, `net_quantity_unit`, `weight_grams`, `price_paise`, `mrp_paise`, `unit_sale_price_display`, `is_edition_variant`, `edition_badge`, `edition_description`, `is_default`, `is_active`, `confirm_required`) VALUES (13, 12, 'FLF-MLK-AJ-150G', '150 g Pouch', '150 g pouch', 150, 'g', 150, NULL, NULL, NULL, 0, NULL, NULL, 1, 1, 0) ON DUPLICATE KEY UPDATE `title`=VALUES(`title`);
INSERT IGNORE INTO `inventory` (`variant_id`, `stock_on_hand`, `stock_reserved`, `low_stock_threshold`, `warehouse_location`) VALUES (13, 0, 0, 10, 'New Delhi Hub');
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (12, 'Vegetarian', 'dietary', 1);
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (12, 'Egg-free', 'dietary', 2);
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (12, 'Summer Edition', 'seasonal', 3);
INSERT IGNORE INTO `product_ingredients` (`product_id`, `ingredients_text`, `allergen_declaration`, `verification_status`) VALUES (12, NULL, 'Contains milk (confirm on final label)', 'pending_final_label');
INSERT IGNORE INTO `product_nutritional_facts` (`product_id`, `verification_status`) VALUES (12, 'pending_final_label');
INSERT IGNORE INTO `product_labels` (`product_id`, `net_quantity`, `country_of_origin`, `consumer_care_details`, `vegetarian_symbol`, `verification_status`) VALUES (12, '150 g pouch', 'India', 'M/s Primova Foods, 7/15 Roop Nagar, Delhi 110007, India | primovafoods@gmail.com | +91 70422 37770', 1, 'pending_final_label');
INSERT INTO `products` (`id`, `brand_id`, `category_id`, `sku_prefix`, `name`, `plain_name`, `slug`, `tagline`, `description_paragraphs`, `how_to_make_title`, `how_to_make_steps`, `how_to_make_note`, `adult_serving_note`, `key_facts_summary`, `pairings`, `allergen_summary`, `confirm_flags`, `name_status`, `publish_status`, `is_featured`, `is_bestseller`, `is_new_arrival`, `is_product_of_week`, `seasonal_edition`, `health_claims_restricted`, `reconciliation_notes`, `display_order`) VALUES (13, 1, 2, 'FLF-MLK-PD', 'Pine & Dandy', 'Piña Colada Milkshake Mix', 'pine-and-dandy', 'Tropical, creamy and alcohol-free.', '["Pine & Dandy turns the flavours of a piña colada, pineapple and coconut, into a creamy milkshake. It tastes like a beach holiday, with no alcohol in sight.","Serve it chilled over ice with a pineapple wedge on the rim. It''s a fun pick for summer parties and kids'' birthdays alike."]', 'How to make', '["Pour 200 ml chilled milk into a glass or shaker (confirm).","Add [serving size, in spoons or grams] of the mix (to be set after trials).","Shake or stir well until fully mixed. Add ice if you like it extra cold."]', NULL, NULL, '150 g pouch · serve chilled · alcohol-free · contains milk (confirm on final label)', 'Chilled milk (200 ml confirm)', 'Contains milk (confirm on final label)', '["200 ml chilled milk (confirm)","Serving size in spoons or grams (to be set after trials)","Price & MRP pending final label","Product photography pending"]', 'approved', 'published', 0, 0, 0, 0, NULL, 1, NULL, 13) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `plain_name`=VALUES(`plain_name`);
INSERT INTO `product_variants` (`id`, `product_id`, `sku`, `title`, `pack_size_label`, `net_quantity_value`, `net_quantity_unit`, `weight_grams`, `price_paise`, `mrp_paise`, `unit_sale_price_display`, `is_edition_variant`, `edition_badge`, `edition_description`, `is_default`, `is_active`, `confirm_required`) VALUES (14, 13, 'FLF-MLK-PD-150G', '150 g Pouch', '150 g pouch', 150, 'g', 150, NULL, NULL, NULL, 0, NULL, NULL, 1, 1, 0) ON DUPLICATE KEY UPDATE `title`=VALUES(`title`);
INSERT IGNORE INTO `inventory` (`variant_id`, `stock_on_hand`, `stock_reserved`, `low_stock_threshold`, `warehouse_location`) VALUES (14, 0, 0, 10, 'New Delhi Hub');
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (13, 'Vegetarian', 'dietary', 1);
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (13, 'Egg-free', 'dietary', 2);
INSERT IGNORE INTO `product_ingredients` (`product_id`, `ingredients_text`, `allergen_declaration`, `verification_status`) VALUES (13, NULL, 'Contains milk (confirm on final label)', 'pending_final_label');
INSERT IGNORE INTO `product_nutritional_facts` (`product_id`, `verification_status`) VALUES (13, 'pending_final_label');
INSERT IGNORE INTO `product_labels` (`product_id`, `net_quantity`, `country_of_origin`, `consumer_care_details`, `vegetarian_symbol`, `verification_status`) VALUES (13, '150 g pouch', 'India', 'M/s Primova Foods, 7/15 Roop Nagar, Delhi 110007, India | primovafoods@gmail.com | +91 70422 37770', 1, 'pending_final_label');
INSERT INTO `products` (`id`, `brand_id`, `category_id`, `sku_prefix`, `name`, `plain_name`, `slug`, `tagline`, `description_paragraphs`, `how_to_make_title`, `how_to_make_steps`, `how_to_make_note`, `adult_serving_note`, `key_facts_summary`, `pairings`, `allergen_summary`, `confirm_flags`, `name_status`, `publish_status`, `is_featured`, `is_bestseller`, `is_new_arrival`, `is_product_of_week`, `seasonal_edition`, `health_claims_restricted`, `reconciliation_notes`, `display_order`) VALUES (14, 1, 2, 'FLF-MLK-SS', 'Saffron Swag', 'Kesar Badam Milk Mix', 'saffron-swag', 'A festive classic, made in moments.', '["Saffron Swag is our take on kesar badam milk, the drink that shows up at every Indian celebration. Saffron and almond give it a rich, aromatic flavour and a warm golden colour.","Serve it warm on cold festive evenings, or chilled after a big meal. It''s a simple way to welcome guests during Diwali and the wedding season. Available in the festive season while stocks last."]', 'How to make', '["Pour 200 ml chilled milk into a glass or shaker (confirm).","Add [serving size, in spoons or grams] of the mix (to be set after trials).","Shake or stir well until fully mixed. Add ice if you like it extra cold."]', NULL, NULL, '150 g pouch · serve warm or chilled · seasonal · contains milk and almonds (tree nuts) (confirm on final label)', 'Warm or chilled milk (200 ml confirm)', 'Contains milk and almonds (tree nuts) (confirm on final label)', '["200 ml chilled milk (confirm)","Serving size in spoons or grams (to be set after trials)","Price & MRP pending final label","Product photography pending"]', 'approved', 'published', 1, 0, 1, 0, 'Festive Edition', 1, NULL, 14) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `plain_name`=VALUES(`plain_name`);
INSERT INTO `product_variants` (`id`, `product_id`, `sku`, `title`, `pack_size_label`, `net_quantity_value`, `net_quantity_unit`, `weight_grams`, `price_paise`, `mrp_paise`, `unit_sale_price_display`, `is_edition_variant`, `edition_badge`, `edition_description`, `is_default`, `is_active`, `confirm_required`) VALUES (15, 14, 'FLF-MLK-SS-150G', '150 g Pouch', '150 g pouch', 150, 'g', 150, NULL, NULL, NULL, 0, NULL, NULL, 1, 1, 0) ON DUPLICATE KEY UPDATE `title`=VALUES(`title`);
INSERT IGNORE INTO `inventory` (`variant_id`, `stock_on_hand`, `stock_reserved`, `low_stock_threshold`, `warehouse_location`) VALUES (15, 0, 0, 10, 'New Delhi Hub');
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (14, 'Vegetarian', 'dietary', 1);
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (14, 'Egg-free', 'dietary', 2);
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (14, 'Festive Edition', 'seasonal', 3);
INSERT IGNORE INTO `product_ingredients` (`product_id`, `ingredients_text`, `allergen_declaration`, `verification_status`) VALUES (14, NULL, 'Contains milk and almonds (tree nuts) (confirm on final label)', 'pending_final_label');
INSERT IGNORE INTO `product_nutritional_facts` (`product_id`, `verification_status`) VALUES (14, 'pending_final_label');
INSERT IGNORE INTO `product_labels` (`product_id`, `net_quantity`, `country_of_origin`, `consumer_care_details`, `vegetarian_symbol`, `verification_status`) VALUES (14, '150 g pouch', 'India', 'M/s Primova Foods, 7/15 Roop Nagar, Delhi 110007, India | primovafoods@gmail.com | +91 70422 37770', 1, 'pending_final_label');
INSERT INTO `products` (`id`, `brand_id`, `category_id`, `sku_prefix`, `name`, `plain_name`, `slug`, `tagline`, `description_paragraphs`, `how_to_make_title`, `how_to_make_steps`, `how_to_make_note`, `adult_serving_note`, `key_facts_summary`, `pairings`, `allergen_summary`, `confirm_flags`, `name_status`, `publish_status`, `is_featured`, `is_bestseller`, `is_new_arrival`, `is_product_of_week`, `seasonal_edition`, `health_claims_restricted`, `reconciliation_notes`, `display_order`) VALUES (15, 1, 3, 'FLF-MCK-MC', 'Mint Condition', 'Mojito Mocktail Mix', 'mint-condition', 'Fresh mint, zesty lime, ice-cold fizz.', '["Mint Condition captures the classic mojito: cooling mint and sharp lime with just enough sweetness. Top it with soda for a crisp, refreshing drink that tastes like it came from a bar.","Garnish with a lime wedge and a sprig of mint. It''s the one to make by the jug for house parties, barbecues and long summer evenings."]', 'How to make', '["Empty one sachet into a glass and add about 60 ml still water. Stir until it dissolves.","Fill the glass with ice.","Top up to about 200 ml with chilled soda or water, and stir gently."]', 'Add the water first: pouring the powder straight into soda makes it foam over.', '**For adults (adult flavours only):** dissolve the sachet in water first, then add a spirit of your choice. Please drink responsibly.', '8 × 14 g sachets (confirm) · 1 sachet = 1 drink of 200 ml · mix with soda or water', 'Chilled soda or still water', 'See final label', '["8 x 14 g sachets (confirm)","Price & MRP pending final label"]', 'approved', 'published', 1, 1, 0, 0, NULL, 0, NULL, 15) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `plain_name`=VALUES(`plain_name`);
INSERT INTO `product_variants` (`id`, `product_id`, `sku`, `title`, `pack_size_label`, `net_quantity_value`, `net_quantity_unit`, `weight_grams`, `price_paise`, `mrp_paise`, `unit_sale_price_display`, `is_edition_variant`, `edition_badge`, `edition_description`, `is_default`, `is_active`, `confirm_required`) VALUES (16, 15, 'FLF-MCK-MC-8X14', 'Carton of 8 × 14 g Sachets (confirm)', '8 × 14 g sachets (confirm)', 112, 'g', 112, NULL, NULL, NULL, 0, NULL, NULL, 1, 1, 1) ON DUPLICATE KEY UPDATE `title`=VALUES(`title`);
INSERT IGNORE INTO `inventory` (`variant_id`, `stock_on_hand`, `stock_reserved`, `low_stock_threshold`, `warehouse_location`) VALUES (16, 0, 0, 10, 'New Delhi Hub');
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (15, 'Vegetarian', 'dietary', 1);
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (15, 'Alcohol-free', 'claim', 2);
INSERT IGNORE INTO `product_ingredients` (`product_id`, `ingredients_text`, `allergen_declaration`, `verification_status`) VALUES (15, NULL, 'See final label', 'pending_final_label');
INSERT IGNORE INTO `product_nutritional_facts` (`product_id`, `verification_status`) VALUES (15, 'pending_final_label');
INSERT IGNORE INTO `product_labels` (`product_id`, `net_quantity`, `country_of_origin`, `consumer_care_details`, `vegetarian_symbol`, `verification_status`) VALUES (15, '8 × 14 g sachets (confirm)', 'India', 'M/s Primova Foods, 7/15 Roop Nagar, Delhi 110007, India | primovafoods@gmail.com | +91 70422 37770', 1, 'pending_final_label');
INSERT INTO `products` (`id`, `brand_id`, `category_id`, `sku_prefix`, `name`, `plain_name`, `slug`, `tagline`, `description_paragraphs`, `how_to_make_title`, `how_to_make_steps`, `how_to_make_note`, `adult_serving_note`, `key_facts_summary`, `pairings`, `allergen_summary`, `confirm_flags`, `name_status`, `publish_status`, `is_featured`, `is_bestseller`, `is_new_arrival`, `is_product_of_week`, `seasonal_edition`, `health_claims_restricted`, `reconciliation_notes`, `display_order`) VALUES (16, 1, 3, 'FLF-MCK-LL', 'Lime Light', 'Margarita Mocktail Mix', 'lime-light', 'Zesty, tangy and a little salty.', '["Lime Light is our take on the margarita: bright, sharp lime balanced with a hint of sweetness and a salty edge. It''s bold, tangy and seriously refreshing.","Serve it over ice in a glass with a salted rim and a lime wheel. It''s made for game nights, dinner parties and Friday evenings."]', 'How to make', '["Empty one sachet into a glass and add about 60 ml still water. Stir until it dissolves.","Fill the glass with ice.","Top up to about 200 ml with chilled soda or water, and stir gently."]', 'Add the water first: pouring the powder straight into soda makes it foam over.', '**For adults (adult flavours only):** dissolve the sachet in water first, then add a spirit of your choice. Please drink responsibly.', '8 × 14 g sachets (confirm) · 1 sachet = 1 drink of 200 ml · mix with soda or water', 'Chilled soda or still water', 'See final label', '["8 x 14 g sachets (confirm)","Price & MRP pending final label"]', 'approved', 'published', 0, 0, 0, 0, NULL, 0, NULL, 16) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `plain_name`=VALUES(`plain_name`);
INSERT INTO `product_variants` (`id`, `product_id`, `sku`, `title`, `pack_size_label`, `net_quantity_value`, `net_quantity_unit`, `weight_grams`, `price_paise`, `mrp_paise`, `unit_sale_price_display`, `is_edition_variant`, `edition_badge`, `edition_description`, `is_default`, `is_active`, `confirm_required`) VALUES (17, 16, 'FLF-MCK-LL-8X14', 'Carton of 8 × 14 g Sachets (confirm)', '8 × 14 g sachets (confirm)', 112, 'g', 112, NULL, NULL, NULL, 0, NULL, NULL, 1, 1, 1) ON DUPLICATE KEY UPDATE `title`=VALUES(`title`);
INSERT IGNORE INTO `inventory` (`variant_id`, `stock_on_hand`, `stock_reserved`, `low_stock_threshold`, `warehouse_location`) VALUES (17, 0, 0, 10, 'New Delhi Hub');
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (16, 'Vegetarian', 'dietary', 1);
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (16, 'Alcohol-free', 'claim', 2);
INSERT IGNORE INTO `product_ingredients` (`product_id`, `ingredients_text`, `allergen_declaration`, `verification_status`) VALUES (16, NULL, 'See final label', 'pending_final_label');
INSERT IGNORE INTO `product_nutritional_facts` (`product_id`, `verification_status`) VALUES (16, 'pending_final_label');
INSERT IGNORE INTO `product_labels` (`product_id`, `net_quantity`, `country_of_origin`, `consumer_care_details`, `vegetarian_symbol`, `verification_status`) VALUES (16, '8 × 14 g sachets (confirm)', 'India', 'M/s Primova Foods, 7/15 Roop Nagar, Delhi 110007, India | primovafoods@gmail.com | +91 70422 37770', 1, 'pending_final_label');
INSERT INTO `products` (`id`, `brand_id`, `category_id`, `sku_prefix`, `name`, `plain_name`, `slug`, `tagline`, `description_paragraphs`, `how_to_make_title`, `how_to_make_steps`, `how_to_make_note`, `adult_serving_note`, `key_facts_summary`, `pairings`, `allergen_summary`, `confirm_flags`, `name_status`, `publish_status`, `is_featured`, `is_bestseller`, `is_new_arrival`, `is_product_of_week`, `seasonal_edition`, `health_claims_restricted`, `reconciliation_notes`, `display_order`) VALUES (17, 1, 3, 'FLF-MCK-CC', 'Cosmic Crush', 'Cranberry-Lime (Cosmo) Mocktail Mix', 'cosmic-crush', 'Tart cranberry, bright lime, pretty in pink.', '["Cosmic Crush is inspired by the cosmopolitan: tart cranberry and fresh lime with a gentle sweetness and a deep pink colour. It''s elegant, easy to drink and made for celebrating.","Serve it chilled in a stemmed glass with an orange twist, or top it with tonic for a drier finish. Perfect for birthdays, girls'' nights and New Year''s Eve."]', 'How to make', '["Empty one sachet into a glass and add about 60 ml still water. Stir until it dissolves.","Fill the glass with ice.","Top up to about 200 ml with chilled soda or water, and stir gently."]', 'Add the water first: pouring the powder straight into soda makes it foam over.', '**For adults (adult flavours only):** dissolve the sachet in water first, then add a spirit of your choice. Please drink responsibly.', '8 × 14 g sachets (confirm) · 1 sachet = 1 drink of 200 ml · mix with soda, tonic or water', 'Chilled soda, tonic or still water', 'See final label', '["8 x 14 g sachets (confirm)","Price & MRP pending final label"]', 'approved', 'published', 1, 1, 0, 0, NULL, 0, NULL, 17) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `plain_name`=VALUES(`plain_name`);
INSERT INTO `product_variants` (`id`, `product_id`, `sku`, `title`, `pack_size_label`, `net_quantity_value`, `net_quantity_unit`, `weight_grams`, `price_paise`, `mrp_paise`, `unit_sale_price_display`, `is_edition_variant`, `edition_badge`, `edition_description`, `is_default`, `is_active`, `confirm_required`) VALUES (18, 17, 'FLF-MCK-CC-8X14', 'Carton of 8 × 14 g Sachets (confirm)', '8 × 14 g sachets (confirm)', 112, 'g', 112, NULL, NULL, NULL, 0, NULL, NULL, 1, 1, 1) ON DUPLICATE KEY UPDATE `title`=VALUES(`title`);
INSERT IGNORE INTO `inventory` (`variant_id`, `stock_on_hand`, `stock_reserved`, `low_stock_threshold`, `warehouse_location`) VALUES (18, 0, 0, 10, 'New Delhi Hub');
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (17, 'Vegetarian', 'dietary', 1);
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (17, 'Alcohol-free', 'claim', 2);
INSERT IGNORE INTO `product_ingredients` (`product_id`, `ingredients_text`, `allergen_declaration`, `verification_status`) VALUES (17, NULL, 'See final label', 'pending_final_label');
INSERT IGNORE INTO `product_nutritional_facts` (`product_id`, `verification_status`) VALUES (17, 'pending_final_label');
INSERT IGNORE INTO `product_labels` (`product_id`, `net_quantity`, `country_of_origin`, `consumer_care_details`, `vegetarian_symbol`, `verification_status`) VALUES (17, '8 × 14 g sachets (confirm)', 'India', 'M/s Primova Foods, 7/15 Roop Nagar, Delhi 110007, India | primovafoods@gmail.com | +91 70422 37770', 1, 'pending_final_label');
INSERT INTO `products` (`id`, `brand_id`, `category_id`, `sku_prefix`, `name`, `plain_name`, `slug`, `tagline`, `description_paragraphs`, `how_to_make_title`, `how_to_make_steps`, `how_to_make_note`, `adult_serving_note`, `key_facts_summary`, `pairings`, `allergen_summary`, `confirm_flags`, `name_status`, `publish_status`, `is_featured`, `is_bestseller`, `is_new_arrival`, `is_product_of_week`, `seasonal_edition`, `health_claims_restricted`, `reconciliation_notes`, `display_order`) VALUES (18, 1, 3, 'FLF-MCK-RT', 'Rose-Tinted', 'Lychee Rose Mocktail Mix', 'rose-tinted', 'Floral, fruity and a little fancy.', '["Rose-Tinted pairs sweet, juicy lychee with a delicate rose note for a soft, floral drink that feels special. It''s light, aromatic and quietly elegant.","Top it with soda or tonic and garnish with a few rose petals or a lychee. It''s a lovely welcome drink at weddings, brunches and festive gatherings."]', 'How to make', '["Empty one sachet into a glass and add about 60 ml still water. Stir until it dissolves.","Fill the glass with ice.","Top up to about 200 ml with chilled soda or water, and stir gently."]', 'Add the water first: pouring the powder straight into soda makes it foam over.', '**For adults (adult flavours only):** dissolve the sachet in water first, then add a spirit of your choice. Please drink responsibly.', '8 × 14 g sachets (confirm) · 1 sachet = 1 drink of 200 ml · mix with soda, tonic or water', 'Chilled soda, tonic or still water', 'See final label', '["8 x 14 g sachets (confirm)","Price & MRP pending final label"]', 'approved', 'published', 1, 0, 1, 0, NULL, 0, NULL, 18) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `plain_name`=VALUES(`plain_name`);
INSERT INTO `product_variants` (`id`, `product_id`, `sku`, `title`, `pack_size_label`, `net_quantity_value`, `net_quantity_unit`, `weight_grams`, `price_paise`, `mrp_paise`, `unit_sale_price_display`, `is_edition_variant`, `edition_badge`, `edition_description`, `is_default`, `is_active`, `confirm_required`) VALUES (19, 18, 'FLF-MCK-RT-8X14', 'Carton of 8 × 14 g Sachets (confirm)', '8 × 14 g sachets (confirm)', 112, 'g', 112, NULL, NULL, NULL, 0, NULL, NULL, 1, 1, 1) ON DUPLICATE KEY UPDATE `title`=VALUES(`title`);
INSERT IGNORE INTO `inventory` (`variant_id`, `stock_on_hand`, `stock_reserved`, `low_stock_threshold`, `warehouse_location`) VALUES (19, 0, 0, 10, 'New Delhi Hub');
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (18, 'Vegetarian', 'dietary', 1);
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (18, 'Alcohol-free', 'claim', 2);
INSERT IGNORE INTO `product_ingredients` (`product_id`, `ingredients_text`, `allergen_declaration`, `verification_status`) VALUES (18, NULL, 'See final label', 'pending_final_label');
INSERT IGNORE INTO `product_nutritional_facts` (`product_id`, `verification_status`) VALUES (18, 'pending_final_label');
INSERT IGNORE INTO `product_labels` (`product_id`, `net_quantity`, `country_of_origin`, `consumer_care_details`, `vegetarian_symbol`, `verification_status`) VALUES (18, '8 × 14 g sachets (confirm)', 'India', 'M/s Primova Foods, 7/15 Roop Nagar, Delhi 110007, India | primovafoods@gmail.com | +91 70422 37770', 1, 'pending_final_label');
INSERT INTO `products` (`id`, `brand_id`, `category_id`, `sku_prefix`, `name`, `plain_name`, `slug`, `tagline`, `description_paragraphs`, `how_to_make_title`, `how_to_make_steps`, `how_to_make_note`, `adult_serving_note`, `key_facts_summary`, `pairings`, `allergen_summary`, `confirm_flags`, `name_status`, `publish_status`, `is_featured`, `is_bestseller`, `is_new_arrival`, `is_product_of_week`, `seasonal_edition`, `health_claims_restricted`, `reconciliation_notes`, `display_order`) VALUES (19, 1, 3, 'FLF-MCK-SS', 'Shikanji Shake-Up', 'Shikanji (Masala Lemonade) Mix', 'shikanji-shake-up', 'India''s favourite lemonade, with a masala kick.', '["Shikanji Shake-Up is the classic street-side nimbu shikanji: tangy lemon with a sprinkle of black salt, roasted cumin and a gentle masala kick. It''s sweet, salty, sour and spicy, all in one glass.","Mix it with chilled water for a traditional shikanji, or with soda for a fizzy version. Kids love it, and it''s a natural pick for hot afternoons, lunch boxes and family gatherings."]', 'How to make', '["Empty one sachet into a glass and add about 60 ml still water. Stir until it dissolves.","Fill the glass with ice.","Top up to about 200 ml with chilled soda or water, and stir gently."]', 'Add the water first: pouring the powder straight into soda makes it foam over.', NULL, '8 × 14 g sachets (confirm) · 1 sachet = 1 drink of 200 ml · mix with water or soda', 'Chilled water or soda', 'See final label', '["8 x 14 g sachets (confirm)","Price & MRP pending final label","Dedicated standalone Shikanji Shake-Up pack shot pending (cropped from Mocktail Collection)"]', 'approved', 'published', 1, 1, 0, 0, NULL, 0, NULL, 19) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `plain_name`=VALUES(`plain_name`);
INSERT INTO `product_variants` (`id`, `product_id`, `sku`, `title`, `pack_size_label`, `net_quantity_value`, `net_quantity_unit`, `weight_grams`, `price_paise`, `mrp_paise`, `unit_sale_price_display`, `is_edition_variant`, `edition_badge`, `edition_description`, `is_default`, `is_active`, `confirm_required`) VALUES (20, 19, 'FLF-MCK-SS-8X14', 'Carton of 8 × 14 g Sachets (confirm)', '8 × 14 g sachets (confirm)', 112, 'g', 112, NULL, NULL, NULL, 0, NULL, NULL, 1, 1, 1) ON DUPLICATE KEY UPDATE `title`=VALUES(`title`);
INSERT IGNORE INTO `inventory` (`variant_id`, `stock_on_hand`, `stock_reserved`, `low_stock_threshold`, `warehouse_location`) VALUES (20, 0, 0, 10, 'New Delhi Hub');
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (19, 'Vegetarian', 'dietary', 1);
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (19, 'Family favourite', 'claim', 2);
INSERT IGNORE INTO `product_ingredients` (`product_id`, `ingredients_text`, `allergen_declaration`, `verification_status`) VALUES (19, NULL, 'See final label', 'pending_final_label');
INSERT IGNORE INTO `product_nutritional_facts` (`product_id`, `verification_status`) VALUES (19, 'pending_final_label');
INSERT IGNORE INTO `product_labels` (`product_id`, `net_quantity`, `country_of_origin`, `consumer_care_details`, `vegetarian_symbol`, `verification_status`) VALUES (19, '8 × 14 g sachets (confirm)', 'India', 'M/s Primova Foods, 7/15 Roop Nagar, Delhi 110007, India | primovafoods@gmail.com | +91 70422 37770', 1, 'pending_final_label');
INSERT INTO `products` (`id`, `brand_id`, `category_id`, `sku_prefix`, `name`, `plain_name`, `slug`, `tagline`, `description_paragraphs`, `how_to_make_title`, `how_to_make_steps`, `how_to_make_note`, `adult_serving_note`, `key_facts_summary`, `pairings`, `allergen_summary`, `confirm_flags`, `name_status`, `publish_status`, `is_featured`, `is_bestseller`, `is_new_arrival`, `is_product_of_week`, `seasonal_edition`, `health_claims_restricted`, `reconciliation_notes`, `display_order`) VALUES (20, 1, 3, 'FLF-MCK-MD', 'Melon Drama', 'Watermelon Mint Drink Mix', 'melon-drama', 'Juicy watermelon with a cool minty twist.', '["Melon Drama tastes like a slice of ripe watermelon on a hot day, with a fresh touch of mint to keep it cool. It''s sweet, light and easy to love.","Serve it ice-cold with a watermelon wedge. It''s a summer favourite for kids'' parties, picnics and pool days."]', 'How to make', '["Empty one sachet into a glass and add about 60 ml still water. Stir until it dissolves.","Fill the glass with ice.","Top up to about 200 ml with chilled soda or water, and stir gently."]', 'Add the water first: pouring the powder straight into soda makes it foam over.', NULL, '8 × 14 g sachets (confirm) · 1 sachet = 1 drink of 200 ml · mix with water or soda', 'Chilled water or soda', 'See final label', '["8 x 14 g sachets (confirm)","Price & MRP pending final label"]', 'approved', 'published', 0, 0, 1, 0, NULL, 0, NULL, 20) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `plain_name`=VALUES(`plain_name`);
INSERT INTO `product_variants` (`id`, `product_id`, `sku`, `title`, `pack_size_label`, `net_quantity_value`, `net_quantity_unit`, `weight_grams`, `price_paise`, `mrp_paise`, `unit_sale_price_display`, `is_edition_variant`, `edition_badge`, `edition_description`, `is_default`, `is_active`, `confirm_required`) VALUES (21, 20, 'FLF-MCK-MD-8X14', 'Carton of 8 × 14 g Sachets (confirm)', '8 × 14 g sachets (confirm)', 112, 'g', 112, NULL, NULL, NULL, 0, NULL, NULL, 1, 1, 1) ON DUPLICATE KEY UPDATE `title`=VALUES(`title`);
INSERT IGNORE INTO `inventory` (`variant_id`, `stock_on_hand`, `stock_reserved`, `low_stock_threshold`, `warehouse_location`) VALUES (21, 0, 0, 10, 'New Delhi Hub');
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (20, 'Vegetarian', 'dietary', 1);
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (20, 'Family favourite', 'claim', 2);
INSERT IGNORE INTO `product_ingredients` (`product_id`, `ingredients_text`, `allergen_declaration`, `verification_status`) VALUES (20, NULL, 'See final label', 'pending_final_label');
INSERT IGNORE INTO `product_nutritional_facts` (`product_id`, `verification_status`) VALUES (20, 'pending_final_label');
INSERT IGNORE INTO `product_labels` (`product_id`, `net_quantity`, `country_of_origin`, `consumer_care_details`, `vegetarian_symbol`, `verification_status`) VALUES (20, '8 × 14 g sachets (confirm)', 'India', 'M/s Primova Foods, 7/15 Roop Nagar, Delhi 110007, India | primovafoods@gmail.com | +91 70422 37770', 1, 'pending_final_label');
INSERT INTO `products` (`id`, `brand_id`, `category_id`, `sku_prefix`, `name`, `plain_name`, `slug`, `tagline`, `description_paragraphs`, `how_to_make_title`, `how_to_make_steps`, `how_to_make_note`, `adult_serving_note`, `key_facts_summary`, `pairings`, `allergen_summary`, `confirm_flags`, `name_status`, `publish_status`, `is_featured`, `is_bestseller`, `is_new_arrival`, `is_product_of_week`, `seasonal_edition`, `health_claims_restricted`, `reconciliation_notes`, `display_order`) VALUES (21, 1, 3, 'FLF-MCK-JJ', 'Jeera Jolt', 'Jaljeera Drink Mix', 'jeera-jolt', 'Tangy, spicy, cooling: the summer classic.', '["Jeera Jolt is our jaljeera: roasted cumin, mint, black salt and a tangy twist, made to cut through the summer heat. It''s the drink Indian homes have trusted on hot days for generations, now in a sachet.","Serve it ice-cold with a few boondi on top and a sprig of mint. Available in summer while stocks last."]', 'How to make', '["Empty one sachet into a glass and add about 60 ml still water. Stir until it dissolves.","Fill the glass with ice.","Top up to about 200 ml with chilled soda or water, and stir gently."]', 'Add the water first: pouring the powder straight into soda makes it foam over.', NULL, '8 × 14 g sachets (confirm) · 1 sachet = 1 drink of 200 ml · mix with water or soda · seasonal', 'Chilled water or soda', 'See final label', '["8 x 14 g sachets (confirm)","Price & MRP pending final label"]', 'approved', 'published', 0, 0, 0, 0, 'Summer Edition', 0, NULL, 21) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `plain_name`=VALUES(`plain_name`);
INSERT INTO `product_variants` (`id`, `product_id`, `sku`, `title`, `pack_size_label`, `net_quantity_value`, `net_quantity_unit`, `weight_grams`, `price_paise`, `mrp_paise`, `unit_sale_price_display`, `is_edition_variant`, `edition_badge`, `edition_description`, `is_default`, `is_active`, `confirm_required`) VALUES (22, 21, 'FLF-MCK-JJ-8X14', 'Carton of 8 × 14 g Sachets (confirm)', '8 × 14 g sachets (confirm)', 112, 'g', 112, NULL, NULL, NULL, 0, NULL, NULL, 1, 1, 1) ON DUPLICATE KEY UPDATE `title`=VALUES(`title`);
INSERT IGNORE INTO `inventory` (`variant_id`, `stock_on_hand`, `stock_reserved`, `low_stock_threshold`, `warehouse_location`) VALUES (22, 0, 0, 10, 'New Delhi Hub');
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (21, 'Vegetarian', 'dietary', 1);
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (21, 'Summer Edition', 'seasonal', 2);
INSERT IGNORE INTO `product_ingredients` (`product_id`, `ingredients_text`, `allergen_declaration`, `verification_status`) VALUES (21, NULL, 'See final label', 'pending_final_label');
INSERT IGNORE INTO `product_nutritional_facts` (`product_id`, `verification_status`) VALUES (21, 'pending_final_label');
INSERT IGNORE INTO `product_labels` (`product_id`, `net_quantity`, `country_of_origin`, `consumer_care_details`, `vegetarian_symbol`, `verification_status`) VALUES (21, '8 × 14 g sachets (confirm)', 'India', 'M/s Primova Foods, 7/15 Roop Nagar, Delhi 110007, India | primovafoods@gmail.com | +91 70422 37770', 1, 'pending_final_label');
INSERT INTO `products` (`id`, `brand_id`, `category_id`, `sku_prefix`, `name`, `plain_name`, `slug`, `tagline`, `description_paragraphs`, `how_to_make_title`, `how_to_make_steps`, `how_to_make_note`, `adult_serving_note`, `key_facts_summary`, `pairings`, `allergen_summary`, `confirm_flags`, `name_status`, `publish_status`, `is_featured`, `is_bestseller`, `is_new_arrival`, `is_product_of_week`, `seasonal_edition`, `health_claims_restricted`, `reconciliation_notes`, `display_order`) VALUES (22, 1, 3, 'FLF-MCK-KK', 'Kairi Kraze', 'Aam Panna Drink Mix', 'kairi-kraze', 'Raw mango, sweet and sour, made for summer.', '["Kairi Kraze brings you aam panna, the much-loved raw-mango summer drink. Tangy kairi is balanced with sweetness and a hint of roasted cumin and black salt for a drink that''s sweet, sour and refreshing.","Serve it chilled with ice and a mint leaf. Available in summer while stocks last."]', 'How to make', '["Empty one sachet into a glass and add about 60 ml still water. Stir until it dissolves.","Fill the glass with ice.","Top up to about 200 ml with chilled soda or water, and stir gently."]', 'Add the water first: pouring the powder straight into soda makes it foam over.', NULL, '8 × 14 g sachets (confirm) · 1 sachet = 1 drink of 200 ml · mix with water or soda · seasonal', 'Chilled water or soda', 'See final label', '["8 x 14 g sachets (confirm)","Price & MRP pending final label"]', 'approved', 'published', 1, 0, 1, 0, 'Summer Edition', 0, NULL, 22) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `plain_name`=VALUES(`plain_name`);
INSERT INTO `product_variants` (`id`, `product_id`, `sku`, `title`, `pack_size_label`, `net_quantity_value`, `net_quantity_unit`, `weight_grams`, `price_paise`, `mrp_paise`, `unit_sale_price_display`, `is_edition_variant`, `edition_badge`, `edition_description`, `is_default`, `is_active`, `confirm_required`) VALUES (23, 22, 'FLF-MCK-KK-8X14', 'Carton of 8 × 14 g Sachets (confirm)', '8 × 14 g sachets (confirm)', 112, 'g', 112, NULL, NULL, NULL, 0, NULL, NULL, 1, 1, 1) ON DUPLICATE KEY UPDATE `title`=VALUES(`title`);
INSERT IGNORE INTO `inventory` (`variant_id`, `stock_on_hand`, `stock_reserved`, `low_stock_threshold`, `warehouse_location`) VALUES (23, 0, 0, 10, 'New Delhi Hub');
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (22, 'Vegetarian', 'dietary', 1);
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (22, 'Summer Edition', 'seasonal', 2);
INSERT IGNORE INTO `product_ingredients` (`product_id`, `ingredients_text`, `allergen_declaration`, `verification_status`) VALUES (22, NULL, 'See final label', 'pending_final_label');
INSERT IGNORE INTO `product_nutritional_facts` (`product_id`, `verification_status`) VALUES (22, 'pending_final_label');
INSERT IGNORE INTO `product_labels` (`product_id`, `net_quantity`, `country_of_origin`, `consumer_care_details`, `vegetarian_symbol`, `verification_status`) VALUES (22, '8 × 14 g sachets (confirm)', 'India', 'M/s Primova Foods, 7/15 Roop Nagar, Delhi 110007, India | primovafoods@gmail.com | +91 70422 37770', 1, 'pending_final_label');
INSERT INTO `products` (`id`, `brand_id`, `category_id`, `sku_prefix`, `name`, `plain_name`, `slug`, `tagline`, `description_paragraphs`, `how_to_make_title`, `how_to_make_steps`, `how_to_make_note`, `adult_serving_note`, `key_facts_summary`, `pairings`, `allergen_summary`, `confirm_flags`, `name_status`, `publish_status`, `is_featured`, `is_bestseller`, `is_new_arrival`, `is_product_of_week`, `seasonal_edition`, `health_claims_restricted`, `reconciliation_notes`, `display_order`) VALUES (23, 1, 4, 'FLF-SSN-CC', 'Cheddar Chaos', 'Nacho Cheese Seasoning', 'cheddar-chaos', 'Big cheesy flavour, on everything.', '["Cheddar Chaos is the bold, cheesy flavour of your favourite nacho chips, ready to sprinkle on anything. A punch of cheddar sits on a tomato, cumin and paprika base for a cheesy, tangy, slightly smoky taste.","Shake it over fries, popcorn, nachos, makhana or buttered corn, or stir it into pasta and Maggi. Made with cheese that uses vegetarian (microbial) rennet (confirm with the cheese supplier''s certificate)."]', 'How to make', '["Shake over hot food and toss to coat. Works best on food that''s just come out of the pan, oven or fryer, while it''s still warm."]', NULL, NULL, '60 g jar (confirm) · contains milk (confirm on final label)', 'Fries, popcorn, nachos, makhana, buttered corn, pasta and Maggi', 'Contains milk (confirm on final label); vegetarian microbial rennet certificate to confirm', '["60 g jar (confirm)","Vegetarian microbial rennet certificate (confirm with supplier)","Allergens confirm on final label","Price & MRP pending final label","Product photography pending"]', 'approved', 'published', 1, 0, 0, 0, NULL, 0, NULL, 23) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `plain_name`=VALUES(`plain_name`);
INSERT INTO `product_variants` (`id`, `product_id`, `sku`, `title`, `pack_size_label`, `net_quantity_value`, `net_quantity_unit`, `weight_grams`, `price_paise`, `mrp_paise`, `unit_sale_price_display`, `is_edition_variant`, `edition_badge`, `edition_description`, `is_default`, `is_active`, `confirm_required`) VALUES (24, 23, 'FLF-SSN-CC-60G', '60 g Sprinkle Jar (confirm)', '60 g jar (confirm)', 60, 'g', 60, NULL, NULL, NULL, 0, NULL, NULL, 1, 1, 1) ON DUPLICATE KEY UPDATE `title`=VALUES(`title`);
INSERT IGNORE INTO `inventory` (`variant_id`, `stock_on_hand`, `stock_reserved`, `low_stock_threshold`, `warehouse_location`) VALUES (24, 0, 0, 10, 'New Delhi Hub');
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (23, 'Vegetarian', 'dietary', 1);
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (23, 'Egg-free', 'dietary', 2);
INSERT IGNORE INTO `product_ingredients` (`product_id`, `ingredients_text`, `allergen_declaration`, `verification_status`) VALUES (23, NULL, 'Contains milk (confirm on final label); vegetarian microbial rennet certificate to confirm', 'pending_final_label');
INSERT IGNORE INTO `product_nutritional_facts` (`product_id`, `verification_status`) VALUES (23, 'pending_final_label');
INSERT IGNORE INTO `product_labels` (`product_id`, `net_quantity`, `country_of_origin`, `consumer_care_details`, `vegetarian_symbol`, `verification_status`) VALUES (23, '60 g jar (confirm)', 'India', 'M/s Primova Foods, 7/15 Roop Nagar, Delhi 110007, India | primovafoods@gmail.com | +91 70422 37770', 1, 'pending_final_label');
INSERT INTO `products` (`id`, `brand_id`, `category_id`, `sku_prefix`, `name`, `plain_name`, `slug`, `tagline`, `description_paragraphs`, `how_to_make_title`, `how_to_make_steps`, `how_to_make_note`, `adult_serving_note`, `key_facts_summary`, `pairings`, `allergen_summary`, `confirm_flags`, `name_status`, `publish_status`, `is_featured`, `is_bestseller`, `is_new_arrival`, `is_product_of_week`, `seasonal_edition`, `health_claims_restricted`, `reconciliation_notes`, `display_order`) VALUES (24, 1, 4, 'FLF-SSN-CD', 'Chatpata Dust', 'Chatpata Masala Seasoning', 'chatpata-dust', 'Tangy, spicy, desi: the fries masala you''ve been missing.', '["Chatpata Dust is our desi all-rounder: tangy amchur, black salt, roasted cumin and chilli, in the chaat-masala style. There''s no tomato in it, so it tastes sharp and street-style rather than like a ketchup seasoning.","Shake it over fries, momos, wings, pakodas, corn, fruit chaat or salads. It''s the one jar that goes with almost every Indian snack."]', 'How to make', '["Shake over hot food and toss to coat. Works best on food that''s just come out of the pan, oven or fryer, while it''s still warm."]', NULL, NULL, '80 g jar (confirm) · allergens: see final label', 'Fries, momos, wings, pakodas, corn, fruit chaat and salads', 'See final label', '["80 g jar (confirm; mockup photos show Chatpata Masala 100 g)","Allergens see final label","Price & MRP pending final label"]', 'approved', 'published', 1, 1, 0, 0, NULL, 0, NULL, 24) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `plain_name`=VALUES(`plain_name`);
INSERT INTO `product_variants` (`id`, `product_id`, `sku`, `title`, `pack_size_label`, `net_quantity_value`, `net_quantity_unit`, `weight_grams`, `price_paise`, `mrp_paise`, `unit_sale_price_display`, `is_edition_variant`, `edition_badge`, `edition_description`, `is_default`, `is_active`, `confirm_required`) VALUES (25, 24, 'FLF-SSN-CD-80G', '80 g Sprinkle Jar (confirm)', '80 g jar (confirm)', 80, 'g', 80, NULL, NULL, NULL, 0, NULL, NULL, 1, 1, 1) ON DUPLICATE KEY UPDATE `title`=VALUES(`title`);
INSERT IGNORE INTO `inventory` (`variant_id`, `stock_on_hand`, `stock_reserved`, `low_stock_threshold`, `warehouse_location`) VALUES (25, 0, 0, 10, 'New Delhi Hub');
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (24, 'Vegetarian', 'dietary', 1);
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (24, 'Egg-free', 'dietary', 2);
INSERT IGNORE INTO `product_ingredients` (`product_id`, `ingredients_text`, `allergen_declaration`, `verification_status`) VALUES (24, NULL, 'See final label', 'pending_final_label');
INSERT IGNORE INTO `product_nutritional_facts` (`product_id`, `verification_status`) VALUES (24, 'pending_final_label');
INSERT IGNORE INTO `product_labels` (`product_id`, `net_quantity`, `country_of_origin`, `consumer_care_details`, `vegetarian_symbol`, `verification_status`) VALUES (24, '80 g jar (confirm)', 'India', 'M/s Primova Foods, 7/15 Roop Nagar, Delhi 110007, India | primovafoods@gmail.com | +91 70422 37770', 1, 'pending_final_label');
INSERT INTO `products` (`id`, `brand_id`, `category_id`, `sku_prefix`, `name`, `plain_name`, `slug`, `tagline`, `description_paragraphs`, `how_to_make_title`, `how_to_make_steps`, `how_to_make_note`, `adult_serving_note`, `key_facts_summary`, `pairings`, `allergen_summary`, `confirm_flags`, `name_status`, `publish_status`, `is_featured`, `is_bestseller`, `is_new_arrival`, `is_product_of_week`, `seasonal_edition`, `health_claims_restricted`, `reconciliation_notes`, `display_order`) VALUES (25, 1, 4, 'FLF-SSN-PP', 'Peri Party', 'Peri Peri Seasoning', 'peri-party', 'Fiery, zesty and made for sharing.', '["Peri Party brings the heat: a blend of chilli, real lemon, garlic and oregano for a spicy, tangy kick. It''s the peri peri flavour people order with their fries, made at home.","Toss it with fries, wings, paneer tikka, roasted potatoes or popcorn. Add a little more if you like it hot."]', 'How to make', '["Shake over hot food and toss to coat. Works best on food that''s just come out of the pan, oven or fryer, while it''s still warm."]', NULL, NULL, '80 g jar (confirm) · allergens: see final label', 'Fries, wings, paneer tikka, roasted potatoes and popcorn', 'See final label', '["80 g jar (confirm; mockup photos show Peri Peri Seasoning 100 g)","Allergens see final label","Price & MRP pending final label"]', 'approved', 'published', 1, 1, 0, 0, NULL, 0, NULL, 25) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `plain_name`=VALUES(`plain_name`);
INSERT INTO `product_variants` (`id`, `product_id`, `sku`, `title`, `pack_size_label`, `net_quantity_value`, `net_quantity_unit`, `weight_grams`, `price_paise`, `mrp_paise`, `unit_sale_price_display`, `is_edition_variant`, `edition_badge`, `edition_description`, `is_default`, `is_active`, `confirm_required`) VALUES (26, 25, 'FLF-SSN-PP-80G', '80 g Sprinkle Jar (confirm)', '80 g jar (confirm)', 80, 'g', 80, NULL, NULL, NULL, 0, NULL, NULL, 1, 1, 1) ON DUPLICATE KEY UPDATE `title`=VALUES(`title`);
INSERT IGNORE INTO `inventory` (`variant_id`, `stock_on_hand`, `stock_reserved`, `low_stock_threshold`, `warehouse_location`) VALUES (26, 0, 0, 10, 'New Delhi Hub');
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (25, 'Vegetarian', 'dietary', 1);
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (25, 'Egg-free', 'dietary', 2);
INSERT IGNORE INTO `product_ingredients` (`product_id`, `ingredients_text`, `allergen_declaration`, `verification_status`) VALUES (25, NULL, 'See final label', 'pending_final_label');
INSERT IGNORE INTO `product_nutritional_facts` (`product_id`, `verification_status`) VALUES (25, 'pending_final_label');
INSERT IGNORE INTO `product_labels` (`product_id`, `net_quantity`, `country_of_origin`, `consumer_care_details`, `vegetarian_symbol`, `verification_status`) VALUES (25, '80 g jar (confirm)', 'India', 'M/s Primova Foods, 7/15 Roop Nagar, Delhi 110007, India | primovafoods@gmail.com | +91 70422 37770', 1, 'pending_final_label');
INSERT INTO `products` (`id`, `brand_id`, `category_id`, `sku_prefix`, `name`, `plain_name`, `slug`, `tagline`, `description_paragraphs`, `how_to_make_title`, `how_to_make_steps`, `how_to_make_note`, `adult_serving_note`, `key_facts_summary`, `pairings`, `allergen_summary`, `confirm_flags`, `name_status`, `publish_status`, `is_featured`, `is_bestseller`, `is_new_arrival`, `is_product_of_week`, `seasonal_edition`, `health_claims_restricted`, `reconciliation_notes`, `display_order`) VALUES (26, 1, 4, 'FLF-SSN-SS', 'Smoke Show', 'Smoky Paprika Seasoning', 'smoke-show', 'Smoky, sweet, a little bit of heat.', '["Smoke Show is a smoky-sweet paprika blend with a gentle, medium heat. It adds a barbecue-style depth to anything you sprinkle it on.","Use it on potato wedges, grilled paneer, corn on the cob, roasted vegetables or popcorn. It''s an easy way to give home cooking a grilled flavour without a grill."]', 'How to make', '["Shake over hot food and toss to coat. Works best on food that''s just come out of the pan, oven or fryer, while it''s still warm."]', NULL, NULL, '70 g jar (confirm) · allergens: see final label', 'Potato wedges, grilled paneer, corn on the cob, roasted vegetables and popcorn', 'See final label', '["Proposed name awaiting Priyanshi''s approval","70 g jar (confirm)","Allergens see final label","Price & MRP pending final label","Product photography pending"]', 'proposed', 'draft', 0, 0, 0, 0, NULL, 0, 'Proposed name awaiting approval — kept in draft status until approved in Admin.', 26) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `plain_name`=VALUES(`plain_name`);
INSERT INTO `product_variants` (`id`, `product_id`, `sku`, `title`, `pack_size_label`, `net_quantity_value`, `net_quantity_unit`, `weight_grams`, `price_paise`, `mrp_paise`, `unit_sale_price_display`, `is_edition_variant`, `edition_badge`, `edition_description`, `is_default`, `is_active`, `confirm_required`) VALUES (27, 26, 'FLF-SSN-SS-70G', '70 g Sprinkle Jar (confirm)', '70 g jar (confirm)', 70, 'g', 70, NULL, NULL, NULL, 0, NULL, NULL, 1, 1, 1) ON DUPLICATE KEY UPDATE `title`=VALUES(`title`);
INSERT IGNORE INTO `inventory` (`variant_id`, `stock_on_hand`, `stock_reserved`, `low_stock_threshold`, `warehouse_location`) VALUES (27, 0, 0, 10, 'New Delhi Hub');
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (26, 'Vegetarian', 'dietary', 1);
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (26, 'Egg-free', 'dietary', 2);
INSERT IGNORE INTO `product_ingredients` (`product_id`, `ingredients_text`, `allergen_declaration`, `verification_status`) VALUES (26, NULL, 'See final label', 'pending_final_label');
INSERT IGNORE INTO `product_nutritional_facts` (`product_id`, `verification_status`) VALUES (26, 'pending_final_label');
INSERT IGNORE INTO `product_labels` (`product_id`, `net_quantity`, `country_of_origin`, `consumer_care_details`, `vegetarian_symbol`, `verification_status`) VALUES (26, '70 g jar (confirm)', 'India', 'M/s Primova Foods, 7/15 Roop Nagar, Delhi 110007, India | primovafoods@gmail.com | +91 70422 37770', 1, 'pending_final_label');
INSERT INTO `products` (`id`, `brand_id`, `category_id`, `sku_prefix`, `name`, `plain_name`, `slug`, `tagline`, `description_paragraphs`, `how_to_make_title`, `how_to_make_steps`, `how_to_make_note`, `adult_serving_note`, `key_facts_summary`, `pairings`, `allergen_summary`, `confirm_flags`, `name_status`, `publish_status`, `is_featured`, `is_bestseller`, `is_new_arrival`, `is_product_of_week`, `seasonal_edition`, `health_claims_restricted`, `reconciliation_notes`, `display_order`) VALUES (27, 1, 4, 'FLF-SSN-DT', 'Dip Trip', 'Sour Cream & Onion Seasoning', 'dip-trip', 'Creamy, tangy, totally snackable.', '["Dip Trip has the creamy, tangy taste of sour cream and onion chips, with a herby finish from parsley and chives. It''s mild, moreish and loved by all ages.","Shake it over fries, popcorn, potato wedges or makhana, or mix it into hung curd for a quick dip."]', 'How to make', '["Shake over hot food and toss to coat. Works best on food that''s just come out of the pan, oven or fryer, while it''s still warm."]', NULL, NULL, '60 g jar (confirm) · contains milk (confirm on final label)', 'Fries, popcorn, potato wedges, makhana, or hung curd dip', 'Contains milk (confirm on final label)', '["Proposed name awaiting Priyanshi''s approval","60 g jar (confirm)","Allergens confirm on final label","Price & MRP pending final label","Product photography pending"]', 'proposed', 'draft', 0, 0, 0, 0, NULL, 0, 'Proposed name awaiting approval — kept in draft status until approved in Admin.', 27) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `plain_name`=VALUES(`plain_name`);
INSERT INTO `product_variants` (`id`, `product_id`, `sku`, `title`, `pack_size_label`, `net_quantity_value`, `net_quantity_unit`, `weight_grams`, `price_paise`, `mrp_paise`, `unit_sale_price_display`, `is_edition_variant`, `edition_badge`, `edition_description`, `is_default`, `is_active`, `confirm_required`) VALUES (28, 27, 'FLF-SSN-DT-60G', '60 g Sprinkle Jar (confirm)', '60 g jar (confirm)', 60, 'g', 60, NULL, NULL, NULL, 0, NULL, NULL, 1, 1, 1) ON DUPLICATE KEY UPDATE `title`=VALUES(`title`);
INSERT IGNORE INTO `inventory` (`variant_id`, `stock_on_hand`, `stock_reserved`, `low_stock_threshold`, `warehouse_location`) VALUES (28, 0, 0, 10, 'New Delhi Hub');
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (27, 'Vegetarian', 'dietary', 1);
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (27, 'Egg-free', 'dietary', 2);
INSERT IGNORE INTO `product_ingredients` (`product_id`, `ingredients_text`, `allergen_declaration`, `verification_status`) VALUES (27, NULL, 'Contains milk (confirm on final label)', 'pending_final_label');
INSERT IGNORE INTO `product_nutritional_facts` (`product_id`, `verification_status`) VALUES (27, 'pending_final_label');
INSERT IGNORE INTO `product_labels` (`product_id`, `net_quantity`, `country_of_origin`, `consumer_care_details`, `vegetarian_symbol`, `verification_status`) VALUES (27, '60 g jar (confirm)', 'India', 'M/s Primova Foods, 7/15 Roop Nagar, Delhi 110007, India | primovafoods@gmail.com | +91 70422 37770', 1, 'pending_final_label');
INSERT INTO `products` (`id`, `brand_id`, `category_id`, `sku_prefix`, `name`, `plain_name`, `slug`, `tagline`, `description_paragraphs`, `how_to_make_title`, `how_to_make_steps`, `how_to_make_note`, `adult_serving_note`, `key_facts_summary`, `pairings`, `allergen_summary`, `confirm_flags`, `name_status`, `publish_status`, `is_featured`, `is_bestseller`, `is_new_arrival`, `is_product_of_week`, `seasonal_edition`, `health_claims_restricted`, `reconciliation_notes`, `display_order`) VALUES (28, 1, 4, 'FLF-SSN-SP', 'Slice Spice', 'Garlic Oregano Seasoning', 'slice-spice', 'The pizza sprinkle, upgraded.', '["Slice Spice is a blend of oregano, chilli flakes and garlic, the classic pizza sprinkle with extra flavour. It''s herby, garlicky and gently spicy.","Shake it over pizza, pasta, garlic bread, sandwiches, besan chillas or fries. Keep a jar on the table: it disappears fast."]', 'How to make', '["Shake over hot food and toss to coat. Works best on food that''s just come out of the pan, oven or fryer, while it''s still warm."]', NULL, NULL, '40 g jar (confirm) · allergens: see final label', 'Pizza, pasta, garlic bread, sandwiches, besan chillas and fries', 'See final label', '["Proposed name awaiting Priyanshi''s approval","40 g jar (confirm)","Allergens see final label","Price & MRP pending final label","Candidate Pizza Seasoning photos in Image Review List"]', 'proposed', 'draft', 0, 0, 0, 0, NULL, 0, 'Proposed name awaiting approval — kept in draft status until approved in Admin.', 28) ON DUPLICATE KEY UPDATE `name`=VALUES(`name`), `plain_name`=VALUES(`plain_name`);
INSERT INTO `product_variants` (`id`, `product_id`, `sku`, `title`, `pack_size_label`, `net_quantity_value`, `net_quantity_unit`, `weight_grams`, `price_paise`, `mrp_paise`, `unit_sale_price_display`, `is_edition_variant`, `edition_badge`, `edition_description`, `is_default`, `is_active`, `confirm_required`) VALUES (29, 28, 'FLF-SSN-SP-40G', '40 g Sprinkle Jar (confirm)', '40 g jar (confirm)', 40, 'g', 40, NULL, NULL, NULL, 0, NULL, NULL, 1, 1, 1) ON DUPLICATE KEY UPDATE `title`=VALUES(`title`);
INSERT IGNORE INTO `inventory` (`variant_id`, `stock_on_hand`, `stock_reserved`, `low_stock_threshold`, `warehouse_location`) VALUES (29, 0, 0, 10, 'New Delhi Hub');
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (28, 'Vegetarian', 'dietary', 1);
INSERT INTO `product_badges` (`product_id`, `badge_label`, `badge_type`, `display_order`) VALUES (28, 'Egg-free', 'dietary', 2);
INSERT IGNORE INTO `product_ingredients` (`product_id`, `ingredients_text`, `allergen_declaration`, `verification_status`) VALUES (28, NULL, 'See final label', 'pending_final_label');
INSERT IGNORE INTO `product_nutritional_facts` (`product_id`, `verification_status`) VALUES (28, 'pending_final_label');
INSERT IGNORE INTO `product_labels` (`product_id`, `net_quantity`, `country_of_origin`, `consumer_care_details`, `vegetarian_symbol`, `verification_status`) VALUES (28, '40 g jar (confirm)', 'India', 'M/s Primova Foods, 7/15 Roop Nagar, Delhi 110007, India | primovafoods@gmail.com | +91 70422 37770', 1, 'pending_final_label');

-- 6. PRODUCT IMAGES & IMAGE REVIEW QUEUE
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (3, '/images/floof/review/choconana-pancake-mix-delight-1.png', 'review', 'Choconana Pancake Mix Delight-1', 'pending_review', 'Choconana render uses FLOOF(R) trademark, placeholder text, or Strawberry Pancake pairing; kept in review per TM-only rule.', 1);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (3, '/images/floof/review/choconana-pancake-mix-pouch-22.png', 'review', 'Choconana Pancake Mix Pouch-22', 'pending_review', 'Choconana render uses FLOOF(R) trademark, placeholder text, or Strawberry Pancake pairing; kept in review per TM-only rule.', 2);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (3, '/images/floof/review/choconana-pancake-mix-product-shot-19.png', 'review', 'Choconana Pancake Mix Product Shot-19', 'pending_review', 'Choconana render uses FLOOF(R) trademark, placeholder text, or Strawberry Pancake pairing; kept in review per TM-only rule.', 3);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (24, '/images/floof/snack-seasonings/floof-chatpata-masala-triptych-1.png', 'gallery', 'FLOOF Chatpata Masala Triptych-1', 'approved', 'Triptych variant with fries & lime (label says Chatpata Masala 100g)', 4);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (24, '/images/floof/lifestyle/floof-chatpata-masala-snack-magic-3.png', 'lifestyle', 'FLOOF Chatpata Masala_ Snack Magic-3', 'approved', 'Triptych with popcorn, fruit chaat, wedges & back label', 5);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (24, '/images/floof/snack-seasonings/floof-chatpata-masala-sprinkle-share-savour-2.png', 'main', 'FLOOF Chatpata Masala_ Sprinkle, Share, Savour-2', 'approved', 'Triptych: front jar, back label, pouring on wedges (label says Chatpata Masala 100g vs copy 80g)', 6);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (NULL, '/images/floof/review/floof-choconana-strawberry-pancake-collection-11.png', 'review', 'FLOOF Choconana & Strawberry Pancake Collection-11', 'pending_review', 'Legacy/unlisted flavour: Strawberry Pancake Mix is not in the 4 approved pancake flavours (Milkshake Mix has Strawberry/Berry Much).', 7);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (NULL, '/images/floof/review/floof-choconana-and-strawberry-pancake-collection-15.png', 'review', 'FLOOF Choconana and Strawberry Pancake Collection-15', 'pending_review', 'Legacy/unlisted flavour: Strawberry Pancake Mix is not in the 4 approved pancake flavours (Milkshake Mix has Strawberry/Berry Much).', 8);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (NULL, '/images/floof/review/floof-choconana-and-strawberry-pancake-collection-3.png', 'review', 'FLOOF Choconana and Strawberry Pancake Collection-3', 'pending_review', 'Legacy/unlisted flavour: Strawberry Pancake Mix is not in the 4 approved pancake flavours (Milkshake Mix has Strawberry/Berry Much).', 9);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (NULL, '/images/floof/review/floof-choconana-and-strawberry-pancake-collection-6.png', 'review', 'FLOOF Choconana and Strawberry Pancake Collection-6', 'pending_review', 'Legacy/unlisted flavour: Strawberry Pancake Mix is not in the 4 approved pancake flavours (Milkshake Mix has Strawberry/Berry Much).', 10);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (NULL, '/images/floof/review/floof-choconana-and-strawberry-pancake-mix-collection-5.png', 'review', 'FLOOF Choconana and Strawberry Pancake Mix Collection-5', 'pending_review', 'Legacy/unlisted flavour: Strawberry Pancake Mix is not in the 4 approved pancake flavours (Milkshake Mix has Strawberry/Berry Much).', 11);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (NULL, '/images/floof/review/floof-choconana-and-strawberry-pancake-mixes-17.png', 'review', 'FLOOF Choconana and Strawberry Pancake Mixes-17', 'pending_review', 'Legacy/unlisted flavour: Strawberry Pancake Mix is not in the 4 approved pancake flavours (Milkshake Mix has Strawberry/Berry Much).', 12);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (3, '/images/floof/lifestyle/floof-choconana-pancake-breakfast-23.png', 'lifestyle', 'FLOOF Choconana Pancake Breakfast-23', 'approved', 'Lifestyle plated chocolate banana pancake stack + FLOOF TM pouch', 13);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (3, '/images/floof/brand-campaigns/floof-choconana-pancake-mix-collage-16.png', 'gallery', 'FLOOF Choconana Pancake Mix Collage-16', 'approved', '6-panel FLOOF TM Choconana collage', 14);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (3, '/images/floof/pancakes-bakes/floof-choconana-pancake-mix-pouch-20.png', 'main', 'FLOOF Choconana Pancake Mix Pouch-20', 'approved', 'Front pouch FLOOF TM 150g', 15);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (3, '/images/floof/review/floof-choconana-pancake-mix-pouch-21.png', 'review', 'FLOOF Choconana Pancake Mix Pouch-21', 'pending_review', 'Choconana render uses FLOOF(R) trademark, placeholder text, or Strawberry Pancake pairing; kept in review per TM-only rule.', 16);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (3, '/images/floof/review/floof-choconana-pancake-mix-showcase.png', 'review', 'FLOOF Choconana Pancake Mix Showcase', 'pending_review', 'Choconana render uses FLOOF(R) trademark, placeholder text, or Strawberry Pancake pairing; kept in review per TM-only rule.', 17);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (3, '/images/floof/packaging-labels/floof-choconana-pancake-mix-showcase-14.png', 'packaging', 'FLOOF Choconana Pancake Mix Showcase-14', 'approved', '6-panel FLOOF TM Choconana showcase (back notes ''egg if you like'' - review)', 18);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (3, '/images/floof/review/floof-choconana-pancake-mix-showcase-2.png', 'review', 'FLOOF Choconana Pancake Mix Showcase-2', 'pending_review', 'Choconana render uses FLOOF(R) trademark, placeholder text, or Strawberry Pancake pairing; kept in review per TM-only rule.', 19);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (17, '/images/floof/mocktail-mixes/floof-cosmic-crush-mocktail-delight.png', 'main', 'FLOOF Cosmic Crush Mocktail Delight', 'approved', 'Carton + cocktail glass & cranberries', 20);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (17, '/images/floof/packaging-labels/floof-cosmic-crush-mocktail-showcase.png', 'label', 'FLOOF Cosmic Crush Mocktail Showcase', 'approved', '6-panel carton, back label, sachet & glass', 21);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (NULL, '/images/floof/review/floof-garlic-herb-seasoning-jar-3.png', 'review', 'FLOOF Garlic Herb Seasoning Jar-3', 'pending_review', 'Unlisted/legacy seasoning concept (Italian Herbs / Garlic Herb / Mexican / BBQ / Taco / Chilli Flakes) not in the 6 documented seasonings.', 22);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (NULL, '/images/floof/review/floof-garlic-herb-seasoning-showcase-1.png', 'review', 'FLOOF Garlic Herb Seasoning Showcase-1', 'pending_review', 'Unlisted/legacy seasoning concept (Italian Herbs / Garlic Herb / Mexican / BBQ / Taco / Chilli Flakes) not in the 6 documented seasonings.', 23);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (NULL, '/images/floof/review/floof-italian-herbs-seasoning-jar.png', 'review', 'FLOOF Italian Herbs Seasoning Jar', 'pending_review', 'Unlisted/legacy seasoning concept (Italian Herbs / Garlic Herb / Mexican / BBQ / Taco / Chilli Flakes) not in the 6 documented seasonings.', 24);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (NULL, '/images/floof/review/floof-italian-herbs-seasoning-profile-5.png', 'review', 'FLOOF Italian Herbs Seasoning Profile-5', 'pending_review', 'Unlisted/legacy seasoning concept (Italian Herbs / Garlic Herb / Mexican / BBQ / Taco / Chilli Flakes) not in the 6 documented seasonings.', 25);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (NULL, '/images/floof/review/floof-italian-herbs-seasoning-showcase-2-copy.png', 'review', 'FLOOF Italian Herbs Seasoning Showcase-2 copy', 'pending_review', 'Unlisted/legacy seasoning concept (Italian Herbs / Garlic Herb / Mexican / BBQ / Taco / Chilli Flakes) not in the 6 documented seasonings.', 26);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (NULL, '/images/floof/review/floof-italian-herbs-seasoning-showcase-2.png', 'review', 'FLOOF Italian Herbs Seasoning Showcase-2', 'pending_review', 'Unlisted/legacy seasoning concept (Italian Herbs / Garlic Herb / Mexican / BBQ / Taco / Chilli Flakes) not in the 6 documented seasonings.', 27);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (NULL, '/images/floof/review/floof-italian-herbs-seasoning-triptych-4.png', 'review', 'FLOOF Italian Herbs Seasoning Triptych-4', 'pending_review', 'Unlisted/legacy seasoning concept (Italian Herbs / Garlic Herb / Mexican / BBQ / Taco / Chilli Flakes) not in the 6 documented seasonings.', 28);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (21, '/images/floof/mocktail-mixes/floof-jeera-jolt-mocktail-set.png', 'main', 'FLOOF Jeera Jolt Mocktail Set', 'approved', 'Carton + tall iced jaljeera glass', 29);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (21, '/images/floof/packaging-labels/floof-jeera-jolt-mocktail-triptych.png', 'label', 'FLOOF Jeera Jolt Mocktail Triptych', 'approved', 'Front, back label & sachet triptych', 30);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (22, '/images/floof/packaging-labels/floof-kairi-kraze-mocktail-showcase.png', 'label', 'FLOOF Kairi Kraze Mocktail Showcase', 'approved', 'Front, back label & sachet triptych', 31);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (16, '/images/floof/mocktail-mixes/floof-lime-light-mocktail-collection.png', 'main', 'FLOOF Lime Light Mocktail Collection', 'approved', 'Carton, back label, sachet & salted-rim glass', 32);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (18, '/images/floof/lifestyle/floof-lychee-rose-mocktail-still-life.png', 'lifestyle', 'FLOOF Lychee Rose Mocktail Still Life', 'approved', 'Lifestyle carton + lychee bowl + coupe glass', 33);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (20, '/images/floof/packaging-labels/floof-melon-drama-mocktail-showcase.png', 'label', 'FLOOF Melon Drama Mocktail Showcase', 'approved', 'Front carton, back label & sachet with powder', 34);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (NULL, '/images/floof/review/floof-mexican-seasoning-bottle-label.png', 'review', 'FLOOF Mexican Seasoning Bottle Label', 'pending_review', 'Unlisted/legacy seasoning concept (Italian Herbs / Garlic Herb / Mexican / BBQ / Taco / Chilli Flakes) not in the 6 documented seasonings.', 35);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (NULL, '/images/floof/review/floof-mexican-seasoning-fiesta-collection.png', 'review', 'FLOOF Mexican Seasoning Fiesta Collection', 'pending_review', 'Unlisted/legacy seasoning concept (Italian Herbs / Garlic Herb / Mexican / BBQ / Taco / Chilli Flakes) not in the 6 documented seasonings.', 36);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (NULL, '/images/floof/review/floof-mexican-seasoning-fiesta.png', 'review', 'FLOOF Mexican Seasoning Fiesta', 'pending_review', 'Unlisted/legacy seasoning concept (Italian Herbs / Garlic Herb / Mexican / BBQ / Taco / Chilli Flakes) not in the 6 documented seasonings.', 37);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (NULL, '/images/floof/review/floof-mexican-seasoning-fiesta-2.png', 'review', 'FLOOF Mexican Seasoning Fiesta-2', 'pending_review', 'Unlisted/legacy seasoning concept (Italian Herbs / Garlic Herb / Mexican / BBQ / Taco / Chilli Flakes) not in the 6 documented seasonings.', 38);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (15, '/images/floof/mocktail-mixes/floof-mint-mojito-mocktail-display.png', 'main', 'FLOOF Mint Mojito Mocktail Display', 'approved', 'Carton + sachet + iced mojito glass', 39);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (15, '/images/floof/packaging-labels/floof-mint-mojito-packaging-collection.png', 'label', 'FLOOF Mint Mojito Packaging Collection', 'approved', 'Multi-angle carton, sachet & back label', 40);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (19, '/images/floof/brand-campaigns/floof-mocktail-mix-collection.png', 'campaign', 'FLOOF Mocktail Mix Collection', 'approved', 'All 8 mocktail cartons incl. Shikanji Shake-Up 8 sachets', 41);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (NULL, '/images/floof/review/floof-pancake-flavours-product-collage-12.png', 'review', 'FLOOF Pancake Flavours Product Collage-12', 'pending_review', 'Multi-flavour pancake sheet featuring Strawberry Pancake Mix alongside Vanilla Cloud/Choconana.', 42);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (NULL, '/images/floof/review/floof-pancake-mix-collection-18.png', 'review', 'FLOOF Pancake Mix Collection-18', 'pending_review', 'Multi-flavour pancake sheet featuring Strawberry Pancake Mix alongside Vanilla Cloud/Choconana.', 43);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (NULL, '/images/floof/review/floof-pancake-mix-flavor-collage-10.png', 'review', 'FLOOF Pancake Mix Flavor Collage-10', 'pending_review', 'Multi-flavour pancake sheet featuring Strawberry Pancake Mix alongside Vanilla Cloud/Choconana.', 44);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (NULL, '/images/floof/review/floof-pancake-mix-flavor-collection-2.png', 'review', 'FLOOF Pancake Mix Flavor Collection-2', 'pending_review', 'Multi-flavour pancake sheet featuring Strawberry Pancake Mix alongside Vanilla Cloud/Choconana.', 45);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (NULL, '/images/floof/review/floof-pancake-mix-flavour-collection-3.png', 'review', 'FLOOF Pancake Mix Flavour Collection-3', 'pending_review', 'Multi-flavour pancake sheet featuring Strawberry Pancake Mix alongside Vanilla Cloud/Choconana.', 46);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (NULL, '/images/floof/review/floof-pancake-mix-flavour-collection-4.png', 'review', 'FLOOF Pancake Mix Flavour Collection-4', 'pending_review', 'Multi-flavour pancake sheet featuring Strawberry Pancake Mix alongside Vanilla Cloud/Choconana.', 47);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (NULL, '/images/floof/review/floof-pancake-mix-flavour-collection-8.png', 'review', 'FLOOF Pancake Mix Flavour Collection-8', 'pending_review', 'Multi-flavour pancake sheet featuring Strawberry Pancake Mix alongside Vanilla Cloud/Choconana.', 48);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (NULL, '/images/floof/review/floof-pancake-mix-flavour-showcase-1.png', 'review', 'FLOOF Pancake Mix Flavour Showcase-1', 'pending_review', 'Multi-flavour pancake sheet featuring Strawberry Pancake Mix alongside Vanilla Cloud/Choconana.', 49);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (NULL, '/images/floof/review/floof-pancake-mix-flavour-showcase-7.png', 'review', 'FLOOF Pancake Mix Flavour Showcase-7', 'pending_review', 'Multi-flavour pancake sheet featuring Strawberry Pancake Mix alongside Vanilla Cloud/Choconana.', 50);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (NULL, '/images/floof/review/floof-pancake-mix-flavour-showcase-9.png', 'review', 'FLOOF Pancake Mix Flavour Showcase-9', 'pending_review', 'Multi-flavour pancake sheet featuring Strawberry Pancake Mix alongside Vanilla Cloud/Choconana.', 51);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (NULL, '/images/floof/review/floof-pancake-mix-product-gallery-2.png', 'review', 'FLOOF Pancake Mix Product Gallery-2', 'pending_review', 'Multi-flavour pancake sheet featuring Strawberry Pancake Mix alongside Vanilla Cloud/Choconana.', 52);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (NULL, '/images/floof/review/floof-pancake-mix-studio-collection-13.png', 'review', 'FLOOF Pancake Mix Studio Collection-13', 'pending_review', 'Multi-flavour pancake sheet featuring Strawberry Pancake Mix alongside Vanilla Cloud/Choconana.', 53);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (NULL, '/images/floof/review/floof-pancake-mixes-choconana-strawberry-4.png', 'review', 'FLOOF Pancake Mixes_ Choconana & Strawberry-4', 'pending_review', 'Legacy/unlisted flavour: Strawberry Pancake Mix is not in the 4 approved pancake flavours (Milkshake Mix has Strawberry/Berry Much).', 54);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (25, '/images/floof/snack-seasonings/floof-peri-peri-seasoning-bottle.png', 'main', 'FLOOF Peri Peri Seasoning Bottle', 'approved', 'Front jar 100g mascot bottle (copy says Peri Party 80g confirm)', 55);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (25, '/images/floof/snack-seasonings/floof-peri-peri-seasoning-bottle-2.png', 'gallery', 'FLOOF Peri Peri Seasoning Bottle-2', 'approved', 'Side/front bottle angle with chillies & garlic', 56);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (25, '/images/floof/packaging-labels/floof-peri-peri-seasoning-bottle-3.png', 'label', 'FLOOF Peri Peri Seasoning Bottle-3', 'approved', 'Back label (100g, ingredients, barcode)', 57);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (25, '/images/floof/brand-campaigns/floof-peri-peri-seasoning-showcase.png', 'gallery', 'FLOOF Peri Peri Seasoning Showcase', 'approved', '6-panel bottle, flip-top shaker cap & fries lifestyle', 58);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (25, '/images/floof/lifestyle/floof-peri-peri-seasoning-showcase-2.png', 'lifestyle', 'FLOOF Peri Peri Seasoning Showcase-2', 'approved', '6-panel bottle & fries pour lifestyle', 59);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (28, '/images/floof/review/floof-pizza-seasoning-bottle-back-label-3.png', 'review', 'FLOOF Pizza Seasoning Bottle Back Label-3', 'pending_review', 'Legacy ''Pizza Seasoning'' 100g render; candidate visual reference for proposed ''Slice Spice'' (Garlic Oregano 40g, awaiting approval).', 60);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (28, '/images/floof/review/floof-pizza-seasoning-product-close-up-4.png', 'review', 'FLOOF Pizza Seasoning Product Close-Up-4', 'pending_review', 'Legacy ''Pizza Seasoning'' 100g render; candidate visual reference for proposed ''Slice Spice'' (Garlic Oregano 40g, awaiting approval).', 61);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (28, '/images/floof/review/floof-pizza-seasoning-product-display-7.png', 'review', 'FLOOF Pizza Seasoning Product Display-7', 'pending_review', 'Legacy ''Pizza Seasoning'' 100g render; candidate visual reference for proposed ''Slice Spice'' (Garlic Oregano 40g, awaiting approval).', 62);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (28, '/images/floof/review/floof-pizza-seasoning-product-shot-5.png', 'review', 'FLOOF Pizza Seasoning Product Shot-5', 'pending_review', 'Legacy ''Pizza Seasoning'' 100g render; candidate visual reference for proposed ''Slice Spice'' (Garlic Oregano 40g, awaiting approval).', 63);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (28, '/images/floof/review/floof-pizza-seasoning-showcase-6.png', 'review', 'FLOOF Pizza Seasoning Showcase-6', 'pending_review', 'Legacy ''Pizza Seasoning'' 100g render; candidate visual reference for proposed ''Slice Spice'' (Garlic Oregano 40g, awaiting approval).', 64);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (28, '/images/floof/review/floof-pizza-seasoning-studio-showcase-1.png', 'review', 'FLOOF Pizza Seasoning Studio Showcase-1', 'pending_review', 'Legacy ''Pizza Seasoning'' 100g render; candidate visual reference for proposed ''Slice Spice'' (Garlic Oregano 40g, awaiting approval).', 65);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (18, '/images/floof/packaging-labels/floof-rose-tinted-mocktail-collection.png', 'label', 'FLOOF Rose-Tinted Mocktail Collection', 'approved', 'Multi-panel carton, back label & sachet', 66);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (NULL, '/images/floof/review/floof-seasonings-mascot-collection.png', 'review', 'FLOOF Seasonings Mascot Collection', 'pending_review', 'Unlisted/legacy seasoning concept (Italian Herbs / Garlic Herb / Mexican / BBQ / Taco / Chilli Flakes) not in the 6 documented seasonings.', 67);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (19, '/images/floof/review/floof-shikanji-mix-packaging-collage-2.png', 'review', 'FLOOF Shikanji Mix Packaging Collage-2', 'pending_review', 'Early render labeled ''Shikanji Mix'' / ''10 Individual Sachets'' instead of approved ''Shikanji Shake-Up'' / ''8 x 14 g (confirm)''.', 68);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (19, '/images/floof/review/floof-shikanji-mix-packaging-collage-3.png', 'review', 'FLOOF Shikanji Mix Packaging Collage-3', 'pending_review', 'Early render labeled ''Shikanji Mix'' / ''10 Individual Sachets'' instead of approved ''Shikanji Shake-Up'' / ''8 x 14 g (confirm)''.', 69);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (19, '/images/floof/review/floof-shikanji-mix-packaging-mockup-1.png', 'review', 'FLOOF Shikanji Mix Packaging Mockup-1', 'pending_review', 'Early render labeled ''Shikanji Mix'' / ''10 Individual Sachets'' instead of approved ''Shikanji Shake-Up'' / ''8 x 14 g (confirm)''.', 70);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (19, '/images/floof/review/floof-shikanji-mix-packaging-mockup-4.png', 'review', 'FLOOF Shikanji Mix Packaging Mockup-4', 'pending_review', 'Early render labeled ''Shikanji Mix'' / ''10 Individual Sachets'' instead of approved ''Shikanji Shake-Up'' / ''8 x 14 g (confirm)''.', 71);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (NULL, '/images/floof/review/floof-strawberry-pancake-mix-pouch.png', 'review', 'FLOOF Strawberry Pancake Mix Pouch', 'pending_review', 'Legacy/unlisted flavour: Strawberry Pancake Mix is not in the 4 approved pancake flavours (Milkshake Mix has Strawberry/Berry Much).', 72);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (NULL, '/images/floof/review/floof-strawberry-pancake-mix-showcase-copy.png', 'review', 'FLOOF Strawberry Pancake Mix Showcase copy', 'pending_review', 'Legacy/unlisted flavour: Strawberry Pancake Mix is not in the 4 approved pancake flavours (Milkshake Mix has Strawberry/Berry Much).', 73);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (NULL, '/images/floof/review/floof-strawberry-pancake-mix-showcase.png', 'review', 'FLOOF Strawberry Pancake Mix Showcase', 'pending_review', 'Legacy/unlisted flavour: Strawberry Pancake Mix is not in the 4 approved pancake flavours (Milkshake Mix has Strawberry/Berry Much).', 74);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (1, '/images/floof/brand-campaigns/floof-vanilla-cloud-pancake-mix-showcase.png', 'packaging', 'FLOOF Vanilla Cloud Pancake Mix Showcase', 'approved', '4-panel brand showcase for Vanilla Cloud', 75);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (NULL, '/images/floof/review/garlic-herb-seasoning-showcase-4.png', 'review', 'Garlic Herb Seasoning Showcase-4', 'pending_review', 'Unlisted/legacy seasoning concept (Italian Herbs / Garlic Herb / Mexican / BBQ / Taco / Chilli Flakes) not in the 6 documented seasonings.', 76);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (NULL, '/images/floof/review/italian-herbs-seasoning-back-label-1.png', 'review', 'Italian Herbs Seasoning Back Label-1', 'pending_review', 'Unlisted/legacy seasoning concept (Italian Herbs / Garlic Herb / Mexican / BBQ / Taco / Chilli Flakes) not in the 6 documented seasonings.', 77);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (22, '/images/floof/mocktail-mixes/kairi-kraze-mocktail-packaging-scene.png', 'main', 'Kairi Kraze Mocktail Packaging Scene', 'approved', 'Carton + rimmed aam panna glass', 78);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (1, '/images/floof/packaging-labels/lavender-checkerboard-pouch-still-life-7.png', 'packaging', 'Lavender Checkerboard Pouch Still Life-7', 'approved', 'Side gusset checkerboard pouch profile', 79);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (20, '/images/floof/mocktail-mixes/melon-drama-watermelon-mint-mocktail-mix.png', 'main', 'Melon Drama Watermelon Mint Mocktail Mix', 'approved', 'Carton + watermelon mint iced glass', 80);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (18, '/images/floof/mocktail-mixes/rose-tinted-lychee-rose-mocktail-set.png', 'main', 'Rose-Tinted Lychee Rose Mocktail Set', 'approved', 'Carton + coupe glass with lychee & rose petals', 81);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (NULL, '/images/floof/review/side-view-of-herb-seasoning-bottle-2.png', 'review', 'Side View of Herb Seasoning Bottle-2', 'pending_review', 'Unlisted/legacy seasoning concept (Italian Herbs / Garlic Herb / Mexican / BBQ / Taco / Chilli Flakes) not in the 6 documented seasonings.', 82);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (NULL, '/images/floof/review/strawberry-pancake-breakfast-delight.png', 'review', 'Strawberry Pancake Breakfast Delight', 'pending_review', 'Legacy/unlisted flavour: Strawberry Pancake Mix is not in the 4 approved pancake flavours (Milkshake Mix has Strawberry/Berry Much).', 83);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (1, '/images/floof/lifestyle/vanilla-cloud-pancake-delight-10.png', 'lifestyle', 'Vanilla Cloud Pancake Delight-10', 'approved', 'Plated vanilla pancake stack with butter, syrup & pouch', 84);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (1, '/images/floof/packaging-labels/vanilla-cloud-pancake-mix-packaging-8.png', 'label', 'Vanilla Cloud Pancake Mix Packaging-8', 'approved', 'Back label mockup (contains illustrative info - pending final label)', 85);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (1, '/images/floof/pancakes-bakes/vanilla-cloud-pancake-mix-packaging-9.png', 'gallery', 'Vanilla Cloud Pancake Mix Packaging-9', 'approved', 'Front pouch with pancake stack & milk jug', 86);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (1, '/images/floof/pancakes-bakes/vanilla-cloud-pancake-mix-pouch-5.png', 'main', 'Vanilla Cloud Pancake Mix Pouch-5', 'approved', 'Front pouch 150g ADD MILK SHAKE POUR', 87);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (1, '/images/floof/pancakes-bakes/vanilla-cloud-pancake-mix-shot-6.png', 'gallery', 'Vanilla Cloud Pancake Mix Shot-6', 'approved', 'Angled pouch with vanilla pods & cloth', 88);
INSERT INTO `product_images` (`product_id`, `image_url`, `image_role`, `alt_text`, `review_status`, `review_note`, `display_order`) VALUES (19, '/images/floof/mocktail-mixes/floof-shikanji-shake-up-carton.png', 'main', 'floof-shikanji-shake-up-carton', 'approved', 'Clean crop of Shikanji Shake-Up carton (8 Individual Sachets) from client FLOOF Mocktail Mix Collection.png', 89);

-- 7. LIFESTYLE GALLERY IMAGES
INSERT INTO `gallery_images` (`title`, `category_tag`, `image_url`, `caption`, `product_id`, `display_order`, `is_active`) VALUES ('Vanilla Cloud Pancake Breakfast Stack', 'lifestyle', '/images/floof/lifestyle/vanilla-cloud-pancake-delight-10.png', 'Vanilla Cloud — Add milk, shake, pour.', 1, 1, 1);
INSERT INTO `gallery_images` (`title`, `category_tag`, `image_url`, `caption`, `product_id`, `display_order`, `is_active`) VALUES ('Choconana Pancake Stack', 'lifestyle', '/images/floof/lifestyle/floof-choconana-pancake-breakfast-23.png', 'Choconana — Chocolate first, banana second, gone in minutes.', 3, 2, 1);
INSERT INTO `gallery_images` (`title`, `category_tag`, `image_url`, `caption`, `product_id`, `display_order`, `is_active`) VALUES ('Floof Mocktail Mixes Full Range', 'mocktail-mixes', '/images/floof/brand-campaigns/floof-mocktail-mix-collection.png', 'One sachet. One glass. Instant party.', NULL, 3, 1);
INSERT INTO `gallery_images` (`title`, `category_tag`, `image_url`, `caption`, `product_id`, `display_order`, `is_active`) VALUES ('Rose-Tinted Lychee Rose Still Life', 'lifestyle', '/images/floof/lifestyle/floof-lychee-rose-mocktail-still-life.png', 'Rose-Tinted — Floral, fruity and a little fancy.', 18, 4, 1);
INSERT INTO `gallery_images` (`title`, `category_tag`, `image_url`, `caption`, `product_id`, `display_order`, `is_active`) VALUES ('Mint Condition Mojito Mocktail', 'mocktail-mixes', '/images/floof/mocktail-mixes/floof-mint-mojito-mocktail-display.png', 'Mint Condition — Fresh mint, zesty lime, ice-cold fizz.', 15, 5, 1);
INSERT INTO `gallery_images` (`title`, `category_tag`, `image_url`, `caption`, `product_id`, `display_order`, `is_active`) VALUES ('Cosmic Crush Cranberry-Lime', 'mocktail-mixes', '/images/floof/mocktail-mixes/floof-cosmic-crush-mocktail-delight.png', 'Cosmic Crush — Tart cranberry, bright lime, pretty in pink.', 17, 6, 1);
INSERT INTO `gallery_images` (`title`, `category_tag`, `image_url`, `caption`, `product_id`, `display_order`, `is_active`) VALUES ('Jeera Jolt Jaljeera Drink Mix', 'mocktail-mixes', '/images/floof/mocktail-mixes/floof-jeera-jolt-mocktail-set.png', 'Jeera Jolt — Tangy, spicy, cooling: the summer classic.', 21, 7, 1);
INSERT INTO `gallery_images` (`title`, `category_tag`, `image_url`, `caption`, `product_id`, `display_order`, `is_active`) VALUES ('Kairi Kraze Aam Panna Drink Mix', 'mocktail-mixes', '/images/floof/mocktail-mixes/kairi-kraze-mocktail-packaging-scene.png', 'Kairi Kraze — Raw mango, sweet and sour, made for summer.', 22, 8, 1);
INSERT INTO `gallery_images` (`title`, `category_tag`, `image_url`, `caption`, `product_id`, `display_order`, `is_active`) VALUES ('Melon Drama Watermelon Mint', 'mocktail-mixes', '/images/floof/mocktail-mixes/melon-drama-watermelon-mint-mocktail-mix.png', 'Melon Drama — Juicy watermelon with a cool minty twist.', 20, 9, 1);
INSERT INTO `gallery_images` (`title`, `category_tag`, `image_url`, `caption`, `product_id`, `display_order`, `is_active`) VALUES ('Lime Light Margarita Mocktail', 'mocktail-mixes', '/images/floof/mocktail-mixes/floof-lime-light-mocktail-collection.png', 'Lime Light — Zesty, tangy and a little salty.', 16, 10, 1);
INSERT INTO `gallery_images` (`title`, `category_tag`, `image_url`, `caption`, `product_id`, `display_order`, `is_active`) VALUES ('Chatpata Snack Magic', 'lifestyle', '/images/floof/lifestyle/floof-chatpata-masala-snack-magic-3.png', 'Shake it on. Level it up.', 24, 11, 1);
INSERT INTO `gallery_images` (`title`, `category_tag`, `image_url`, `caption`, `product_id`, `display_order`, `is_active`) VALUES ('Peri Peri Fries Sprinkle', 'lifestyle', '/images/floof/lifestyle/floof-peri-peri-seasoning-showcase-2.png', 'Peri Party — Fiery, zesty and made for sharing.', 25, 12, 1);

-- 8. COUPONS & PAN-INDIA SHIPPING ZONES
INSERT INTO `coupons` (`code`, `description`, `discount_type`, `discount_value`, `min_order_paise`, `max_discount_paise`, `usage_limit`, `is_active`) VALUES ('WELCOME10', 'Migrated welcome voucher (10% off orders above Rs 299)', 'percentage', 10, 29900, NULL, NULL, 1) ON DUPLICATE KEY UPDATE `description`=VALUES(`description`);
INSERT INTO `shipping_zones` (`id`, `zone_name`, `state_name`, `pincode_prefix`, `standard_shipping_paise`, `free_shipping_threshold_paise`, `estimated_days_label`, `is_serviceable`) VALUES (1, 'Delhi NCR Primary Launch Zone', 'Delhi', '110', 0, 0, 'Shipping rates pending final policy', 1), (2, 'Pan-India Delivery', 'All India', NULL, 0, 0, 'Delivery across India (rates pending final policy)', 1) ON DUPLICATE KEY UPDATE `zone_name`=VALUES(`zone_name`);

-- 9. HOMEPAGE BANNERS & EDITABLE SECTIONS
INSERT INTO `homepage_banners` (`id`, `placement`, `title`, `subtitle`, `cta_label`, `cta_link`, `image_url`, `display_order`, `is_active`) VALUES
  (1, 'announcement_bar', 'Floof™ by M/s Primova Foods · Vegetarian & Egg-Free · Delivery Across India · Online Payments Coming Soon', NULL, 'Shop All', '/shop', NULL, 1, 1),
  (2, 'hero', 'BIG FLAVOUR. ZERO FUSS.', 'Floof™ offers 28 products across four categories: pancake mixes, milkshake mixes, mocktail mixes and snack seasonings. Every recipe is egg-free and suitable for vegetarians.', 'Explore All 4 Ranges', '/shop', '/images/floof/brand-campaigns/floof-mocktail-mix-collection.png', 1, 1),
  (3, 'promo_strip', 'Add milk. Shake. Pour.', 'Café-style pancakes without the mixing bowl — start with the Starter Shaker Kit and 150 g refill pouches.', 'Shop Pancakes & Bakes', '/category/pancakes-bakes', '/images/floof/lifestyle/vanilla-cloud-pancake-delight-10.png', 2, 1)
ON DUPLICATE KEY UPDATE `title`=VALUES(`title`), `subtitle`=VALUES(`subtitle`);
INSERT INTO `homepage_sections` (`section_key`, `heading`, `subheading`, `body_text`, `cta_label`, `cta_link`, `display_order`, `is_active`) VALUES ('hero', 'BIG FLAVOUR. ZERO FUSS.', 'Flavour-forward food products made for young India.', 'Floof™ makes 28 products across four ranges: pancakes and bakes, milkshake mixes, mocktail mixes and snack seasonings. Every product is vegetarian and egg-free, and each one is made to be quick to prepare and fun to share.', 'Shop All', '/shop', 1, 1) ON DUPLICATE KEY UPDATE `heading`=VALUES(`heading`), `subheading`=VALUES(`subheading`), `body_text`=VALUES(`body_text`);
INSERT INTO `homepage_sections` (`section_key`, `heading`, `subheading`, `body_text`, `cta_label`, `cta_link`, `display_order`, `is_active`) VALUES ('shop_by_category', 'Shop by Category', 'Four ranges built around flavour.', 'Pick a range below, or browse everything.', 'Browse All', '/shop', 2, 1) ON DUPLICATE KEY UPDATE `heading`=VALUES(`heading`), `subheading`=VALUES(`subheading`), `body_text`=VALUES(`body_text`);
INSERT INTO `homepage_sections` (`section_key`, `heading`, `subheading`, `body_text`, `cta_label`, `cta_link`, `display_order`, `is_active`) VALUES ('bestsellers', 'Bestselling Products', 'Crowd favourites across India.', 'Quick to prepare, full of flavour, and suitable for vegetarian homes.', 'View Bestsellers', '/shop', 3, 1) ON DUPLICATE KEY UPDATE `heading`=VALUES(`heading`), `subheading`=VALUES(`subheading`), `body_text`=VALUES(`body_text`);
INSERT INTO `homepage_sections` (`section_key`, `heading`, `subheading`, `body_text`, `cta_label`, `cta_link`, `display_order`, `is_active`) VALUES ('new_arrivals', 'New Arrivals', 'Fresh from our New Delhi kitchen.', 'Including seasonal editions and new flavours across our four ranges.', 'Explore New', '/shop', 4, 1) ON DUPLICATE KEY UPDATE `heading`=VALUES(`heading`), `subheading`=VALUES(`subheading`), `body_text`=VALUES(`body_text`);
INSERT INTO `homepage_sections` (`section_key`, `heading`, `subheading`, `body_text`, `cta_label`, `cta_link`, `display_order`, `is_active`) VALUES ('pancake_experience', 'Add milk. Shake. Pour.', 'The Floof™ Pancake Experience', 'Our pancake mixes are where Floof began, and they are built around one simple routine: add milk, shake, pour. There is no bowl to wash and no whisk needed.', 'Explore Pancakes & Bakes', '/category/pancakes-bakes', 5, 1) ON DUPLICATE KEY UPDATE `heading`=VALUES(`heading`), `subheading`=VALUES(`subheading`), `body_text`=VALUES(`body_text`);
INSERT INTO `homepage_sections` (`section_key`, `heading`, `subheading`, `body_text`, `cta_label`, `cta_link`, `display_order`, `is_active`) VALUES ('milkshake_collection', 'Your café shake, made at home.', 'Milkshake Mixes', 'Add our mix to chilled milk and you have a thick, flavourful shake in moments. Every mix comes in a 150 g pouch.', 'Explore Milkshake Mixes', '/category/milkshake-mixes', 6, 1) ON DUPLICATE KEY UPDATE `heading`=VALUES(`heading`), `subheading`=VALUES(`subheading`), `body_text`=VALUES(`body_text`);
INSERT INTO `homepage_sections` (`section_key`, `heading`, `subheading`, `body_text`, `cta_label`, `cta_link`, `display_order`, `is_active`) VALUES ('mocktail_collection', 'One sachet. One glass. Instant party.', 'Mocktail Mixes', 'Each sachet turns chilled water or soda into a bright, bar-style drink. Adult flavours inspired by classic cocktails alongside family favourites.', 'Explore Mocktail Mixes', '/category/mocktail-mixes', 7, 1) ON DUPLICATE KEY UPDATE `heading`=VALUES(`heading`), `subheading`=VALUES(`subheading`), `body_text`=VALUES(`body_text`);
INSERT INTO `homepage_sections` (`section_key`, `heading`, `subheading`, `body_text`, `cta_label`, `cta_link`, `display_order`, `is_active`) VALUES ('seasonings_collection', 'Shake it on. Level it up.', 'Snack Seasonings', 'The flavours you love on packaged snacks, ready to sprinkle over fries, popcorn, momos, wings, pakodas and pizza.', 'Explore Snack Seasonings', '/category/snack-seasonings', 8, 1) ON DUPLICATE KEY UPDATE `heading`=VALUES(`heading`), `subheading`=VALUES(`subheading`), `body_text`=VALUES(`body_text`);
INSERT INTO `homepage_sections` (`section_key`, `heading`, `subheading`, `body_text`, `cta_label`, `cta_link`, `display_order`, `is_active`) VALUES ('product_of_week', 'Product of the Week', 'Vanilla Cloud — Classic Vanilla Pancake Mix', 'Vanilla Cloud is the pancake everything else is measured against. Soft, fluffy, and good with anything.', 'View Vanilla Cloud', '/product/vanilla-cloud', 9, 1) ON DUPLICATE KEY UPDATE `heading`=VALUES(`heading`), `subheading`=VALUES(`subheading`), `body_text`=VALUES(`body_text`);
INSERT INTO `homepage_sections` (`section_key`, `heading`, `subheading`, `body_text`, `cta_label`, `cta_link`, `display_order`, `is_active`) VALUES ('brand_intro', 'About Primova Foods', 'The company behind Floof™.', 'Primova Foods is a food company based in New Delhi that makes flavour-forward products for young India. Everything starts with one question: is this as tasty as it can be?', 'Read Our Story', '/about', 10, 1) ON DUPLICATE KEY UPDATE `heading`=VALUES(`heading`), `subheading`=VALUES(`subheading`), `body_text`=VALUES(`body_text`);
INSERT INTO `homepage_sections` (`section_key`, `heading`, `subheading`, `body_text`, `cta_label`, `cta_link`, `display_order`, `is_active`) VALUES ('lifestyle_gallery', 'Made for Many Moments', 'From slow Sunday stacks to party pitchers.', 'Real Floof™ packaging and lifestyle shots from our studio archive.', 'View Full Gallery', '/shop', 11, 1) ON DUPLICATE KEY UPDATE `heading`=VALUES(`heading`), `subheading`=VALUES(`subheading`), `body_text`=VALUES(`body_text`);
INSERT INTO `homepage_sections` (`section_key`, `heading`, `subheading`, `body_text`, `cta_label`, `cta_link`, `display_order`, `is_active`) VALUES ('newsletter', 'Stay in the Loop', 'New flavours, seasonal drops & updates from Floof™.', 'Sign up to hear when summer drops, festive editions, and new flavours launch across India.', 'Subscribe', '#newsletter', 12, 1) ON DUPLICATE KEY UPDATE `heading`=VALUES(`heading`), `subheading`=VALUES(`subheading`), `body_text`=VALUES(`body_text`);

-- 10. CONTENT PAGES (ABOUT US, CONTACT US & POLICY DRAFTS)
INSERT INTO `content_pages` (`slug`, `title`, `subtitle`, `sections_json`, `status`, `client_approval_note`) VALUES
  ('about-us', 'About Primova Foods', 'The company behind Floof™.', '{"intro":{"heading":"About Primova Foods","lead":"The company behind Floof™.","body":"Primova Foods is a food company based in New Delhi that makes flavour-forward products for young India. Our consumer brand, **Floof™**, offers 28 products across four categories: pancake mixes, milkshake mixes, mocktail mixes and snack seasonings. You can order them from our website, and we deliver across India."},"ourStory":{"heading":"Our Story","paragraphs":["Primova Foods started with a simple observation. India had plenty of ready mixes and seasonings, but very few were as flavourful as we wanted them to be.","Our founder is a foodie at heart. After completing her studies, she set out to build an FMCG company of her own. It would be guided by a palate that understands what young Indians actually enjoy eating and drinking, and it would offer products that taste the way they should.","That idea became Floof™. We started with pancakes and made a few firm decisions early on. Our pancake mixes are made to be cooked with milk, because the water-based versions we tested didn''t taste good enough. Our recipes are egg-free, so they work in vegetarian homes. And nothing goes into a recipe unless it has a reason to be there.","From pancakes, the range grew into milkshakes, mocktails and seasonings, all made with the same focus on flavour."]},"ourProducts":{"heading":"Our Products","intro":"Floof''s range of 28 products covers four categories: pancake mixes, milkshake mixes, mocktail mixes and snack seasonings. Each one is designed to be quick to prepare and full of flavour, and every recipe is egg-free and suitable for vegetarians.","ranges":[{"heading":"Pancake Mixes and Starter Kit","paragraphs":["Our pancake mixes are where Floof™ began, and they are built around one simple routine: add milk, shake, pour. The **Pancake Starter Kit** pairs a reusable Floof™ shaker bottle with our pancake mix. Pour the mix into the shaker, add milk, close the lid and shake until the batter is smooth, then pour it straight onto a hot pan. There is no bowl to wash and no whisk needed.","Once you have the shaker, our **150 g Pancake Mix Pouches** are sold separately, so you can refill it whenever you like. Each pouch works just as well in a bowl if you prefer the traditional way.","Our mixes are made to be cooked with milk, and they also contain milk solids for a richer, creamier pancake. They come in four flavours. **Classic Vanilla** is a soft, fluffy pancake that goes with any topping. **Butterscotch** is warm, buttery and caramel-sweet. **Choconana** brings together chocolate and banana. **Nana Bread** tastes like banana bread, with brown sugar and a touch of cinnamon. For dessert, **Mug Life** makes a warm chocolate lava cake in a mug, in about a minute."]},{"heading":"Milkshake Mixes","paragraphs":["Our milkshake mixes bring café-style shakes into your kitchen. Add the mix to chilled milk, stir or shake it well, and your shake is ready. They come in **150 g pouches**, in classic flavours that include **chocolate**, **butterscotch** and **strawberry**."]},{"heading":"Mocktail Mixes","paragraphs":["Our mocktail mixes are powders that turn chilled water or soda into a bright, refreshing drink in moments. Each flavour works as an alcohol-free mocktail for everyone at the table, and doubles as a mixer for adults who want to make a cocktail.","The range brings together party favourites such as **mojito** and **lychee rose** with desi classics like **shikanji**. Our **Shikanji** and **Watermelon Mint** flavours are made with kids in mind, so the whole family can join in."]},{"heading":"Snack Seasonings","paragraphs":["Our seasonings bring bold, snack-counter flavour to food you make at home. Sprinkle them over fries, momos, wings and pakodas for an instant upgrade.","Flavours include **peri peri** for heat, **nacho cheese** for a cheesy kick, **sour cream and onion**, and our own **desi masala**. Our masala is made in a tangy, chatpata style, closer to chaat masala than to a tomato seasoning."]}]},"whatWeBelieveIn":{"heading":"What We Believe In","items":["**Flavour comes first.** Every product starts with one question: is this as tasty as it can be? If the answer is no, it doesn''t reach you.","**Honest ingredients.** We use ingredients that established food brands around the world rely on. No unnecessary additives, and nothing invented.","**Made for Indian kitchens.** Our recipes are egg-free, vegetarian-friendly and developed for Indian tastes.","**Easy and fun.** Good food shouldn''t take a lot of effort. We design our products to be simple to make and enjoyable to share."]},"whatSetsUsApart":{"heading":"What Sets Us Apart","items":["**Made for a younger palate.** Our products are built around the flavours young Indians love, not watered-down versions of them.","**A smarter pancake format.** Our shaker system means pancakes with no bowl, no whisk and no mess.","**One brand for many moments.** Breakfast, shakes, snacks and party drinks, all from one brand you can trust for flavour."]},"whereWeDeliver":{"heading":"Where We Deliver","body":"You can order Floof™ products from our website, with delivery anywhere in India. We''re starting our offline presence in Delhi and growing through India''s major cities and North India before expanding nationwide. Over time, you''ll also find us on online marketplaces, quick-delivery apps and in stores."},"vision":{"heading":"Our Vision","body":"To build a homegrown Indian food company whose brands young India reaches for whenever it wants food that is full of flavour and fun to make."},"mission":{"heading":"Our Mission","body":"To create food products that are rich in flavour, honest in their ingredients and easy to enjoy, starting with Floof™."},"ctaText":"Have a question, an idea or a business proposal? Get in touch with us."}', 'published', 'Approved client copy (Nov 17, 2026)'),
  ('contact-us', 'Contact Us', 'Customer Care, Business Enquiries & Grievance Officer', '{"heading":"Contact Us","intro":"Have a question about a Floof™ product, a flavour you''d love us to make, or a business idea you''d like to discuss? We''d love to hear from you.","email":"primovafoods@gmail.com","phone":"+91 70422 37770","address":"7/15 Roop Nagar, Delhi 110007, India","customerCare":{"heading":"Customer Care","paragraphs":["For help with orders, deliveries, returns or using our products, email us at **primovafoods@gmail.com** or call **+91 70422 37770**.","Please include your order ID so we can help you faster. If you''re writing about a problem with a product, please add a photo of the pack showing the batch number and best-before date."]},"productQuestions":{"heading":"Product Questions and Feedback","body":"Want to know about ingredients, allergens, storage or how to get the fluffiest pancake? Just ask. We welcome every kind of feedback too, whether it''s a flavour you loved, something we could do better or a new flavour you''d like to see."},"businessEnquiries":{"heading":"Business Enquiries","intro":"We''re open to working with partners who share our focus on flavour and quality. If any of the following describes you, we''d be glad to hear from you.","cards":[{"heading":"Retailers and Distributors","body":"We''re growing in Delhi, India''s major cities and North India. If you run a shop, supermarket or retail chain, or distribute food and drink brands in these regions or beyond, tell us about your business, your area and the categories you handle."},{"heading":"Cafés, Restaurants and Bars","body":"We''d like to hear from cafés, restaurants, bars, cloud kitchens and caterers interested in using our pancake, milkshake and mocktail mixes or our seasonings."},{"heading":"Corporate Gifting and Bulk Orders","body":"Looking for festive hampers, event giveaways or team gifts? We can help with bulk orders and gifting."},{"heading":"Collaborations, Creators and Media","body":"Content creators, event organisers, other brands and the press are welcome to reach out with ideas, proposals and media enquiries."},{"heading":"Careers","body":"If you''d like to help build Primova Foods and Floof™, send us your CV and a short note about the role you''re interested in."}],"footerNote":"For all business enquiries, write to **primovafoods@gmail.com**. Please include your name, company name, city and a short description of your enquiry."},"grievanceOfficer":{"heading":"Grievance Officer","intro":"If you have a complaint about a product, an order or our website, you can write to our Grievance Officer.","name":"Priyanshi Garg","designation":"Founder and Grievance Officer","email":"primovafoods@gmail.com","phone":"+91 70422 37770","sla":"We will acknowledge your complaint within 48 hours, send you a copy of your complaint as we have recorded it, and give you a ticket number so you can track its status. We will resolve your complaint within one month of receiving it."},"businessInfo":{"legalName":"M/s Primova Foods","brand":"Floof™","address":"7/15 Roop Nagar, Delhi 110007, India","website":"primovafoods.com","email":"primovafoods@gmail.com","phone":"+91 70422 37770","closing":"**Whether you''re a Floof™ fan or a future partner, we''re glad you''re here. Write to us and let''s talk.**"}}', 'published', 'Approved client copy (Nov 17, 2026)'),
  ('shipping-policy', 'Shipping Policy', 'Draft template — awaiting final legal policy from M/s Primova Foods', '{"draftNotice":"This Shipping Policy page is in draft status. Final wording is still to be supplied by M/s Primova Foods and will be published once approved in the CMS.","blocks":[]}', 'draft', 'Pending final legal wording from client'),
  ('returns-refunds', 'Returns & Refunds', 'Draft template — awaiting final legal policy from M/s Primova Foods', '{"draftNotice":"This Returns & Refunds policy page is in draft status. Final wording is still to be supplied by M/s Primova Foods and will be published once approved in the CMS.","blocks":[]}', 'draft', 'Pending final legal wording from client'),
  ('privacy-policy', 'Privacy Policy', 'Draft template — awaiting final legal policy from M/s Primova Foods', '{"draftNotice":"This Privacy Policy page is in draft status. Final wording is still to be supplied by M/s Primova Foods and will be published once approved in the CMS.","blocks":[]}', 'draft', 'Pending final legal wording from client'),
  ('terms-of-use', 'Terms of Use', 'Draft template — awaiting final legal policy from M/s Primova Foods', '{"draftNotice":"This Terms of Use page is in draft status. Final wording is still to be supplied by M/s Primova Foods and will be published once approved in the CMS.","blocks":[]}', 'draft', 'Pending final legal wording from client')
ON DUPLICATE KEY UPDATE `sections_json`=VALUES(`sections_json`), `status`=VALUES(`status`);

-- 11. SITE SETTINGS
INSERT INTO `site_settings` (`setting_key`, `setting_value`, `setting_group`) VALUES ('store_name', 'Floof™ by M/s Primova Foods', 'brand') ON DUPLICATE KEY UPDATE `setting_value`=VALUES(`setting_value`);
INSERT INTO `site_settings` (`setting_key`, `setting_value`, `setting_group`) VALUES ('legal_entity', 'M/s Primova Foods', 'brand') ON DUPLICATE KEY UPDATE `setting_value`=VALUES(`setting_value`);
INSERT INTO `site_settings` (`setting_key`, `setting_value`, `setting_group`) VALUES ('brand_name', 'Floof™', 'brand') ON DUPLICATE KEY UPDATE `setting_value`=VALUES(`setting_value`);
INSERT INTO `site_settings` (`setting_key`, `setting_value`, `setting_group`) VALUES ('currency', 'INR', 'commerce') ON DUPLICATE KEY UPDATE `setting_value`=VALUES(`setting_value`);
INSERT INTO `site_settings` (`setting_key`, `setting_value`, `setting_group`) VALUES ('currency_symbol', '₹', 'commerce') ON DUPLICATE KEY UPDATE `setting_value`=VALUES(`setting_value`);
INSERT INTO `site_settings` (`setting_key`, `setting_value`, `setting_group`) VALUES ('payment_gateway_mode', 'coming_soon', 'payments') ON DUPLICATE KEY UPDATE `setting_value`=VALUES(`setting_value`);
INSERT INTO `site_settings` (`setting_key`, `setting_value`, `setting_group`) VALUES ('payment_coming_soon_title', 'Online Payments Coming Soon', 'payments') ON DUPLICATE KEY UPDATE `setting_value`=VALUES(`setting_value`);
INSERT INTO `site_settings` (`setting_key`, `setting_value`, `setting_group`) VALUES ('payment_coming_soon_message', 'Online payment processing is currently being finalized by M/s Primova Foods. You can save your order request or contact us for assistance.', 'payments') ON DUPLICATE KEY UPDATE `setting_value`=VALUES(`setting_value`);
INSERT INTO `site_settings` (`setting_key`, `setting_value`, `setting_group`) VALUES ('footer_line_1', 'Floof™ is a brand of M/s Primova Foods.', 'footer') ON DUPLICATE KEY UPDATE `setting_value`=VALUES(`setting_value`);
INSERT INTO `site_settings` (`setting_key`, `setting_value`, `setting_group`) VALUES ('footer_address', '7/15 Roop Nagar, Delhi 110007, India', 'footer') ON DUPLICATE KEY UPDATE `setting_value`=VALUES(`setting_value`);
INSERT INTO `site_settings` (`setting_key`, `setting_value`, `setting_group`) VALUES ('footer_customer_care_email', 'primovafoods@gmail.com', 'footer') ON DUPLICATE KEY UPDATE `setting_value`=VALUES(`setting_value`);
INSERT INTO `site_settings` (`setting_key`, `setting_value`, `setting_group`) VALUES ('footer_customer_care_phone', '+91 70422 37770', 'footer') ON DUPLICATE KEY UPDATE `setting_value`=VALUES(`setting_value`);
INSERT INTO `site_settings` (`setting_key`, `setting_value`, `setting_group`) VALUES ('footer_grievance_officer', 'Priyanshi Garg, Founder', 'footer') ON DUPLICATE KEY UPDATE `setting_value`=VALUES(`setting_value`);
INSERT INTO `site_settings` (`setting_key`, `setting_value`, `setting_group`) VALUES ('footer_copyright', '© 2027 M/s Primova Foods. All rights reserved.', 'footer') ON DUPLICATE KEY UPDATE `setting_value`=VALUES(`setting_value`);
INSERT INTO `site_settings` (`setting_key`, `setting_value`, `setting_group`) VALUES ('enquiry_recipient_email', 'primovafoods@gmail.com', 'contact') ON DUPLICATE KEY UPDATE `setting_value`=VALUES(`setting_value`);
INSERT INTO `site_settings` (`setting_key`, `setting_value`, `setting_group`) VALUES ('social_instagram', '', 'social') ON DUPLICATE KEY UPDATE `setting_value`=VALUES(`setting_value`);
INSERT INTO `site_settings` (`setting_key`, `setting_value`, `setting_group`) VALUES ('social_youtube', '', 'social') ON DUPLICATE KEY UPDATE `setting_value`=VALUES(`setting_value`);

-- 12. ADMIN NOTIFICATIONS
INSERT INTO `notifications` (`title`, `message`, `category`, `link`, `is_read`) VALUES ('Catalogue Import Review Ready', '28 Floof™ products imported (25 published showcase, 3 proposed seasoning names in draft). Prices and legal label fields await final printed pack details.', 'system', '/admin/products', 0);

SET FOREIGN_KEY_CHECKS = 1;

-- ==============================================================================
-- FLOOF(TM) BY M/S PRIMOVA FOODS — MIGRATION 002 (NON-DESTRUCTIVE CMS UPGRADE)
-- Preserves all existing tables, customers, products, variants, images, & orders.
-- Adds CMS data for interactive timeline, numbered benefits, wholesale block,
-- reviews carousel config, multi-message marquee ticker, preloader, & social links.
-- ==============================================================================

SET NAMES utf8mb4;

-- 1. Ensure Hero Banner points to the real Vanilla Cloud pouch photography (fixing earlier collection fallback)
UPDATE `homepage_banners`
SET
  `title` = 'BIG FLAVOUR. ZERO FUSS.',
  `subtitle` = 'Floof™ offers 28 products across four categories: pancake mixes, milkshake mixes, mocktail mixes and snack seasonings. Every recipe is egg-free and suitable for vegetarians.',
  `cta_label` = 'Shop All Floof™',
  `cta_link` = '/shop',
  `image_url` = '/images/floof/pancakes-bakes/vanilla-cloud-pancake-mix-pouch-5.png',
  `is_active` = 1
WHERE `id` = 2 AND `placement` = 'hero';

UPDATE `homepage_banners`
SET `cta_link` = '/category/pancakes-bakes'
WHERE `cta_link` = '/category/pancakes-and-bakes';

-- 2. Add & upgrade editable Homepage Sections (Timeline, Benefits, Wholesale, Reviews, Spotlight)
INSERT INTO `homepage_sections` (`section_key`, `heading`, `subheading`, `body_text`, `cta_label`, `cta_link`, `config_json`, `display_order`, `is_active`) VALUES
(
  'brand_story_timeline',
  'HOW WE MAKE IT FUN',
  'FOUR ACTS OF FLOOF™ CRAFT',
  'From a foodie idea in New Delhi to 28 flavour-first kitchen staples built for Indian homes.',
  'Read Primova Story',
  '/about',
  JSON_ARRAY(
    JSON_OBJECT(
      'id', 'act-01',
      'stepNumber', 'ACT 01',
      'label', 'THE SPARK • NEW DELHI',
      'title', 'BUILT AROUND FLAVOUR FIRST',
      'subtitle', 'M/s Primova Foods Origin',
      'description', 'Primova Foods started with a simple observation: India had plenty of ready mixes and seasonings, but very few tasted the way young India actually wanted. Every Floof™ recipe is egg-free, 100% vegetarian, and built to taste richer—never watered down.',
      'imageUrl', '/images/floof/lifestyle/vanilla-cloud-pancake-delight-10.png',
      'highlights', JSON_ARRAY('100% Vegetarian', 'Made in New Delhi', 'Zero Fake Health Claims')
    ),
    JSON_OBJECT(
      'id', 'act-02',
      'stepNumber', 'ACT 02',
      'label', 'ADD MILK. SHAKE. POUR.',
      'title', 'THE ZERO-BOWL PANCAKE RITUAL',
      'subtitle', 'Pancakes & Mug Cake',
      'description', 'We tested water-based pancake mixes and chose milk-crafted recipes instead for a buttery café finish. Pour a 150 g pouch into the reusable Floof™ shaker, add milk to the line, shake until smooth, and pour straight onto the pan.',
      'imageUrl', '/images/floof/pancakes-bakes/floof-choconana-pancake-mix-pouch-20.png',
      'highlights', JSON_ARRAY('No Mixing Bowl Needed', 'Egg-Free Recipes', '4 Flavours + Mug Life')
    ),
    JSON_OBJECT(
      'id', 'act-03',
      'stepNumber', 'ACT 03',
      'label', 'CHILLED SHAKES & PARTY MOCKTAILS',
      'title', 'CAFÉ SHAKES & ONE-SACHET MOCKTAILS',
      'subtitle', '8 Milkshakes + 8 Mocktails',
      'description', 'Stir rich 150 g milkshake mixes into chilled milk—or tear open single-serve mocktail sachets for mojitos, lychee rose, shikanji, jaljeera, and aam panna. Adult mocktail flavours double as cocktail mixers while desi drops delight the whole table.',
      'imageUrl', '/images/floof/brand-campaigns/floof-mocktail-mix-collection.png',
      'highlights', JSON_ARRAY('150 g Shake Pouches', '14 g Tear & Stir Sachets', 'Summer & Festive Editions')
    ),
    JSON_OBJECT(
      'id', 'act-04',
      'stepNumber', 'ACT 04',
      'label', 'SHAKE IT ON. LEVEL IT UP.',
      'title', 'SNACK SEASONINGS FOR REAL KITCHENS',
      'subtitle', 'Sprinkle-Top Seasoning Jars',
      'description', 'Take fries, popcorn, momos, pakodas, roasted nuts, and homemade slices from plain to unforgettable. Crafted around real Indian snack cravings—tangy Chatpata Masala, smoky Peri Peri, and Nacho Cheese.',
      'imageUrl', '/images/floof/lifestyle/floof-chatpata-masala-snack-magic-3.png',
      'highlights', JSON_ARRAY('Sprinkle Over Hot Snacks', 'Tangy Desi & Bar Styles', 'Pan-India Delivery')
    )
  ),
  5,
  1
),
(
  'brand_benefits',
  'WHY FLOOF™ HITS DIFFERENT',
  'WHAT WE BELIEVE IN',
  'Built honestly around taste, vegetarian Indian kitchens, and zero kitchen fuss.',
  'About Primova Foods',
  '/about',
  JSON_ARRAY(
    JSON_OBJECT(
      'number', '01',
      'title', 'FLAVOUR COMES FIRST',
      'description', 'Every product begins with one question: is this genuinely delicious? From real cocoa & banana to tangy chaat spice, nothing ships unless the taste stands out.',
      'accentColor', '#F8C324'
    ),
    JSON_OBJECT(
      'number', '02',
      'title', 'ZERO BOWL PANCAKE FORMAT',
      'description', 'Our reusable shaker bottle lets you add milk, shake batter smooth, and pour straight onto the pan—no mixing bowls, no whisks, almost zero washing up.',
      'accentColor', '#F4B9B1'
    ),
    JSON_OBJECT(
      'number', '03',
      'title', '100% VEGETARIAN & EGG-FREE',
      'description', 'Developed specifically for Indian home kitchens so families, kids, and vegetarians never have to double-check recipes.',
      'accentColor', '#8ED1B2'
    ),
    JSON_OBJECT(
      'number', '04',
      'title', 'TRANSPARENT LABEL POLICY',
      'description', 'Zero invented nutrition tables, ingredients, or FSSAI numbers. Mandatory legal label details are published strictly from verified final printed packaging.',
      'accentColor', '#D6B4DF'
    )
  ),
  7,
  1
),
(
  'wholesale_banner',
  'STOCK FLOOF™ IN YOUR STORE, CAFÉ OR BAR',
  'WHOLESALE & BUSINESS ENQUIRIES',
  'Starting in Delhi and expanding across India—partner with M/s Primova Foods for retail shelves, café beverage programs, mocktail mixers, or corporate gifting.',
  'Send Business Enquiry',
  '#wholesale',
  NULL,
  9,
  1
),
(
  'reviews_spotlight',
  'PATRON WORD ON THE PANTRY',
  'VERIFIED CUSTOMER REVIEWS',
  'Freshly launched from our New Delhi kitchen. Real moderated customer reviews appear automatically as patrons share feedback on verified orders.',
  'Leave a Product Review',
  '/shop',
  NULL,
  10,
  1
)
ON DUPLICATE KEY UPDATE
  `heading` = VALUES(`heading`),
  `subheading` = VALUES(`subheading`),
  `body_text` = VALUES(`body_text`),
  `config_json` = COALESCE(`config_json`, VALUES(`config_json`));

-- Normalize pancake_experience link to match category slug pancakes-bakes
UPDATE `homepage_sections`
SET `cta_link` = '/category/pancakes-bakes'
WHERE `section_key` = 'pancake_experience';

-- 3. Add CMS-controlled Preloader, Multi-Message Ticker & Social settings cleanly
INSERT INTO `site_settings` (`setting_key`, `setting_value`, `setting_group`) VALUES
  ('announcement_active', '1', 'cms'),
  ('announcement_messages_json', '["★ FLOOF™ BY M/S PRIMOVA FOODS","BIG FLAVOUR. ZERO FUSS.","100% VEGETARIAN • EGG-FREE PANCAKE MIXES","ADD MILK. SHAKE. POUR. FLIP.","8 MILKSHAKES • 8 MOCKTAILS • BOLD SEASONINGS","PAN-INDIA DELIVERY • ONLINE PAYMENTS COMING SOON"]', 'cms'),
  ('preloader_enabled', '1', 'cms'),
  ('preloader_tagline', 'BIG FLAVOUR. ZERO FUSS.', 'cms'),
  ('brand_logo_url', '', 'brand'),
  ('social_facebook', '', 'social'),
  ('newsletter_heading', 'First in line for Floof™ drops', 'newsletter'),
  ('newsletter_subheading', 'Get notified when final MRP pricing goes live, seasonal editions return, and new flavours launch across India.', 'newsletter')
ON DUPLICATE KEY UPDATE
  `setting_group` = VALUES(`setting_group`);

-- 4. Dummy trial pricing & inventory + "Soon You Will Be Able To Buy" payment copy
UPDATE `product_variants` SET `price_paise` = 27900, `mrp_paise` = 32500, `unit_sale_price_display` = '₹186.00 per 100 g (Dummy Preview Rate)', `is_active` = 1 WHERE `id` = 1;
UPDATE `product_variants` SET `price_paise` = 28900, `mrp_paise` = 32900, `unit_sale_price_display` = '₹192.67 per 100 g (Dummy Preview Rate)', `is_active` = 1 WHERE `id` = 2;
UPDATE `product_variants` SET `price_paise` = 29900, `mrp_paise` = 34900, `unit_sale_price_display` = '₹199.33 per 100 g (Dummy Preview Rate)', `is_active` = 1 WHERE `id` = 3;
UPDATE `product_variants` SET `price_paise` = 54900, `mrp_paise` = 64900, `unit_sale_price_display` = 'Starter Kit Bundle (Dummy Preview Rate)', `is_active` = 1 WHERE `id` = 5;
UPDATE `product_variants` SET `price_paise` = 24900, `mrp_paise` = 29900, `unit_sale_price_display` = '₹166.00 per 100 g (Dummy Preview Rate)', `is_active` = 1 WHERE `id` = 8;
UPDATE `product_variants` SET `price_paise` = 24900, `mrp_paise` = 29900, `unit_sale_price_display` = '₹166.00 per 100 g (Dummy Preview Rate)', `is_active` = 1 WHERE `id` = 11;
UPDATE `product_variants` SET `price_paise` = 19900, `mrp_paise` = 24900, `unit_sale_price_display` = '₹24.88 per sachet (Dummy Preview Rate)', `is_active` = 1 WHERE `id` = 16;
UPDATE `product_variants` SET `price_paise` = 19900, `mrp_paise` = 24900, `unit_sale_price_display` = '₹24.88 per sachet (Dummy Preview Rate)', `is_active` = 1 WHERE `id` = 18;
UPDATE `product_variants` SET `price_paise` = 18900, `mrp_paise` = 22900, `unit_sale_price_display` = '₹23.63 per sachet (Dummy Preview Rate)', `is_active` = 1 WHERE `id` = 20;
UPDATE `product_variants` SET `price_paise` = 17900, `mrp_paise` = 21900, `unit_sale_price_display` = '₹223.75 per 100 g (Dummy Preview Rate)', `is_active` = 1 WHERE `id` = 25;
UPDATE `product_variants` SET `price_paise` = 18900, `mrp_paise` = 22900, `unit_sale_price_display` = '₹236.25 per 100 g (Dummy Preview Rate)', `is_active` = 1 WHERE `id` = 26;

INSERT INTO `inventory` (`variant_id`, `stock_on_hand`, `stock_reserved`, `low_stock_threshold`, `warehouse_location`) VALUES
  (1, 20, 0, 10, 'New Delhi Hub'),
  (2, 20, 0, 10, 'New Delhi Hub'),
  (3, 20, 0, 10, 'New Delhi Hub'),
  (5, 18, 0, 5,  'New Delhi Hub'),
  (8, 25, 0, 10, 'New Delhi Hub'),
  (11, 22, 0, 10, 'New Delhi Hub'),
  (16, 30, 0, 10, 'New Delhi Hub'),
  (18, 25, 0, 10, 'New Delhi Hub'),
  (20, 25, 0, 10, 'New Delhi Hub'),
  (25, 25, 0, 10, 'New Delhi Hub'),
  (26, 25, 0, 10, 'New Delhi Hub')
ON DUPLICATE KEY UPDATE
  `stock_on_hand` = GREATEST(`stock_on_hand`, VALUES(`stock_on_hand`));

INSERT INTO `site_settings` (`setting_key`, `setting_value`, `setting_group`) VALUES
  ('payment_coming_soon_title', 'Soon You Will Be Able To Buy', 'payments'),
  ('payment_coming_soon_message', 'Online checkout for Floof™ by M/s Primova Foods is launching shortly. Soon you will be able to buy directly online! No card or UPI charges are processed right now.', 'payments')
ON DUPLICATE KEY UPDATE
  `setting_value` = VALUES(`setting_value`);

-- Migration 004: Rebrand all visible storefront, catalogue, CMS and settings copy from Floof(TM) to Primova Foods
-- Preserves asset paths (/images/floof/...) and SKUs while renaming all customer-facing copy to Primova Foods.

SET NAMES utf8mb4;

-- 1. Brand record
UPDATE `brands`
SET
  `name` = 'Primova Foods',
  `slug` = 'primova-foods',
  `legal_entity` = 'M/s Primova Foods',
  `description` = 'Primova Foods is a food company based in New Delhi that makes flavour-forward products for young India. M/s Primova Foods offers 28 products across four categories: pancake mixes, milkshake mixes, mocktail mixes and snack seasonings.'
WHERE `id` = 1;

-- 2. Site Settings
INSERT INTO `site_settings` (`setting_key`, `setting_value`, `setting_group`) VALUES
  ('brand_name', 'Primova Foods', 'brand'),
  ('store_name', 'M/s Primova Foods', 'brand'),
  ('legal_entity', 'M/s Primova Foods', 'brand'),
  ('footer_line_1', 'Primova Foods — M/s Primova Foods, New Delhi.', 'footer'),
  ('newsletter_heading', 'First in line for Primova Foods drops', 'newsletter'),
  ('announcement_messages_json', '["★ M/S PRIMOVA FOODS","BIG FLAVOUR. ZERO FUSS.","100% VEGETARIAN • EGG-FREE PANCAKE MIXES","ADD MILK. SHAKE. POUR. FLIP.","8 MILKSHAKES • 8 MOCKTAILS • BOLD SEASONINGS","PAN-INDIA DELIVERY • SOON YOU WILL BE ABLE TO BUY"]', 'cms'),
  ('payment_coming_soon_title', 'Soon You Will Be Able To Buy', 'payments'),
  ('payment_coming_soon_message', 'Online checkout for M/s Primova Foods is launching shortly. Soon you will be able to buy directly online! No card or UPI charges are processed right now.', 'payments')
ON DUPLICATE KEY UPDATE
  `setting_value` = VALUES(`setting_value`);

-- 3. Categories
UPDATE `categories`
SET
  `description` = REPLACE(REPLACE(REPLACE(`description`, 'Floof™', 'Primova Foods'), 'Floof shaker', 'Primova Foods shaker'), 'Floof', 'Primova Foods'),
  `promo_copy`  = REPLACE(REPLACE(`promo_copy`, 'Floof™', 'Primova Foods'), 'Floof', 'Primova Foods');

-- 4. Products text columns (keep slugs, SKU prefixes & images untouched)
UPDATE `products`
SET
  `plain_name`             = REPLACE(REPLACE(`plain_name`, 'Floof™', 'Primova Foods'), 'Floof', 'Primova Foods'),
  `tagline`                = REPLACE(REPLACE(`tagline`, 'Floof™', 'Primova Foods'), 'Floof', 'Primova Foods'),
  `description_paragraphs` = REPLACE(REPLACE(REPLACE(`description_paragraphs`, 'Floof™', 'Primova Foods'), 'Floof''s', 'Primova Foods'''), 'Floof', 'Primova Foods'),
  `how_to_make_steps`      = REPLACE(REPLACE(`how_to_make_steps`, 'Floof™', 'Primova Foods'), 'Floof', 'Primova Foods'),
  `how_to_make_note`       = REPLACE(REPLACE(`how_to_make_note`, 'Floof™', 'Primova Foods'), 'Floof', 'Primova Foods'),
  `key_facts_summary`      = REPLACE(REPLACE(`key_facts_summary`, 'Floof™', 'Primova Foods'), 'Floof', 'Primova Foods');

-- 5. Product variants & labels
UPDATE `product_variants`
SET
  `title`               = REPLACE(REPLACE(`title`, 'Floof™', 'Primova Foods'), 'Floof', 'Primova Foods'),
  `pack_size_label`     = REPLACE(REPLACE(`pack_size_label`, 'Floof™', 'Primova Foods'), 'Floof', 'Primova Foods'),
  `edition_description` = REPLACE(REPLACE(`edition_description`, 'Floof™', 'Primova Foods'), 'Floof', 'Primova Foods');

-- 6. Homepage banners & sections
UPDATE `homepage_banners`
SET
  `title`    = REPLACE(REPLACE(REPLACE(`title`, 'Floof™ by M/s Primova Foods', 'M/s Primova Foods'), 'Floof™', 'Primova Foods'), 'Online Payments Coming Soon', 'Soon You Will Be Able To Buy'),
  `subtitle` = REPLACE(REPLACE(REPLACE(`subtitle`, 'Floof™', 'Primova Foods'), 'FLOOF™', 'PRIMOVA FOODS'), 'Floof', 'Primova Foods'),
  `cta_label`= REPLACE(REPLACE(`cta_label`, 'Floof™', 'Primova Foods'), 'FLOOF™', 'PRIMOVA FOODS');

UPDATE `homepage_sections`
SET
  `heading`     = REPLACE(REPLACE(REPLACE(`heading`, 'FLOOF™', 'PRIMOVA FOODS'), 'Floof™', 'Primova Foods'), 'Floof', 'Primova Foods'),
  `subheading`  = REPLACE(REPLACE(REPLACE(`subheading`, 'FLOOF™', 'PRIMOVA FOODS'), 'Floof™', 'Primova Foods'), 'The company behind Primova Foods.', 'Big flavour, zero fuss — made in New Delhi.'),
  `body_text`   = REPLACE(REPLACE(REPLACE(`body_text`, 'FLOOF™', 'PRIMOVA FOODS'), 'Floof™', 'Primova Foods'), 'Floof', 'Primova Foods'),
  `config_json` = REPLACE(REPLACE(REPLACE(`config_json`, 'FLOOF™', 'PRIMOVA FOODS'), 'Floof™', 'Primova Foods'), 'Floof ', 'Primova Foods ');

-- 7. Gallery titles & captions (preserve image_url!)
UPDATE `gallery_images`
SET
  `title`   = REPLACE(REPLACE(`title`, 'Floof™', 'Primova Foods'), 'Floof', 'Primova Foods'),
  `caption` = REPLACE(REPLACE(`caption`, 'Floof™', 'Primova Foods'), 'Floof', 'Primova Foods');

-- 8. Content Pages (About Us, Contact Us & Policies)
UPDATE `content_pages`
SET
  `subtitle`      = REPLACE(REPLACE(`subtitle`, 'The company behind Floof™.', 'Flavour-forward food products crafted in New Delhi.'), 'Floof™', 'Primova Foods'),
  `sections_json` = REPLACE(
                      REPLACE(
                        REPLACE(
                          REPLACE(
                            REPLACE(
                              REPLACE(`sections_json`, 'Our consumer brand, **Floof™**, offers', '**Primova Foods** offers'),
                              'That idea became Floof™.', 'That became the vision behind Primova Foods.'
                            ),
                            'starting with Floof™.', 'crafted in our New Delhi kitchen.'
                          ),
                          'Primova Foods and Floof™', 'Primova Foods'
                        ),
                        'Floof™', 'Primova Foods'
                      ),
                      'Floof''s', 'Primova Foods'''
                    );
UPDATE `content_pages`
SET `sections_json` = REPLACE(`sections_json`, '"brand":"Primova Foods"', '"brand":"Primova Foods"');
UPDATE `content_pages`
SET `sections_json` = REPLACE(REPLACE(`sections_json`, 'The company behind Primova Foods.', 'Flavour-forward food products crafted in New Delhi.'), 'Floof', 'Primova Foods');

-- 9. Notifications
UPDATE `notifications`
SET `message` = REPLACE(REPLACE(`message`, 'Floof™', 'Primova Foods'), 'Floof', 'Primova Foods');

-- Migration 005: Capitalize PRIMOVA across all visible storefront, catalogue, CMS and settings text
-- Also removes dummy MRP discount spreads (aligns mrp_paise = price_paise on priced trial variants).

SET NAMES utf8mb4;

-- 1. Brand record
UPDATE `brands`
SET
  `name` = REPLACE(`name`, 'Primova', 'PRIMOVA'),
  `legal_entity` = REPLACE(`legal_entity`, 'Primova', 'PRIMOVA'),
  `description` = REPLACE(`description`, 'Primova', 'PRIMOVA')
WHERE `id` = 1;

-- 2. Site Settings (REPLACE is case-sensitive, so lowercase emails primovafoods@gmail.com remain untouched)
UPDATE `site_settings`
SET `setting_value` = REPLACE(`setting_value`, 'Primova', 'PRIMOVA')
WHERE `setting_value` LIKE BINARY '%Primova%';

-- 3. Categories, Products, Variants, Gallery, Banners, Sections, Content Pages & Notifications
UPDATE `categories`
SET
  `description` = REPLACE(`description`, 'Primova', 'PRIMOVA'),
  `promo_copy`  = REPLACE(`promo_copy`, 'Primova', 'PRIMOVA');

UPDATE `products`
SET
  `plain_name`             = REPLACE(`plain_name`, 'Primova', 'PRIMOVA'),
  `tagline`                = REPLACE(`tagline`, 'Primova', 'PRIMOVA'),
  `description_paragraphs` = REPLACE(`description_paragraphs`, 'Primova', 'PRIMOVA'),
  `how_to_make_steps`      = REPLACE(`how_to_make_steps`, 'Primova', 'PRIMOVA'),
  `how_to_make_note`       = REPLACE(`how_to_make_note`, 'Primova', 'PRIMOVA'),
  `key_facts_summary`      = REPLACE(`key_facts_summary`, 'Primova', 'PRIMOVA');

UPDATE `product_variants`
SET
  `title`               = REPLACE(`title`, 'Primova', 'PRIMOVA'),
  `pack_size_label`     = REPLACE(`pack_size_label`, 'Primova', 'PRIMOVA'),
  `edition_description` = REPLACE(`edition_description`, 'Primova', 'PRIMOVA');

-- Remove discount spread by aligning MRP to selling price on priced preview variants
UPDATE `product_variants`
SET `mrp_paise` = `price_paise`
WHERE `price_paise` IS NOT NULL AND `mrp_paise` IS NOT NULL AND `mrp_paise` > `price_paise`;

UPDATE `product_labels`
SET `consumer_care_details` = REPLACE(`consumer_care_details`, 'Primova', 'PRIMOVA');

UPDATE `homepage_banners`
SET
  `title`     = REPLACE(`title`, 'Primova', 'PRIMOVA'),
  `subtitle`  = REPLACE(`subtitle`, 'Primova', 'PRIMOVA'),
  `cta_label` = REPLACE(`cta_label`, 'Primova', 'PRIMOVA');

UPDATE `homepage_sections`
SET
  `heading`     = REPLACE(`heading`, 'Primova', 'PRIMOVA'),
  `subheading`  = REPLACE(`subheading`, 'Primova', 'PRIMOVA'),
  `body_text`   = REPLACE(`body_text`, 'Primova', 'PRIMOVA'),
  `cta_label`   = REPLACE(`cta_label`, 'Primova', 'PRIMOVA'),
  `config_json` = REPLACE(`config_json`, 'Primova', 'PRIMOVA');

UPDATE `gallery_images`
SET
  `title`   = REPLACE(`title`, 'Primova', 'PRIMOVA'),
  `caption` = REPLACE(`caption`, 'Primova', 'PRIMOVA');

UPDATE `content_pages`
SET
  `title`         = REPLACE(`title`, 'Primova', 'PRIMOVA'),
  `subtitle`      = REPLACE(`subtitle`, 'Primova', 'PRIMOVA'),
  `sections_json` = REPLACE(`sections_json`, 'Primova', 'PRIMOVA');

UPDATE `notifications`
SET
  `title`   = REPLACE(`title`, 'Primova', 'PRIMOVA'),
  `message` = REPLACE(`message`, 'Primova', 'PRIMOVA');
