-- Migration 003: Client-approved dummy trial rates + stock across flagship Floof(TM) by Primova Foods SKUs
-- Also cleans leftover seeded demo email domain and sets checkout "Soon You Will Be Able To Buy" banner copy.

SET NAMES utf8mb4;

-- Clean any leftover non-Primova seeded user email
UPDATE `users`
SET `email` = 'aadi@primovafoods.in'
WHERE `id` = 6 AND `email` = 'aadi@peachyplate.in';

-- Populate realistic dummy INR pricing (paise) and MRP across all 4 categories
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

-- Ensure healthy stock for trial cart / checkout testing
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

-- Sync site_settings checkout payment notice copy for Primova Foods
INSERT INTO `site_settings` (`setting_key`, `setting_value`, `setting_group`) VALUES
  ('payment_coming_soon_title', 'Soon You Will Be Able To Buy', 'payments'),
  ('payment_coming_soon_message', 'Online checkout for Floof™ by M/s Primova Foods is launching shortly. Soon you will be able to buy directly online! No card or UPI charges are processed right now.', 'payments')
ON DUPLICATE KEY UPDATE
  `setting_value` = VALUES(`setting_value`),
  `setting_group` = VALUES(`setting_group`);
