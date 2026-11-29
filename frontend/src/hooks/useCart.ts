"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { floofApi } from "@/lib/api";
import type { CartItem, Product, ProductVariant } from "@/types/floof";

interface CartState {
  items: CartItem[];
  isOpen: boolean;
  couponCode: string | null;
  discountPaise: number;
  couponDescription: string | null;
  openCart: () => void;
  closeCart: () => void;
  addItem: (
    product: Product,
    variant: ProductVariant,
    quantity?: number
  ) => { ok: boolean; reason?: string };
  updateQuantity: (variantId: number, quantity: number) => void;
  removeItem: (variantId: number) => void;
  clearCart: () => void;
  applyCoupon: (code: string) => Promise<{ ok: boolean; message: string }>;
  removeCoupon: () => void;
  subtotalPaise: () => number;
  totalCount: () => number;
}

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,
      couponCode: null,
      discountPaise: 0,
      couponDescription: null,

      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),

      addItem: (product, variant, quantity = 1) => {
        if (variant.pricePaise === null || variant.pricePaise <= 0) {
          return {
            ok: false,
            reason: "Pricing for this pack awaits final printed label approval.",
          };
        }
        if (variant.availableStock <= 0) {
          return { ok: false, reason: "This pack is currently out of stock." };
        }

        const existing = get().items.find((i) => i.variantId === variant.id);
        const desiredQty = (existing?.quantity ?? 0) + quantity;
        const clampedQty = Math.min(desiredQty, variant.availableStock);

        if (existing) {
          set({
            items: get().items.map((i) =>
              i.variantId === variant.id
                ? {
                    ...i,
                    quantity: clampedQty,
                    pricePaise: variant.pricePaise!,
                    mrpPaise: variant.mrpPaise,
                    maxStock: variant.availableStock,
                  }
                : i
            ),
            isOpen: true,
          });
        } else {
          const item: CartItem = {
            variantId: variant.id,
            productId: product.id,
            slug: product.slug,
            name: product.name,
            plainName: product.plainName,
            variantTitle: variant.title,
            packSizeLabel: variant.packSizeLabel,
            sku: variant.sku,
            pricePaise: variant.pricePaise,
            mrpPaise: variant.mrpPaise,
            image: product.primaryImage,
            categorySlug: product.category.slug,
            quantity: clampedQty,
            maxStock: variant.availableStock,
          };
          set({ items: [...get().items, item], isOpen: true });
        }

        return { ok: true };
      },

      updateQuantity: (variantId, quantity) => {
        if (quantity <= 0) {
          set({
            items: get().items.filter((i) => i.variantId !== variantId),
          });
          return;
        }
        set({
          items: get().items.map((i) =>
            i.variantId === variantId
              ? { ...i, quantity: Math.min(quantity, Math.max(1, i.maxStock)) }
              : i
          ),
        });
      },

      removeItem: (variantId) => {
        set({
          items: get().items.filter((i) => i.variantId !== variantId),
        });
      },

      clearCart: () =>
        set({
          items: [],
          couponCode: null,
          discountPaise: 0,
          couponDescription: null,
        }),

      applyCoupon: async (code) => {
        const clean = code.trim().toUpperCase();
        if (!clean) {
          return { ok: false, message: "Enter a coupon code." };
        }
        const subtotal = get().subtotalPaise();
        try {
          const res = await floofApi.validateCoupon(clean, subtotal);
          set({
            couponCode: res.code,
            discountPaise: res.discountPaise,
            couponDescription: res.description,
          });
          return { ok: true, message: res.description || `Coupon ${res.code} applied.` };
        } catch (err) {
          const message = err instanceof Error ? err.message : "Could not validate coupon.";
          return { ok: false, message };
        }
      },

      removeCoupon: () =>
        set({
          couponCode: null,
          discountPaise: 0,
          couponDescription: null,
        }),

      subtotalPaise: () =>
        get().items.reduce((sum, item) => sum + item.pricePaise * item.quantity, 0),

      totalCount: () => get().items.reduce((sum, item) => sum + item.quantity, 0),
    }),
    {
      name: "floof-cart-storage",
      partialize: (state) => ({
        items: state.items,
        couponCode: state.couponCode,
        discountPaise: state.discountPaise,
        couponDescription: state.couponDescription,
      }),
    }
  )
);
