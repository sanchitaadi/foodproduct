/**
 * Primova Foods — Seamless Static Snapshot + LocalStorage Backend Engine
 * Automatically activates ONLY when hosted on a static-only host (e.g., Netlify)
 * where the PHP 8.2 + MySQL REST API (/api/v1) is not running.
 * On cPanel / live PHP servers, real PHP + MySQL endpoints are always used.
 */

import type {
  Category,
  ContactEnquiry,
  ContentPage,
  CouponRecord,
  GalleryItem,
  HomepageSectionConfig,
  OrderRecord,
  Product,
  ProductReview,
  SiteSettings,
  StorefrontBanner,
  User,
  UserAddress,
} from "@/types/floof";
import { ApiError, type BootstrapPayload } from "./api";

interface SnapshotFile {
  generatedAt: string;
  mode: string;
  bootstrap: BootstrapPayload;
  allProducts: Product[];
  pages: Record<string, { page: ContentPage; settings: SiteSettings }>;
  brands: Array<Record<string, unknown>>;
  coupons: CouponRecord[];
  shippingZones: Array<{
    id: number;
    zone_name: string;
    state_name: string;
    pincode_prefix: string | null;
    standard_shipping_paise: number;
    free_shipping_threshold_paise: number;
    estimated_days_label: string;
    is_serviceable: number;
  }>;
}

interface StaticDbState {
  version: number;
  products: Product[];
  categories: Category[];
  banners: StorefrontBanner[];
  sectionsOrdered: HomepageSectionConfig[];
  gallery: GalleryItem[];
  settings: SiteSettings;
  pages: Record<string, ContentPage>;
  brands: Array<Record<string, unknown>>;
  coupons: CouponRecord[];
  shippingZones: SnapshotFile["shippingZones"];
  orders: OrderRecord[];
  enquiries: ContactEnquiry[];
  subscribers: Array<{
    id: number;
    email: string;
    status: "subscribed" | "unsubscribed";
    subscribed_at: string;
  }>;
  reviews: ProductReview[];
  customers: Array<{
    id: number;
    name: string;
    email: string;
    phone: string | null;
    gstin: string | null;
    password: string;
    status: "active" | "inactive" | "flagged";
    created_at: string;
    addresses: UserAddress[];
    wishlistIds: number[];
  }>;
  staff: Array<{
    id: number;
    name: string;
    email: string;
    phone: string | null;
    status: "active" | "inactive";
    admin_role_id: number;
    role_name: string;
    role_slug: string;
    last_login_at: string | null;
  }>;
  auditLogs: Array<{
    id: number;
    admin_user_id: number | null;
    admin_email: string | null;
    action: string;
    entity_type: string;
    entity_id: string | null;
    details_json: string | null;
    ip_address: string | null;
    created_at: string;
  }>;
  notifications: Array<{
    id: number;
    title: string;
    message: string;
    category: string;
    link: string | null;
    is_read: number;
    created_at: string;
  }>;
}

const STORAGE_KEY = "primova-static-db-v2";
const ALL_ADMIN_PERMISSIONS = [
  "dashboard.view",
  "products.manage",
  "categories.manage",
  "brands.manage",
  "images.manage",
  "inventory.manage",
  "orders.manage",
  "customers.view",
  "coupons.manage",
  "reviews.manage",
  "enquiries.manage",
  "content.manage",
  "gallery.manage",
  "reports.view",
  "staff.manage",
  "settings.manage",
  "audit.view",
];

let snapshotPromise: Promise<SnapshotFile> | null = null;
let memoryDb: StaticDbState | null = null;

async function fetchSnapshot(): Promise<SnapshotFile> {
  if (!snapshotPromise) {
    snapshotPromise = fetch("/static-api/snapshot.json", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) {
          throw new ApiError("Could not load static storefront catalog snapshot.", res.status);
        }
        return (await res.json()) as SnapshotFile;
      })
      .catch((err) => {
        snapshotPromise = null;
        throw err;
      });
  }
  return snapshotPromise;
}

function saveDb(db: StaticDbState): void {
  memoryDb = db;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
    } catch {
      // Ignore storage quota errors in private browsing
    }
  }
}

async function getDb(): Promise<StaticDbState> {
  if (memoryDb) return memoryDb;

  if (typeof window !== "undefined") {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as StaticDbState;
        if (parsed && parsed.version === 2 && Array.isArray(parsed.products) && parsed.products.length > 0) {
          memoryDb = parsed;
          return memoryDb;
        }
      }
    } catch {
      // Fall through to fresh snapshot hydration
    }
  }

  const snap = await fetchSnapshot();
  const pagesMap: Record<string, ContentPage> = {};
  Object.entries(snap.pages || {}).forEach(([slug, entry]) => {
    if (entry?.page) {
      pagesMap[slug] = entry.page;
    }
  });

  const db: StaticDbState = {
    version: 2,
    products: snap.allProducts || snap.bootstrap.products || [],
    categories: snap.bootstrap.categories || [],
    banners: snap.bootstrap.banners || [],
    sectionsOrdered: snap.bootstrap.sectionsOrdered || Object.values(snap.bootstrap.sections || {}),
    gallery: snap.bootstrap.gallery || [],
    settings: snap.bootstrap.settings || {},
    pages: pagesMap,
    brands: snap.brands || [],
    coupons: snap.coupons || [],
    shippingZones: snap.shippingZones || [],
    orders: [],
    enquiries: [],
    subscribers: [],
    reviews: snap.bootstrap.approvedReviews || [],
    customers: [],
    staff: [
      {
        id: 1,
        name: "Priyanshi Garg (Super Admin)",
        email: "admin@primovafoods.com",
        phone: "+91 70422 37770",
        status: "active",
        admin_role_id: 1,
        role_name: "Super Admin",
        role_slug: "super_admin",
        last_login_at: null,
      },
    ],
    auditLogs: [],
    notifications: [
      {
        id: 1,
        title: "Primova Foods Static Preview Active",
        message:
          "Viewing Primova Foods in browser-backed preview mode. Edits save locally in this browser; deploy to cPanel for shared live MySQL storage.",
        category: "system",
        link: "/admin/products",
        is_read: 0,
        created_at: new Date().toISOString(),
      },
    ],
  };

  saveDb(db);
  return db;
}

function recomputeProductAggregates(p: Product): Product {
  const activeVars = p.variants.filter((v) => v.isActive !== false);
  const prices = activeVars
    .map((v) => v.pricePaise)
    .filter((n): n is number => typeof n === "number" && n > 0);
  const totalStock = activeVars.reduce((acc, v) => acc + Math.max(0, v.availableStock ?? 0), 0);
  return {
    ...p,
    pricing: {
      minPricePaise: prices.length > 0 ? Math.min(...prices) : null,
      maxPricePaise: prices.length > 0 ? Math.max(...prices) : null,
      isPriced: prices.length > 0,
      currency: "INR",
    },
    availability: {
      totalAvailableStock: totalStock,
      inStock: totalStock > 0,
    },
  };
}

function buildBootstrap(db: StaticDbState): BootstrapPayload {
  const publishedProducts = db.products.filter((p) => p.publishStatus === "published");
  const sectionsRecord: Record<string, HomepageSectionConfig> = {};
  const activeSections = [...db.sectionsOrdered]
    .filter((s) => s.isActive !== false)
    .sort((a, b) => a.displayOrder - b.displayOrder);
  activeSections.forEach((s) => {
    sectionsRecord[s.sectionKey] = s;
  });

  const categories = db.categories.map((c) => ({
    ...c,
    productCount: publishedProducts.filter((p) => p.category.slug === c.slug).length,
  }));

  return {
    banners: db.banners.filter((b) => Boolean(b.is_active)),
    sections: sectionsRecord,
    sectionsOrdered: activeSections,
    categories,
    products: publishedProducts,
    gallery: [...db.gallery].sort((a, b) => a.display_order - b.display_order),
    approvedReviews: db.reviews.filter((r) => r.status === "approved"),
    settings: db.settings,
  };
}

function sortProducts(list: Product[], sort: string): Product[] {
  const arr = [...list];
  switch (sort) {
    case "price_asc":
      return arr.sort(
        (a, b) =>
          (a.pricing.minPricePaise ?? Number.MAX_SAFE_INTEGER) -
          (b.pricing.minPricePaise ?? Number.MAX_SAFE_INTEGER)
      );
    case "price_desc":
      return arr.sort((a, b) => (b.pricing.minPricePaise ?? -1) - (a.pricing.minPricePaise ?? -1));
    case "name_asc":
      return arr.sort((a, b) => a.name.localeCompare(b.name));
    case "newest":
      return arr.sort((a, b) => Number(b.isNewArrival) - Number(a.isNewArrival) || b.id - a.id);
    case "bestsellers":
      return arr.sort((a, b) => Number(b.isBestseller) - Number(a.isBestseller) || a.displayOrder - b.displayOrder);
    default:
      return arr.sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || a.displayOrder - b.displayOrder);
  }
}

function makeStaffUser(): User {
  return {
    id: 1,
    name: "Priyanshi Garg (Super Admin)",
    email: "admin@primovafoods.com",
    phone: "+91 70422 37770",
    gstin: null,
    role: "staff",
    status: "active",
    staffRole: {
      id: 1,
      slug: "super_admin",
      name: "Super Admin",
    },
    permissions: ALL_ADMIN_PERMISSIONS,
  };
}

function recordAudit(db: StaticDbState, action: string, entityType: string, entityId: string | null): void {
  db.auditLogs.unshift({
    id: db.auditLogs.length + 1,
    admin_user_id: 1,
    admin_email: "admin@primovafoods.com",
    action,
    entity_type: entityType,
    entity_id: entityId,
    details_json: null,
    ip_address: "browser-preview",
    created_at: new Date().toISOString(),
  });
}

function getCustomerByToken(db: StaticDbState, token?: string | null) {
  if (!token || !token.startsWith("static-cust-")) return null;
  const id = Number(token.replace("static-cust-", ""));
  return db.customers.find((c) => c.id === id) || null;
}

export async function handleStaticApiRequest<T>(
  rawPath: string,
  options: {
    method?: string;
    body?: unknown;
    formData?: FormData;
    token?: string | null;
  } = {}
): Promise<T> {
  const method = (options.method || "GET").toUpperCase();
  const body = (options.body || {}) as Record<string, unknown>;
  const token = options.token || null;

  const urlObj = new URL(rawPath.startsWith("/") ? `https://primova.local${rawPath}` : rawPath);
  const pathname = urlObj.pathname.replace(/\/+$/, "") || "/";
  const qp = urlObj.searchParams;

  const db = await getDb();

  // ---------------- PUBLIC STOREFRONT ----------------
  if (method === "GET" && pathname === "/storefront/bootstrap") {
    return buildBootstrap(db) as unknown as T;
  }

  if (method === "GET" && pathname.startsWith("/pages/")) {
    const slug = decodeURIComponent(pathname.slice("/pages/".length));
    const page = db.pages[slug];
    if (!page) {
      throw new ApiError("Page not found.", 404);
    }
    return { page, settings: db.settings } as unknown as T;
  }

  if (method === "GET" && pathname === "/categories") {
    return { categories: buildBootstrap(db).categories } as unknown as T;
  }

  if (method === "GET" && pathname.startsWith("/categories/")) {
    const slug = decodeURIComponent(pathname.slice("/categories/".length));
    const bootstrap = buildBootstrap(db);
    const category = bootstrap.categories.find((c) => c.slug === slug);
    if (!category) {
      throw new ApiError("Category not found.", 404);
    }
    let products = bootstrap.products.filter((p) => p.category.slug === slug);
    const search = (qp.get("search") || "").trim().toLowerCase();
    if (search) {
      products = products.filter(
        (p) =>
          p.name.toLowerCase().includes(search) ||
          p.plainName.toLowerCase().includes(search) ||
          (p.tagline || "").toLowerCase().includes(search)
      );
    }
    products = sortProducts(products, qp.get("sort") || "featured");
    return { category, products } as unknown as T;
  }

  if (method === "GET" && pathname === "/products") {
    let list = db.products.filter((p) => p.publishStatus === "published");
    const cat = (qp.get("category") || "").trim();
    if (cat && cat !== "all") {
      list = list.filter((p) => p.category.slug === cat);
    }
    const search = (qp.get("search") || "").trim().toLowerCase();
    if (search) {
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(search) ||
          p.plainName.toLowerCase().includes(search) ||
          (p.tagline || "").toLowerCase().includes(search) ||
          p.category.name.toLowerCase().includes(search)
      );
    }
    const availability = qp.get("availability") || "";
    if (availability === "in_stock") {
      list = list.filter((p) => p.availability.inStock && p.pricing.isPriced);
    } else if (availability === "priced") {
      list = list.filter((p) => p.pricing.isPriced);
    }
    const minP = Number(qp.get("min_price") || 0);
    const maxP = Number(qp.get("max_price") || 0);
    if (minP > 0) {
      list = list.filter((p) => (p.pricing.minPricePaise ?? 0) >= minP * 100);
    }
    if (maxP > 0) {
      list = list.filter(
        (p) => p.pricing.minPricePaise !== null && p.pricing.minPricePaise <= maxP * 100
      );
    }
    list = sortProducts(list, qp.get("sort") || "featured");
    const page = Math.max(1, Number(qp.get("page") || 1));
    const perPage = Math.max(1, Number(qp.get("per_page") || 48));
    const total = list.length;
    const totalPages = Math.max(1, Math.ceil(total / perPage));
    const sliced = list.slice((page - 1) * perPage, page * perPage);
    return {
      products: sliced,
      pagination: { page, perPage, total, totalPages },
    } as unknown as T;
  }

  if (method === "GET" && pathname.startsWith("/products/")) {
    const slug = decodeURIComponent(pathname.slice("/products/".length));
    const product = db.products.find((p) => p.slug === slug);
    if (!product) {
      throw new ApiError("Product not found.", 404);
    }
    const relatedProducts = db.products
      .filter((p) => p.publishStatus === "published" && p.id !== product.id && p.category.slug === product.category.slug)
      .slice(0, 4);
    const reviews = db.reviews.filter((r) => r.product_id === product.id && r.status === "approved");
    return { product, relatedProducts, reviews } as unknown as T;
  }

  if (method === "POST" && pathname === "/contact") {
    const fullName = String(body.fullName || "").trim();
    const email = String(body.email || "").trim();
    const phone = String(body.phone || "").trim();
    const city = String(body.city || "").trim();
    const enquiryType = String(body.enquiryType || "Other").trim();
    const orderId = String(body.orderId || "").trim();
    const message = String(body.message || "").trim();
    if (!fullName || !email || !phone || !city || !message) {
      throw new ApiError("Please complete all required enquiry fields.", 422);
    }
    const ticket = `PRV-ENQ-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    const now = new Date().toISOString();
    db.enquiries.unshift({
      id: db.enquiries.length + 1,
      ticket_number: ticket,
      full_name: fullName,
      email,
      phone,
      city,
      enquiry_type: enquiryType,
      order_id_ref: orderId || null,
      message,
      status: "new",
      assigned_staff_id: null,
      internal_notes: null,
      email_dispatched: 0,
      created_at: now,
      updated_at: now,
    });
    saveDb(db);
    return {
      ticketNumber: ticket,
      recipientEmail: "primovafoods@gmail.com",
      message: `Thank you ${fullName}. Your enquiry has been recorded under ticket ${ticket} for M/s Primova Foods (primovafoods@gmail.com).`,
    } as unknown as T;
  }

  if (method === "POST" && pathname === "/newsletter/subscribe") {
    const email = String(body.email || "").trim().toLowerCase();
    if (!email || !email.includes("@")) {
      throw new ApiError("Please enter a valid email address.", 422);
    }
    const existing = db.subscribers.find((s) => s.email === email);
    if (existing) {
      existing.status = "subscribed";
    } else {
      db.subscribers.unshift({
        id: db.subscribers.length + 1,
        email,
        status: "subscribed",
        subscribed_at: new Date().toISOString(),
      });
    }
    saveDb(db);
    return { message: "Subscribed to Primova Foods updates!" } as unknown as T;
  }

  if (method === "GET" && pathname === "/shipping/check") {
    const state = (qp.get("state") || "").toLowerCase();
    const pincode = (qp.get("pincode") || "").trim();
    const isDelhi = state.includes("delhi") || pincode.startsWith("110");
    return {
      serviceable: true,
      zoneName: isDelhi ? "Delhi NCR Primary Launch Zone" : "Pan-India Delivery",
      shippingPaise: 0,
      freeShippingThresholdPaise: 0,
      estimatedDaysLabel: isDelhi
        ? "Delhi NCR delivery (shipping rates pending final policy)"
        : "Pan-India delivery (shipping rates pending final policy)",
    } as unknown as T;
  }

  if (method === "POST" && pathname === "/coupons/validate") {
    const code = String(body.code || "").trim().toUpperCase();
    const subtotalPaise = Number(body.subtotalPaise || 0);
    const coupon = db.coupons.find((c) => c.code.toUpperCase() === code && Boolean(c.is_active));
    if (!coupon) {
      throw new ApiError("Invalid or inactive coupon code.", 422);
    }
    if (subtotalPaise < (coupon.min_order_paise || 0)) {
      throw new ApiError(
        `Minimum order of ₹${Math.round((coupon.min_order_paise || 0) / 100)} required for ${coupon.code}.`,
        422
      );
    }
    const rawDiscount =
      coupon.discount_type === "percentage"
        ? Math.round((subtotalPaise * coupon.discount_value) / 100)
        : coupon.discount_value;
    const discountPaise = coupon.max_discount_paise
      ? Math.min(rawDiscount, coupon.max_discount_paise)
      : rawDiscount;
    return {
      code: coupon.code,
      description: coupon.description,
      discountPaise,
    } as unknown as T;
  }

  if (method === "POST" && pathname === "/orders") {
    const reqItems = Array.isArray(body.items)
      ? (body.items as Array<{ variantId: number; quantity: number }>)
      : [];
    if (reqItems.length === 0) {
      throw new ApiError("Cart is empty.", 422);
    }
    let subtotal = 0;
    const orderItems: OrderRecord["items"] = [];
    for (const ri of reqItems) {
      let matchedProduct: Product | undefined;
      let matchedVariant: Product["variants"][number] | undefined;
      for (const p of db.products) {
        const v = p.variants.find((x) => x.id === ri.variantId);
        if (v) {
          matchedProduct = p;
          matchedVariant = v;
          break;
        }
      }
      if (!matchedProduct || !matchedVariant || !matchedVariant.pricePaise) continue;
      const qty = Math.max(1, Number(ri.quantity || 1));
      const lineTotal = matchedVariant.pricePaise * qty;
      subtotal += lineTotal;
      orderItems.push({
        id: orderItems.length + 1,
        order_id: db.orders.length + 1,
        product_id: matchedProduct.id,
        variant_id: matchedVariant.id,
        sku_snapshot: matchedVariant.sku,
        product_name_snapshot: matchedProduct.name,
        plain_name_snapshot: matchedProduct.plainName,
        variant_title_snapshot: matchedVariant.title,
        pack_size_snapshot: matchedVariant.packSizeLabel,
        unit_price_paise: matchedVariant.pricePaise,
        quantity: qty,
        line_total_paise: lineTotal,
      });
    }
    const orderNumber = `PRV-${new Date().getFullYear()}-${Math.floor(10000 + Math.random() * 90000)}`;
    const now = new Date().toISOString();
    const orderId = db.orders.length + 1;
    const order: OrderRecord = {
      id: orderId,
      order_number: orderNumber,
      user_id: null,
      customer_name: String(body.customerName || ""),
      customer_email: String(body.customerEmail || ""),
      customer_phone: String(body.customerPhone || ""),
      shipping_street: String(body.shippingStreet || ""),
      shipping_landmark: body.shippingLandmark ? String(body.shippingLandmark) : null,
      shipping_city: String(body.shippingCity || ""),
      shipping_state: String(body.shippingState || "Delhi"),
      shipping_pincode: String(body.shippingPincode || ""),
      subtotal_paise: subtotal,
      discount_paise: 0,
      shipping_paise: 0,
      total_paise: subtotal,
      coupon_code: body.couponCode ? String(body.couponCode) : null,
      payment_gateway_status: "coming_soon",
      payment_method_label: "Soon You Will Be Able To Buy",
      fulfilment_status: "placed",
      courier_name: null,
      awb_number: null,
      tracking_url: null,
      customer_notes: body.customerNotes ? String(body.customerNotes) : null,
      internal_notes: null,
      created_at: now,
      updated_at: now,
      items: orderItems,
      timeline: [
        {
          id: 1,
          order_id: orderId,
          status: "placed",
          note: "Order request recorded with M/s Primova Foods (Online payments coming soon).",
          created_at: now,
        },
      ],
    };
    db.orders.unshift(order);
    saveDb(db);
    return {
      message: "Order request recorded (online payments coming soon).",
      order,
    } as unknown as T;
  }

  if (method === "GET" && pathname.startsWith("/tracking/")) {
    const num = decodeURIComponent(pathname.slice("/tracking/".length)).trim().toUpperCase();
    const order = db.orders.find((o) => o.order_number.toUpperCase() === num);
    if (!order) {
      throw new ApiError("Order number not found in this browser session.", 404);
    }
    return { order } as unknown as T;
  }

  // ---------------- CUSTOMER AUTH ----------------
  if (method === "POST" && pathname === "/auth/register") {
    const email = String(body.email || "").trim().toLowerCase();
    const name = String(body.name || "").trim();
    const phone = String(body.phone || "").trim();
    const password = String(body.password || "");
    if (!name || !email || password.length < 6) {
      throw new ApiError("Name, email and password (min 6 chars) are required.", 422);
    }
    if (db.customers.some((c) => c.email === email)) {
      throw new ApiError("An account with this email already exists.", 409);
    }
    const cust = {
      id: db.customers.length + 10,
      name,
      email,
      phone: phone || null,
      gstin: null,
      password,
      status: "active" as const,
      created_at: new Date().toISOString(),
      addresses: [] as UserAddress[],
      wishlistIds: [] as number[],
    };
    db.customers.unshift(cust);
    saveDb(db);
    return {
      token: `static-cust-${cust.id}`,
      user: {
        id: cust.id,
        name: cust.name,
        email: cust.email,
        phone: cust.phone,
        role: "customer",
        status: cust.status,
      },
      message: "Account created!",
    } as unknown as T;
  }

  if (method === "POST" && pathname === "/auth/login") {
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    if (
      email === "admin@primovafoods.com" &&
      (password === "FloofAdmin@2027!" || password === "PrimovaAdmin@2027!")
    ) {
      return { token: "static-admin-token", user: makeStaffUser(), message: "Signed in!" } as unknown as T;
    }
    const cust = db.customers.find((c) => c.email === email && c.password === password);
    if (!cust) {
      throw new ApiError("Invalid email or password.", 401);
    }
    return {
      token: `static-cust-${cust.id}`,
      user: {
        id: cust.id,
        name: cust.name,
        email: cust.email,
        phone: cust.phone,
        role: "customer",
        status: cust.status,
      },
      message: "Signed in!",
    } as unknown as T;
  }

  if (method === "POST" && pathname === "/auth/forgot-password") {
    return {
      message: "If an account matches that email, password reset instructions have been sent.",
    } as unknown as T;
  }

  if (method === "GET" && pathname === "/auth/me") {
    if (token === "static-admin-token") {
      return { user: makeStaffUser(), addresses: [] } as unknown as T;
    }
    const cust = getCustomerByToken(db, token);
    if (!cust) throw new ApiError("Unauthorized.", 401);
    return {
      user: {
        id: cust.id,
        name: cust.name,
        email: cust.email,
        phone: cust.phone,
        gstin: cust.gstin,
        role: "customer",
        status: cust.status,
      },
      addresses: cust.addresses,
    } as unknown as T;
  }

  if (method === "PATCH" && pathname === "/auth/profile") {
    const cust = getCustomerByToken(db, token);
    if (!cust) throw new ApiError("Unauthorized.", 401);
    if (body.name) cust.name = String(body.name);
    if (body.phone !== undefined) cust.phone = String(body.phone || "") || null;
    if (body.gstin !== undefined) cust.gstin = String(body.gstin || "") || null;
    saveDb(db);
    return {
      user: { id: cust.id, name: cust.name, email: cust.email, phone: cust.phone, role: "customer", status: cust.status },
      message: "Profile updated.",
    } as unknown as T;
  }

  if (pathname.startsWith("/account/addresses")) {
    const cust = getCustomerByToken(db, token);
    if (!cust) throw new ApiError("Unauthorized.", 401);
    if (method === "GET") return { addresses: cust.addresses } as unknown as T;
    if (method === "POST") {
      const addr: UserAddress = {
        id: cust.addresses.length + 1,
        user_id: cust.id,
        label: (body.label as "Home" | "Work" | "Other") || "Home",
        full_name: String(body.fullName || cust.name),
        phone: String(body.phone || cust.phone || ""),
        street_line1: String(body.street || ""),
        landmark: body.landmark ? String(body.landmark) : null,
        city: String(body.city || ""),
        state: String(body.state || "Delhi"),
        pincode: String(body.pincode || ""),
        is_default: body.isDefault || cust.addresses.length === 0 ? 1 : 0,
      };
      if (addr.is_default) cust.addresses.forEach((a) => (a.is_default = 0));
      cust.addresses.push(addr);
      saveDb(db);
      return { addresses: cust.addresses } as unknown as T;
    }
    const idMatch = pathname.match(/\/account\/addresses\/(\d+)/);
    const aid = idMatch ? Number(idMatch[1]) : 0;
    if (method === "PATCH") {
      cust.addresses.forEach((a) => (a.is_default = a.id === aid ? 1 : 0));
      saveDb(db);
      return { addresses: cust.addresses } as unknown as T;
    }
    if (method === "DELETE") {
      cust.addresses = cust.addresses.filter((a) => a.id !== aid);
      saveDb(db);
      return { addresses: cust.addresses } as unknown as T;
    }
  }

  if (pathname.startsWith("/account/wishlist")) {
    const cust = getCustomerByToken(db, token);
    if (!cust) return { items: [], productIds: [] } as unknown as T;
    if (method === "POST") {
      const pid = Number(body.productId || 0);
      const exists = cust.wishlistIds.includes(pid);
      cust.wishlistIds = exists ? cust.wishlistIds.filter((x) => x !== pid) : [...cust.wishlistIds, pid];
      saveDb(db);
      return { productId: pid, inWishlist: !exists } as unknown as T;
    }
    const items = db.products.filter((p) => cust.wishlistIds.includes(p.id));
    return { items, productIds: cust.wishlistIds } as unknown as T;
  }

  if (method === "GET" && pathname === "/account/orders") {
    const cust = getCustomerByToken(db, token);
    const list = cust ? db.orders.filter((o) => o.customer_email.toLowerCase() === cust.email) : [];
    return { orders: list } as unknown as T;
  }

  if (method === "POST" && pathname === "/reviews") {
    const cust = getCustomerByToken(db, token);
    const review: ProductReview = {
      id: db.reviews.length + 1,
      product_id: Number(body.productId || 1),
      user_id: cust?.id ?? null,
      author_name: cust?.name || "Customer",
      author_city: null,
      rating: Number(body.rating || 5),
      title: body.title ? String(body.title) : null,
      comment: String(body.comment || ""),
      status: "pending",
      created_at: new Date().toISOString(),
    };
    db.reviews.unshift(review);
    saveDb(db);
    return { message: "Review submitted for Primova Foods moderation!" } as unknown as T;
  }

  // ---------------- ADMIN PREVIEW API ----------------
  if (method === "POST" && pathname === "/admin/login") {
    const email = String(body.email || "").trim().toLowerCase();
    const password = String(body.password || "");
    if (
      (email === "admin@primovafoods.com" || email.endsWith("@primovafoods.com")) &&
      (password === "FloofAdmin@2027!" || password === "PrimovaAdmin@2027!")
    ) {
      return {
        token: "static-admin-token",
        user: makeStaffUser(),
        message: "Signed in to Primova Foods Admin (Preview Mode).",
      } as unknown as T;
    }
    throw new ApiError("Invalid staff credentials.", 401);
  }

  if (pathname.startsWith("/admin/")) {
    if (token !== "static-admin-token") {
      throw new ApiError("Admin authentication required.", 401);
    }

    if (method === "GET" && pathname === "/admin/dashboard") {
      const published = db.products.filter((p) => p.publishStatus === "published");
      const drafts = db.products.filter((p) => p.publishStatus !== "published");
      const unpriced = db.products.filter((p) => !p.pricing.isPriced);
      const lowStock = db.products.flatMap((p) => p.variants).filter((v) => (v.availableStock ?? 0) <= 5).length;
      return {
        admin: makeStaffUser(),
        kpis: {
          totalProducts: db.products.length,
          publishedProducts: published.length,
          draftProducts: drafts.length,
          proposedNames: db.products.filter((p) => p.nameStatus === "proposed").length,
          pendingLabelProducts: db.products.filter((p) => p.labelInfo.verificationStatus !== "verified").length,
          unpricedProducts: unpriced.length,
          lowStockAlerts: lowStock,
          totalOrders: db.orders.length,
          orderValuePaise: db.orders.reduce((s, o) => s + o.total_paise, 0),
          openEnquiries: db.enquiries.filter((e) => e.status !== "resolved").length,
          pendingReviews: db.reviews.filter((r) => r.status === "pending").length,
          pendingReviewImages: 0,
        },
        recentOrders: db.orders.slice(0, 8),
        recentEnquiries: db.enquiries.slice(0, 8),
        notifications: db.notifications,
        recentLogs: db.auditLogs.slice(0, 12),
      } as unknown as T;
    }

    if (method === "POST" && pathname === "/admin/notifications/read") {
      db.notifications.forEach((n) => (n.is_read = 1));
      saveDb(db);
      return { message: "Notifications marked read." } as unknown as T;
    }

    if (method === "GET" && pathname === "/admin/products") {
      return { products: db.products } as unknown as T;
    }

    if (method === "PUT" && /^\/admin\/products\/\d+$/.test(pathname)) {
      const id = Number(pathname.split("/").pop());
      const idx = db.products.findIndex((p) => p.id === id);
      if (idx < 0) throw new ApiError("Product not found.", 404);
      const cur = db.products[idx];
      db.products[idx] = recomputeProductAggregates({
        ...cur,
        name: body.name !== undefined ? String(body.name) : cur.name,
        plainName: body.plainName !== undefined ? String(body.plainName) : cur.plainName,
        tagline: body.tagline !== undefined ? String(body.tagline) : cur.tagline,
        publishStatus: (body.publishStatus as Product["publishStatus"]) || cur.publishStatus,
        isFeatured: body.isFeatured !== undefined ? Boolean(body.isFeatured) : cur.isFeatured,
        isBestseller: body.isBestseller !== undefined ? Boolean(body.isBestseller) : cur.isBestseller,
        isNewArrival: body.isNewArrival !== undefined ? Boolean(body.isNewArrival) : cur.isNewArrival,
      });
      recordAudit(db, "product.update", "product", String(id));
      saveDb(db);
      return { product: db.products[idx], message: "Product updated (browser preview)." } as unknown as T;
    }

    if (method === "PUT" && /^\/admin\/variants\/\d+$/.test(pathname)) {
      const vid = Number(pathname.split("/").pop());
      for (let i = 0; i < db.products.length; i++) {
        const vIdx = db.products[i].variants.findIndex((v) => v.id === vid);
        if (vIdx >= 0) {
          const cur = db.products[i].variants[vIdx];
          db.products[i].variants[vIdx] = {
            ...cur,
            title: body.title !== undefined ? String(body.title) : cur.title,
            packSizeLabel: body.packSizeLabel !== undefined ? String(body.packSizeLabel) : cur.packSizeLabel,
            pricePaise:
              body.pricePaise !== undefined
                ? body.pricePaise === null || body.pricePaise === ""
                  ? null
                  : Number(body.pricePaise)
                : cur.pricePaise,
            mrpPaise:
              body.mrpPaise !== undefined
                ? body.mrpPaise === null || body.mrpPaise === ""
                  ? null
                  : Number(body.mrpPaise)
                : cur.mrpPaise,
            stockOnHand: body.stockOnHand !== undefined ? Number(body.stockOnHand) : cur.stockOnHand,
            availableStock: body.stockOnHand !== undefined ? Number(body.stockOnHand) : cur.availableStock,
          };
          db.products[i] = recomputeProductAggregates(db.products[i]);
          recordAudit(db, "variant.update", "variant", String(vid));
          saveDb(db);
          return { message: "Variant pricing updated." } as unknown as T;
        }
      }
      throw new ApiError("Variant not found.", 404);
    }

    if (method === "GET" && pathname === "/admin/categories") {
      return {
        categories: db.categories.map((c) => ({
          id: c.id,
          name: c.name,
          slug: c.slug,
          tagline: c.tagline,
          description: c.description,
          hero_image: c.heroImage,
          promo_title: c.promoTitle,
          promo_copy: c.promoCopy,
          display_order: c.displayOrder,
          is_active: 1,
          product_count: db.products.filter((p) => p.category.slug === c.slug).length,
        })),
      } as unknown as T;
    }

    if (method === "GET" && pathname === "/admin/brands") {
      return { brands: db.brands } as unknown as T;
    }

    if (method === "GET" && pathname === "/admin/images") {
      const images = db.products.flatMap((p) =>
        p.images.map((im) => ({
          id: im.id,
          product_id: p.id,
          image_url: im.imageUrl,
          image_role: im.imageRole,
          alt_text: im.altText,
          review_status: im.reviewStatus,
          review_note: im.reviewNote,
          display_order: im.displayOrder,
          product_name: p.name,
          product_slug: p.slug,
        }))
      );
      return { images } as unknown as T;
    }

    if (method === "GET" && pathname === "/admin/inventory") {
      const inventory = db.products.flatMap((p) =>
        p.variants.map((v) => ({
          variant_id: v.id,
          sku: v.sku,
          variant_title: v.title,
          pack_size_label: v.packSizeLabel,
          price_paise: v.pricePaise,
          product_id: p.id,
          product_name: p.name,
          plain_name: p.plainName,
          publish_status: p.publishStatus,
          category_name: p.category.name,
          stock_on_hand: v.stockOnHand,
          stock_reserved: v.stockReserved,
          low_stock_threshold: v.lowStockThreshold,
          batch_number: null,
        }))
      );
      return { inventory, movements: [] } as unknown as T;
    }

    if (method === "POST" && pathname === "/admin/inventory/adjust") {
      const vid = Number(body.variantId || 0);
      const delta = Number(body.quantityChange || 0);
      for (let i = 0; i < db.products.length; i++) {
        const v = db.products[i].variants.find((x) => x.id === vid);
        if (v) {
          v.stockOnHand = Math.max(0, v.stockOnHand + delta);
          v.availableStock = Math.max(0, v.stockOnHand - v.stockReserved);
          db.products[i] = recomputeProductAggregates(db.products[i]);
          saveDb(db);
          return { stockOnHand: v.stockOnHand, message: "Stock updated." } as unknown as T;
        }
      }
      throw new ApiError("Variant not found.", 404);
    }

    if (method === "GET" && pathname === "/admin/orders") return { orders: db.orders } as unknown as T;
    if (method === "GET" && pathname === "/admin/enquiries") return { enquiries: db.enquiries } as unknown as T;
    if (method === "GET" && pathname === "/admin/coupons") return { coupons: db.coupons } as unknown as T;
    if (method === "GET" && pathname === "/admin/reviews") return { reviews: db.reviews } as unknown as T;
    if (method === "GET" && pathname === "/admin/newsletter") return { subscribers: db.subscribers } as unknown as T;
    if (method === "GET" && pathname === "/admin/audit-logs") return { logs: db.auditLogs } as unknown as T;

    if (method === "GET" && pathname === "/admin/customers") {
      return {
        customers: db.customers.map((c) => ({
          id: c.id,
          name: c.name,
          email: c.email,
          phone: c.phone,
          gstin: c.gstin,
          status: c.status,
          created_at: c.created_at,
          total_orders: db.orders.filter((o) => o.customer_email.toLowerCase() === c.email).length,
          total_spend_paise: db.orders
            .filter((o) => o.customer_email.toLowerCase() === c.email)
            .reduce((s, o) => s + o.total_paise, 0),
        })),
      } as unknown as T;
    }

    if (method === "DELETE" && /^\/admin\/customers\/\d+$/.test(pathname)) {
      const id = Number(pathname.split("/").pop());
      db.customers = db.customers.filter((c) => c.id !== id);
      saveDb(db);
      return { message: "Customer deleted." } as unknown as T;
    }

    if (method === "GET" && pathname === "/admin/staff") {
      return {
        roles: [
          { id: 1, name: "Super Admin", slug: "super_admin", description: "Full access", permissions: ALL_ADMIN_PERMISSIONS },
        ],
        staff: db.staff,
      } as unknown as T;
    }

    if (method === "GET" && pathname === "/admin/cms") {
      return {
        banners: db.banners,
        sections: db.sectionsOrdered.map((s) => ({
          section_key: s.sectionKey,
          heading: s.heading,
          subheading: s.subheading,
          body_text: s.bodyText,
          cta_label: s.ctaLabel,
          cta_link: s.ctaLink,
          config_json: s.config ? JSON.stringify(s.config) : null,
          display_order: s.displayOrder,
          is_active: s.isActive ? 1 : 0,
        })),
        gallery: db.gallery,
        pages: Object.values(db.pages).map((p, idx) => ({
          id: idx + 1,
          slug: p.slug,
          title: p.title,
          subtitle: p.subtitle,
          sections_json: JSON.stringify(p.sections),
          status: p.status,
          client_approval_note: p.clientApprovalNote,
          updated_at: p.updatedAt || new Date().toISOString(),
        })),
        settings: Object.entries(db.settings).map(([k, v], idx) => ({
          id: idx + 1,
          setting_key: k,
          setting_value: String(v ?? ""),
          setting_group: "general",
          setting_label: k,
        })),
        shippingZones: db.shippingZones,
      } as unknown as T;
    }

    if (method === "PUT" && pathname === "/admin/settings") {
      const updates = (body.settings || {}) as Record<string, string>;
      db.settings = { ...db.settings, ...updates };
      saveDb(db);
      return { message: "Settings updated." } as unknown as T;
    }

    if (method === "GET" && pathname === "/admin/reports") {
      return {
        salesByCategory: db.categories.map((c) => ({
          category_name: c.name,
          orders_count: 0,
          units_sold: 0,
          revenue_paise: 0,
        })),
        enquiriesByType: [],
        inventorySummary: db.categories.map((c) => {
          const variants = db.products.filter((p) => p.category.slug === c.slug).flatMap((p) => p.variants);
          return {
            category_name: c.name,
            variants_count: variants.length,
            total_units: variants.reduce((s, v) => s + v.stockOnHand, 0),
            low_stock_variants: variants.filter((v) => v.stockOnHand <= 5).length,
          };
        }),
      } as unknown as T;
    }

    return { message: "Updated in browser preview mode." } as unknown as T;
  }

  throw new ApiError("Endpoint unavailable in static preview mode.", 404);
}
