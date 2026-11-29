"use client";

import { create } from "zustand";
import type { Product } from "@/types/floof";

interface QuickViewState {
  selectedProduct: Product | null;
  isOpen: boolean;
  openQuickView: (product: Product) => void;
  closeQuickView: () => void;
}

export const useQuickView = create<QuickViewState>()((set) => ({
  selectedProduct: null,
  isOpen: false,

  openQuickView: (product) => {
    set({ selectedProduct: product, isOpen: true });
  },

  closeQuickView: () => {
    set({ selectedProduct: null, isOpen: false });
  },
}));
