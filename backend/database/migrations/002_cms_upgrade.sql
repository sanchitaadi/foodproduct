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
