export type NameStatus = "approved" | "proposed";
export type PublishStatus = "published" | "draft" | "archived";
export type VerificationStatus = "pending_final_label" | "verified";

export interface Category {
  id: number;
  name: string;
  slug: string;
  tagline: string | null;
  description: string | null;
  heroImage: string | null;
  promoTitle: string | null;
  promoCopy: string | null;
  displayOrder?: number;
  isActive?: boolean;
  productCount: number;
}

export interface ProductVariant {
  id: number;
  productId: number;
  sku: string;
  title: string;
  packSizeLabel: string;
  netQuantityValue: number | null;
  netQuantityUnit: string | null;
  weightGrams: number;
  pricePaise: number | null;
  mrpPaise: number | null;
  unitSalePriceDisplay: string | null;
  isEditionVariant: boolean;
  editionBadge: string | null;
  editionDescription: string | null;
  isDefault: boolean;
  isActive: boolean;
  confirmRequired: boolean;
  stockOnHand: number;
  stockReserved: number;
  availableStock: number;
  lowStockThreshold: number;
}

export interface ProductImage {
  id: number;
  productId: number | null;
  imageUrl: string;
  imageRole: "main" | "gallery" | "lifestyle" | "packaging" | "label" | "campaign" | "review";
  altText: string | null;
  reviewStatus: "approved" | "pending_review" | "rejected";
  reviewNote: string | null;
  displayOrder: number;
  productName?: string | null;
  productSlug?: string | null;
}

export interface ProductBadge {
  id: number;
  label: string;
  type: string;
}

export interface ProductIngredients {
  ingredientsText: string | null;
  allergenDeclaration: string | null;
  verificationStatus: VerificationStatus;
}

export interface ProductNutrition {
  servingSize: string | null;
  servingsPerPack: string | null;
  energyKcal: string | null;
  proteinG: string | null;
  carbohydrateG: string | null;
  totalSugarsG: string | null;
  addedSugarsG: string | null;
  totalFatG: string | null;
  saturatedFatG: string | null;
  transFatG: string | null;
  sodiumMg: string | null;
  verificationStatus: VerificationStatus;
}

export interface ProductLabelInfo {
  netQuantity: string | null;
  mrpInclusiveTaxes: string | null;
  unitSalePrice: string | null;
  manufacturerName: string | null;
  manufacturerAddress: string | null;
  packerDetails: string | null;
  consumerCareDetails: string | null;
  countryOfOrigin: string | null;
  vegetarianSymbol: boolean;
  fssaiLicenceNo: string | null;
  fssaiLogoVerified: boolean;
  verificationStatus: VerificationStatus;
}

export interface Product {
  id: number;
  skuPrefix: string;
  name: string;
  plainName: string;
  slug: string;
  tagline: string | null;
  descriptionParagraphs: string[];
  howToMakeTitle: string | null;
  howToMakeSteps: string[];
  howToMakeNote: string | null;
  adultServingNote: string | null;
  keyFactsSummary: string | null;
  pairings: string | null;
  allergenSummary: string | null;
  confirmFlags: string[];
  nameStatus: NameStatus;
  publishStatus: PublishStatus;
  isFeatured: boolean;
  isBestseller: boolean;
  isNewArrival: boolean;
  isProductOfWeek: boolean;
  seasonalEdition: string | null;
  healthClaimsRestricted: boolean;
  reconciliationNotes: string | null;
  displayOrder: number;
  category: {
    id: number;
    name: string;
    slug: string;
  };
  brand: {
    id: number;
    name: string;
    legalEntity: string;
  };
  badges: ProductBadge[];
  variants: ProductVariant[];
  primaryImage: string | null;
  images: ProductImage[];
  pricing: {
    minPricePaise: number | null;
    maxPricePaise: number | null;
    isPriced: boolean;
    currency: "INR";
  };
  availability: {
    totalAvailableStock: number;
    inStock: boolean;
  };
  reviewsCount: number;
  averageRating: number;
  ingredients: ProductIngredients;
  nutrition: ProductNutrition;
  labelInfo: ProductLabelInfo;
}

export interface StorefrontBanner {
  id: number;
  placement: "announcement_bar" | "hero" | "promo_strip" | "category_feature";
  title: string;
  subtitle: string | null;
  cta_label: string | null;
  cta_link: string | null;
  image_url: string | null;
  mobile_image_url: string | null;
  display_order: number;
  is_active: number | boolean;
}

export interface HomepageSectionConfig {
  sectionKey: string;
  heading: string;
  subheading: string | null;
  bodyText: string | null;
  ctaLabel: string | null;
  ctaLink: string | null;
  config: unknown;
  displayOrder: number;
  isActive?: boolean;
}

export interface TimelineStage {
  id: string;
  stepNumber: string;
  label: string;
  title: string;
  subtitle?: string;
  description: string;
  imageUrl?: string;
  highlights?: string[];
}

export interface BrandBenefitItem {
  number: string;
  title: string;
  description: string;
  accentColor?: string;
}

export interface NewsletterSubscriber {
  id: number;
  email: string;
  status: "subscribed" | "unsubscribed";
  subscribed_at: string;
}

export interface GalleryItem {
  id: number;
  title: string | null;
  product_id: number | null;
  product_slug?: string | null;
  product_name?: string | null;
  image_url: string;
  caption: string | null;
  category_tag: string | null;
  display_order: number;
  is_active: number | boolean;
}

export interface ContentSection {
  id?: string;
  heading: string;
  body: string;
  highlightedLead?: boolean;
  bullets?: Array<{ title: string; text: string }>;
}

export interface ContentPage {
  slug: string;
  title: string;
  subtitle: string | null;
  sections: ContentSection[];
  status: "published" | "draft";
  clientApprovalNote: string | null;
  updatedAt?: string;
}

export interface SiteSettings {
  brand_display_name?: string;
  legal_entity?: string;
  announcement_text?: string;
  announcement_active?: string;
  support_email?: string;
  support_phone?: string;
  registered_address?: string;
  grievance_officer_name?: string;
  grievance_officer_title?: string;
  copyright_line?: string;
  fssai_status_note?: string;
  payment_gateway_mode?: string;
  payment_coming_soon_title?: string;
  payment_coming_soon_message?: string;
  newsletter_heading?: string;
  newsletter_subheading?: string;
  instagram_url?: string;
  [key: string]: string | undefined;
}

export interface StaffRoleInfo {
  id: number;
  name: string;
  slug: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  gstin: string | null;
  role: "customer" | "staff";
  status: "active" | "suspended";
  staffRole: StaffRoleInfo | null;
  permissions: string[];
  createdAt?: string;
  lastLoginAt?: string | null;
}

export interface UserAddress {
  id: number;
  user_id: number;
  label: "Home" | "Work" | "Other";
  full_name: string;
  phone: string;
  street_line1: string;
  landmark: string | null;
  city: string;
  state: string;
  pincode: string;
  is_default: number | boolean;
}

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number;
  variant_id: number;
  product_name_snapshot: string;
  plain_name_snapshot: string | null;
  variant_title_snapshot: string;
  sku_snapshot: string;
  pack_size_snapshot: string;
  unit_price_paise: number;
  quantity: number;
  line_total_paise: number;
}

export interface OrderTimelineEvent {
  id: number;
  order_id: number;
  status: string;
  note: string | null;
  created_at: string;
}

export interface OrderRecord {
  id: number;
  order_number: string;
  user_id: number | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_street: string;
  shipping_landmark: string | null;
  shipping_city: string;
  shipping_state: string;
  shipping_pincode: string;
  subtotal_paise: number;
  discount_paise: number;
  shipping_paise: number;
  total_paise: number;
  coupon_code: string | null;
  payment_gateway_status: string;
  payment_method_label: string;
  fulfilment_status: "placed" | "confirmed" | "packed" | "shipped" | "delivered" | "cancelled";
  courier_name: string | null;
  awb_number: string | null;
  tracking_url: string | null;
  customer_notes: string | null;
  internal_notes: string | null;
  created_at: string;
  updated_at: string;
  items: OrderItem[];
  timeline: OrderTimelineEvent[];
}

export interface ProductReview {
  id: number;
  product_id: number;
  user_id?: number | null;
  author_name: string;
  author_city?: string | null;
  rating: number;
  title: string | null;
  comment: string;
  verified_purchase?: number | boolean;
  is_verified_buyer?: number | boolean;
  status?: "pending" | "approved" | "rejected";
  created_at: string;
  product_name?: string;
  product_slug?: string;
}

export interface ContactEnquiry {
  id: number;
  ticket_number: string;
  full_name: string;
  email: string;
  phone: string;
  city: string;
  enquiry_type: string;
  order_id_ref: string | null;
  message: string;
  status: "new" | "in_progress" | "resolved" | "closed";
  assigned_staff_id: number | null;
  assigned_staff_name?: string | null;
  internal_notes: string | null;
  email_dispatched: number | boolean;
  created_at: string;
  updated_at: string;
}

export interface CouponRecord {
  id: number;
  code: string;
  description: string | null;
  discount_type: "percentage" | "fixed_paise";
  discount_value: number;
  min_order_paise: number;
  max_discount_paise: number | null;
  usage_limit: number | null;
  used_count: number;
  starts_at: string | null;
  expires_at: string | null;
  is_active: number | boolean;
}

export interface CartItem {
  variantId: number;
  productId: number;
  slug: string;
  name: string;
  plainName: string;
  variantTitle: string;
  packSizeLabel: string;
  sku: string;
  pricePaise: number;
  mrpPaise: number | null;
  image: string | null;
  categorySlug: string;
  quantity: number;
  maxStock: number;
}
