import type {
  Category,
  ContactEnquiry,
  ContentPage,
  CouponRecord,
  GalleryItem,
  HomepageSectionConfig,
  OrderRecord,
  Product,
  ProductImage,
  ProductReview,
  SiteSettings,
  StorefrontBanner,
  User,
  UserAddress,
} from "@/types/floof";

export function getApiBase(): string {
  if (process.env.NEXT_PUBLIC_API_URL) {
    return process.env.NEXT_PUBLIC_API_URL.replace(/\/$/, "");
  }
  if (typeof window !== "undefined") {
    const { hostname, protocol } = window.location;
    if (hostname === "localhost" || hostname === "127.0.0.1") {
      return `${protocol}//127.0.0.1:8000/api/v1`;
    }
    return "/api/v1";
  }
  return "http://127.0.0.1:8000/api/v1";
}

export function resolveAssetUrl(path?: string | null): string {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://") || path.startsWith("data:")) {
    return path;
  }
  if (path.startsWith("/api/v1/uploads/")) {
    const apiBase = getApiBase();
    const origin = apiBase.replace(/\/api\/v1$/, "");
    return origin ? `${origin}${path}` : path;
  }
  return path.startsWith("/") ? path : `/${path}`;
}

export class ApiError extends Error {
  status: number;
  errors?: Record<string, string>;

  constructor(message: string, status: number, errors?: Record<string, string>) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

import { handleStaticApiRequest } from "./staticBackend";

let staticFallbackActive = false;

export function isStaticPreviewMode(): boolean {
  return staticFallbackActive;
}

async function request<T>(
  path: string,
  options: {
    method?: string;
    body?: unknown;
    formData?: FormData;
    token?: string | null;
  } = {}
): Promise<T> {
  if (staticFallbackActive) {
    return handleStaticApiRequest<T>(path, options);
  }

  const { method = "GET", body, formData, token } = options;
  const headers: Record<string, string> = {
    Accept: "application/json",
  };
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  if (body !== undefined && !formData) {
    headers["Content-Type"] = "application/json";
  }

  let res: Response;
  try {
    res = await fetch(`${getApiBase()}${path}`, {
      method,
      headers,
      body: formData ? formData : body !== undefined ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
  } catch {
    staticFallbackActive = true;
    return handleStaticApiRequest<T>(path, options);
  }

  const text = await res.text();
  let json: Record<string, unknown> = {};
  try {
    json = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    // Static hosts (e.g., Netlify) return HTML 404/405 for /api/v1/* routes.
    // Switch seamlessly to the bundled PRIMOVA Foods static snapshot + localStorage engine.
    staticFallbackActive = true;
    return handleStaticApiRequest<T>(path, options);
  }

  if (!res.ok || json.success === false) {
    throw new ApiError(
      typeof json.message === "string" ? json.message : `Request failed (${res.status})`,
      res.status,
      (json.errors as Record<string, string> | undefined) ?? undefined
    );
  }

  return json as T;
}

export interface BootstrapPayload {
  banners: StorefrontBanner[];
  sections: Record<string, HomepageSectionConfig>;
  sectionsOrdered?: HomepageSectionConfig[];
  categories: Category[];
  products: Product[];
  gallery: GalleryItem[];
  approvedReviews?: ProductReview[];
  settings: SiteSettings;
}

export const floofApi = {
  // Public storefront
  bootstrap: () => request<BootstrapPayload>("/storefront/bootstrap"),
  page: (slug: string) =>
    request<{ page: ContentPage; settings: SiteSettings }>(`/pages/${encodeURIComponent(slug)}`),
  categories: () => request<{ categories: Category[] }>("/categories"),
  category: (slug: string, params: { search?: string; sort?: string } = {}) => {
    const qs = new URLSearchParams();
    if (params.search) qs.set("search", params.search);
    if (params.sort) qs.set("sort", params.sort);
    const q = qs.toString() ? `?${qs.toString()}` : "";
    return request<{ category: Category; products: Product[] }>(
      `/categories/${encodeURIComponent(slug)}${q}`
    );
  },
  products: (params: Record<string, string | number | undefined> = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== "") qs.set(k, String(v));
    });
    const q = qs.toString() ? `?${qs.toString()}` : "";
    return request<{
      products: Product[];
      pagination: { page: number; perPage: number; total: number; totalPages: number };
    }>(`/products${q}`);
  },
  product: (slug: string) =>
    request<{ product: Product; relatedProducts: Product[]; reviews: ProductReview[] }>(
      `/products/${encodeURIComponent(slug)}`
    ),
  submitContact: (payload: {
    fullName: string;
    email: string;
    phone: string;
    city: string;
    enquiryType: string;
    orderId?: string;
    message: string;
    website?: string;
  }) =>
    request<{ ticketNumber: string; recipientEmail: string; message: string }>("/contact", {
      method: "POST",
      body: payload,
    }),
  subscribeNewsletter: (email: string) =>
    request<{ message: string }>("/newsletter/subscribe", {
      method: "POST",
      body: { email },
    }),
  checkShipping: (state: string, pincode: string, subtotalPaise: number) =>
    request<{
      serviceable: boolean;
      zoneName: string;
      shippingPaise: number;
      freeShippingThresholdPaise: number;
      estimatedDaysLabel: string;
    }>(
      `/shipping/check?state=${encodeURIComponent(state)}&pincode=${encodeURIComponent(
        pincode
      )}&subtotal_paise=${subtotalPaise}`
    ),
  validateCoupon: (code: string, subtotalPaise: number) =>
    request<{ code: string; description: string; discountPaise: number }>("/coupons/validate", {
      method: "POST",
      body: { code, subtotalPaise },
    }),
  createOrder: (
    payload: {
      customerName: string;
      customerEmail: string;
      customerPhone: string;
      shippingStreet: string;
      shippingLandmark?: string;
      shippingCity: string;
      shippingState: string;
      shippingPincode: string;
      couponCode?: string;
      customerNotes?: string;
      items: Array<{ variantId: number; quantity: number }>;
    },
    token?: string | null
  ) =>
    request<{ message: string; order: OrderRecord }>("/orders", {
      method: "POST",
      body: payload,
      token,
    }),
  trackOrder: (orderNumber: string) =>
    request<{ order: OrderRecord }>(`/tracking/${encodeURIComponent(orderNumber)}`),

  // Customer auth & account
  register: (payload: { name: string; email: string; phone?: string; password: string }) =>
    request<{ token: string; user: User; message: string }>("/auth/register", {
      method: "POST",
      body: payload,
    }),
  login: (email: string, password: string) =>
    request<{ token: string; user: User; message: string }>("/auth/login", {
      method: "POST",
      body: { email, password },
    }),
  forgotPassword: (email: string) =>
    request<{ message: string }>("/auth/forgot-password", { method: "POST", body: { email } }),
  resetPassword: (payload: { email: string; token: string; password: string }) =>
    request<{ message: string }>("/auth/reset-password", { method: "POST", body: payload }),
  me: (token: string) => request<{ user: User; addresses: UserAddress[] }>("/auth/me", { token }),
  updateProfile: (payload: { name: string; phone?: string; gstin?: string }, token: string) =>
    request<{ user: User; message: string }>("/auth/profile", {
      method: "PATCH",
      body: payload,
      token,
    }),
  addresses: (token: string) => request<{ addresses: UserAddress[] }>("/account/addresses", { token }),
  createAddress: (
    payload: {
      label: "Home" | "Work" | "Other";
      fullName: string;
      phone: string;
      street: string;
      landmark?: string;
      city: string;
      state: string;
      pincode: string;
      isDefault?: boolean;
    },
    token: string
  ) =>
    request<{ addresses: UserAddress[] }>("/account/addresses", {
      method: "POST",
      body: payload,
      token,
    }),
  setDefaultAddress: (id: number, token: string) =>
    request<{ addresses: UserAddress[] }>(`/account/addresses/${id}/default`, {
      method: "PATCH",
      token,
    }),
  deleteAddress: (id: number, token: string) =>
    request<{ addresses: UserAddress[] }>(`/account/addresses/${id}`, {
      method: "DELETE",
      token,
    }),
  wishlist: (token: string) =>
    request<{ items: Product[]; productIds: number[] }>("/account/wishlist", { token }),
  toggleWishlist: (productId: number, token: string) =>
    request<{ productId: number; inWishlist: boolean }>("/account/wishlist/toggle", {
      method: "POST",
      body: { productId },
      token,
    }),
  myOrders: (token: string) => request<{ orders: OrderRecord[] }>("/account/orders", { token }),
  submitReview: (
    payload: { productId: number; rating: number; title?: string; comment: string },
    token: string
  ) => request<{ message: string }>("/reviews", { method: "POST", body: payload, token }),

  // Admin API
  adminLogin: (email: string, password: string) =>
    request<{ token: string; user: User; message: string }>("/admin/login", {
      method: "POST",
      body: { email, password },
    }),
  adminDashboard: (token: string) =>
    request<{
      admin: User;
      kpis: {
        totalProducts: number;
        publishedProducts: number;
        draftProducts: number;
        proposedNames: number;
        pendingLabelProducts: number;
        unpricedProducts: number;
        lowStockAlerts: number;
        totalOrders: number;
        orderValuePaise: number;
        openEnquiries: number;
        pendingReviews: number;
        pendingReviewImages: number;
      };
      recentOrders: Array<{
        id: number;
        order_number: string;
        customer_name: string;
        shipping_city: string;
        total_paise: number;
        fulfilment_status: string;
        payment_gateway_status: string;
        created_at: string;
      }>;
      recentEnquiries: Array<{
        id: number;
        ticket_number: string;
        full_name: string;
        city: string;
        enquiry_type: string;
        status: string;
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
      recentLogs: Array<{
        id: number;
        action: string;
        entity_type: string;
        entity_id: string | null;
        staff_name: string | null;
        created_at: string;
      }>;
    }>("/admin/dashboard", { token }),
  adminMarkNotificationsRead: (token: string) =>
    request<{ message: string }>("/admin/notifications/read", { method: "POST", token }),
  adminProducts: (token: string) =>
    request<{ products: Product[] }>("/admin/products", { token }),
  adminCreateProduct: (payload: Record<string, unknown>, token: string) =>
    request<{ product: Product; message: string }>("/admin/products", {
      method: "POST",
      body: payload,
      token,
    }),
  adminUpdateProduct: (id: number, payload: Record<string, unknown>, token: string) =>
    request<{ product: Product; message: string }>(`/admin/products/${id}`, {
      method: "PUT",
      body: payload,
      token,
    }),
  adminUpdateCompliance: (id: number, payload: Record<string, unknown>, token: string) =>
    request<{ product: Product; message: string }>(`/admin/products/${id}/compliance`, {
      method: "PATCH",
      body: payload,
      token,
    }),
  adminArchiveProduct: (id: number, token: string) =>
    request<{ message: string }>(`/admin/products/${id}`, { method: "DELETE", token }),
  adminAddVariant: (productId: number, payload: Record<string, unknown>, token: string) =>
    request<{ message: string }>(`/admin/products/${productId}/variants`, {
      method: "POST",
      body: payload,
      token,
    }),
  adminUpdateVariant: (variantId: number, payload: Record<string, unknown>, token: string) =>
    request<{ message: string }>(`/admin/variants/${variantId}`, {
      method: "PUT",
      body: payload,
      token,
    }),
  adminDeleteVariant: (variantId: number, token: string) =>
    request<{ message: string }>(`/admin/variants/${variantId}`, {
      method: "DELETE",
      token,
    }),
  adminCategories: (token: string) =>
    request<{
      categories: Array<{
        id: number;
        name: string;
        slug: string;
        tagline: string | null;
        description: string | null;
        hero_image: string | null;
        promo_title: string | null;
        promo_copy: string | null;
        display_order: number;
        is_active: number;
        product_count: number;
      }>;
    }>("/admin/categories", { token }),
  adminSaveCategory: (id: number | null, payload: Record<string, unknown>, token: string) =>
    request<{ message: string }>(id ? `/admin/categories/${id}` : "/admin/categories", {
      method: id ? "PUT" : "POST",
      body: payload,
      token,
    }),
  adminBrands: (token: string) =>
    request<{ brands: Array<Record<string, unknown>> }>("/admin/brands", { token }),
  adminUpdateBrand: (id: number, payload: Record<string, unknown>, token: string) =>
    request<{ message: string }>(`/admin/brands/${id}`, {
      method: "PUT",
      body: payload,
      token,
    }),
  adminImages: (token: string) =>
    request<{
      images: Array<{
        id: number;
        product_id: number | null;
        image_url: string;
        image_role: "main" | "gallery" | "lifestyle" | "packaging" | "label" | "campaign" | "review";
        alt_text: string | null;
        review_status: "approved" | "pending_review" | "rejected";
        review_note: string | null;
        display_order: number;
        product_name: string | null;
        product_slug: string | null;
      }>;
    }>("/admin/images", { token }),
  adminUploadImage: (formData: FormData, token: string) =>
    request<{ image: Record<string, unknown> }>("/admin/images/upload", {
      method: "POST",
      formData,
      token,
    }),
  adminUpdateImage: (id: number, payload: Record<string, unknown>, token: string) =>
    request<{ message: string }>(`/admin/images/${id}`, {
      method: "PATCH",
      body: payload,
      token,
    }),
  adminDeleteImage: (id: number, token: string) =>
    request<{ message: string }>(`/admin/images/${id}`, { method: "DELETE", token }),
  adminInventory: (token: string) =>
    request<{
      inventory: Array<{
        variant_id: number;
        sku: string;
        variant_title: string;
        pack_size_label: string;
        price_paise: number | null;
        product_id: number;
        product_name: string;
        plain_name: string;
        publish_status: string;
        category_name: string;
        stock_on_hand: number;
        stock_reserved: number;
        low_stock_threshold: number;
        batch_number: string | null;
      }>;
      movements: Array<{
        id: number;
        sku: string;
        product_name: string;
        movement_type: string;
        quantity_change: number;
        balance_after: number;
        notes: string | null;
        admin_name: string | null;
        created_at: string;
      }>;
    }>("/admin/inventory", { token }),
  adminAdjustInventory: (
    payload: {
      variantId: number;
      movementType?: string;
      quantityChange: number;
      notes?: string;
      lowStockThreshold?: number;
      batchNumber?: string;
    },
    token: string
  ) =>
    request<{ stockOnHand: number; message: string }>("/admin/inventory/adjust", {
      method: "POST",
      body: payload,
      token,
    }),
  adminOrders: (token: string) =>
    request<{ orders: OrderRecord[] }>("/admin/orders", { token }),
  adminUpdateOrder: (id: number, payload: Record<string, unknown>, token: string) =>
    request<{ order: OrderRecord; message: string }>(`/admin/orders/${id}`, {
      method: "PATCH",
      body: payload,
      token,
    }),
  adminEnquiries: (token: string) =>
    request<{ enquiries: ContactEnquiry[] }>("/admin/enquiries", { token }),
  adminUpdateEnquiry: (id: number, payload: Record<string, unknown>, token: string) =>
    request<{ message: string }>(`/admin/enquiries/${id}`, {
      method: "PATCH",
      body: payload,
      token,
    }),
  adminCustomers: (token: string) =>
    request<{
      customers: Array<{
        id: number;
        name: string;
        email: string;
        phone: string | null;
        gstin: string | null;
        status: "active" | "inactive" | "flagged";
        created_at: string;
        total_orders: number;
        total_spend_paise: number;
      }>;
    }>("/admin/customers", { token }),
  adminUpdateCustomer: (id: number, status: "active" | "inactive" | "flagged", token: string) =>
    request<{ message: string }>(`/admin/customers/${id}`, {
      method: "PATCH",
      body: { status },
      token,
    }),
  adminDeleteCustomer: (id: number, token: string) =>
    request<{ message: string }>(`/admin/customers/${id}`, {
      method: "DELETE",
      token,
    }),
  adminCoupons: (token: string) =>
    request<{ coupons: CouponRecord[] }>("/admin/coupons", { token }),
  adminSaveCoupon: (id: number | null, payload: Record<string, unknown>, token: string) =>
    request<{ message: string }>(id ? `/admin/coupons/${id}` : "/admin/coupons", {
      method: id ? "PUT" : "POST",
      body: payload,
      token,
    }),
  adminDeleteCoupon: (id: number, token: string) =>
    request<{ message: string }>(`/admin/coupons/${id}`, { method: "DELETE", token }),
  adminReviews: (token: string) =>
    request<{ reviews: ProductReview[] }>("/admin/reviews", { token }),
  adminUpdateReview: (id: number, status: "approved" | "rejected" | "pending", token: string) =>
    request<{ message: string }>(`/admin/reviews/${id}`, {
      method: "PATCH",
      body: { status },
      token,
    }),
  adminCms: (token: string) =>
    request<{
      banners: StorefrontBanner[];
      sections: Array<Record<string, unknown>>;
      gallery: GalleryItem[];
      pages: Array<{
        id: number;
        slug: string;
        title: string;
        subtitle: string | null;
        sections_json: string;
        status: "published" | "draft";
        client_approval_note: string | null;
        updated_at: string;
      }>;
      settings: Array<{
        id: number;
        setting_key: string;
        setting_value: string;
        setting_group: string;
        setting_label: string;
      }>;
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
    }>("/admin/cms", { token }),
  adminSaveBanner: (id: number | null, payload: Record<string, unknown>, token: string) =>
    request<{ message: string }>(id ? `/admin/banners/${id}` : "/admin/banners", {
      method: id ? "PUT" : "POST",
      body: payload,
      token,
    }),
  adminDeleteBanner: (id: number, token: string) =>
    request<{ message: string }>(`/admin/banners/${id}`, { method: "DELETE", token }),
  adminUpdateSection: (sectionKey: string, payload: Record<string, unknown>, token: string) =>
    request<{ message: string }>(`/admin/sections/${encodeURIComponent(sectionKey)}`, {
      method: "PUT",
      body: payload,
      token,
    }),
  adminReorderSections: (order: string[], token: string) =>
    request<{ message: string }>("/admin/sections/reorder", {
      method: "POST",
      body: { order },
      token,
    }),
  adminAddGalleryItem: (payload: Record<string, unknown>, token: string) =>
    request<{ message: string }>("/admin/gallery", {
      method: "POST",
      body: payload,
      token,
    }),
  adminUpdateGalleryItem: (id: number, payload: Record<string, unknown>, token: string) =>
    request<{ message: string }>(`/admin/gallery/${id}`, {
      method: "PUT",
      body: payload,
      token,
    }),
  adminReorderGallery: (ids: number[], token: string) =>
    request<{ message: string }>("/admin/gallery/reorder", {
      method: "POST",
      body: { ids },
      token,
    }),
  adminDeleteGalleryItem: (id: number, token: string) =>
    request<{ message: string }>(`/admin/gallery/${id}`, { method: "DELETE", token }),
  adminNewsletter: (token: string) =>
    request<{
      subscribers: Array<{
        id: number;
        email: string;
        status: "subscribed" | "unsubscribed";
        subscribed_at: string;
      }>;
    }>("/admin/newsletter", { token }),
  adminUpdateNewsletter: (
    id: number,
    status: "subscribed" | "unsubscribed",
    token: string
  ) =>
    request<{ message: string }>(`/admin/newsletter/${id}`, {
      method: "PATCH",
      body: { status },
      token,
    }),
  adminDeleteNewsletter: (id: number, token: string) =>
    request<{ message: string }>(`/admin/newsletter/${id}`, { method: "DELETE", token }),
  adminUpdatePage: (slug: string, payload: Record<string, unknown>, token: string) =>
    request<{ message: string }>(`/admin/pages/${encodeURIComponent(slug)}`, {
      method: "PUT",
      body: payload,
      token,
    }),
  adminUpdateSettings: (
    payload: {
      settings?: Record<string, string>;
      shippingZones?: Array<Record<string, unknown>>;
    },
    token: string
  ) =>
    request<{ message: string }>("/admin/settings", {
      method: "PUT",
      body: payload,
      token,
    }),
  adminStaff: (token: string) =>
    request<{
      roles: Array<{
        id: number;
        name: string;
        slug: string;
        description: string;
        permissions: string[];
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
    }>("/admin/staff", { token }),
  adminCreateStaff: (payload: Record<string, unknown>, token: string) =>
    request<{ message: string }>("/admin/staff", { method: "POST", body: payload, token }),
  adminUpdateStaff: (id: number, payload: Record<string, unknown>, token: string) =>
    request<{ message: string }>(`/admin/staff/${id}`, { method: "PATCH", body: payload, token }),
  adminDeleteStaff: (id: number, token: string) =>
    request<{ message: string }>(`/admin/staff/${id}`, { method: "DELETE", token }),
  adminReports: (token: string) =>
    request<{
      salesByCategory: Array<{
        category_name: string;
        orders_count: number;
        units_sold: number;
        revenue_paise: number;
      }>;
      enquiriesByType: Array<{ enquiry_type: string; total: number; resolved: number }>;
      inventorySummary: Array<{
        category_name: string;
        variants_count: number;
        total_units: number;
        low_stock_variants: number;
      }>;
    }>("/admin/reports", { token }),
  adminAuditLogs: (token: string) =>
    request<{
      logs: Array<{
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
    }>("/admin/audit-logs", { token }),
};
