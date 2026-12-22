"use client";

import { create } from "zustand";
import { floofApi, type BootstrapPayload } from "@/lib/api";

interface StorefrontDataState {
  data: BootstrapPayload | null;
  isLoading: boolean;
  error: string | null;
  loadedAt: number | null;
  loadBootstrap: (force?: boolean) => Promise<void>;
}

export const useStorefrontData = create<StorefrontDataState>()((set, get) => ({
  data: null,
  isLoading: false,
  error: null,
  loadedAt: null,

  loadBootstrap: async (force = false) => {
    const { data, isLoading, loadedAt } = get();
    if (isLoading) return;
    if (!force && data && loadedAt && Date.now() - loadedAt < 60_000) {
      return;
    }

    set({ isLoading: true, error: null });
    try {
      const payload = await floofApi.bootstrap();
      set({
        data: payload,
        isLoading: false,
        error: null,
        loadedAt: Date.now(),
      });
    } catch (err) {
      set({
        isLoading: false,
        error: err instanceof Error ? err.message : "Could not load PRIMOVA Foods storefront data.",
      });
    }
  },
}));
