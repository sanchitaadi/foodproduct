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
