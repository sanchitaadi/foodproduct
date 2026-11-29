/**
 * Static Route Parameter Registry for Next.js `output: 'export'`
 * Reflects the 4 approved categories and 28 reconciled SKUs in backend/database/seeders/001_floof_seed.sql.
 * Actual storefront content, copy, prices, stock, and CMS edits always load live from the PHP/MySQL API.
 */

export const STATIC_CATEGORY_SLUGS = [
  "pancakes-bakes",
  "milkshake-mixes",
  "mocktail-mixes",
  "snack-seasonings",
] as const;

export const STATIC_PRODUCT_SLUGS = [
  "vanilla-cloud",
  "golden-hour-pancake",
  "choconana",
  "nana-bread",
  "starter-shaker-kit",
  "mug-life",
  "cocoa-loco",
  "golden-hour-milkshake",
  "berry-much",
  "brew-ha-ha",
  "gulabo",
  "aam-jam",
  "pine-and-dandy",
  "saffron-swag",
  "mint-condition",
  "lime-light",
  "cosmic-crush",
  "rose-tinted",
  "shikanji-shake-up",
  "melon-drama",
  "jeera-jolt",
  "kairi-kraze",
  "cheddar-chaos",
  "chatpata-dust",
  "peri-party",
  "smoke-show",
  "dip-trip",
  "slice-spice",
] as const;
