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
