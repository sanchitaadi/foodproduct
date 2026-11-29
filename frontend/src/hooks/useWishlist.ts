"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { floofApi } from "@/lib/api";

interface WishlistState {
  productIds: number[];
  syncFromServer: (token: string) => Promise<void>;
  toggleWishlist: (productId: number, token?: string | null) => Promise<boolean>;
  isInWishlist: (productId: number) => boolean;
}

export const useWishlist = create<WishlistState>()(
  persist(
    (set, get) => ({
      productIds: [],

      syncFromServer: async (token) => {
        try {
          const res = await floofApi.wishlist(token);
          set({ productIds: res.productIds });
        } catch {
          // Keep existing local wishlist if offline or unauthenticated
        }
      },

      toggleWishlist: async (productId, token) => {
        const exists = get().productIds.includes(productId);
        const optimistic = exists
          ? get().productIds.filter((id) => id !== productId)
          : [...get().productIds, productId];
        set({ productIds: optimistic });

        if (token) {
          try {
            const res = await floofApi.toggleWishlist(productId, token);
            if (res.inWishlist && !get().productIds.includes(productId)) {
              set({ productIds: [...get().productIds, productId] });
            } else if (!res.inWishlist) {
              set({ productIds: get().productIds.filter((id) => id !== productId) });
            }
            return res.inWishlist;
          } catch {
            return !exists;
          }
        }
        return !exists;
      },

      isInWishlist: (productId) => get().productIds.includes(productId),
    }),
    {
      name: "floof-wishlist-storage",
    }
  )
);
