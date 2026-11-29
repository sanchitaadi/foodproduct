"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { floofApi } from "@/lib/api";
import type { OrderRecord, User, UserAddress } from "@/types/floof";

interface CustomerAuthState {
  user: User | null;
  token: string | null;
  addresses: UserAddress[];
  orders: OrderRecord[];
  isLoading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (payload: { name: string; email: string; phone?: string; password: string }) => Promise<User>;
  refreshAccount: () => Promise<void>;
  logout: () => void;
}

export const useCustomerAuth = create<CustomerAuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      addresses: [],
      orders: [],
      isLoading: false,

      login: async (email, password) => {
        set({ isLoading: true });
        try {
          const res = await floofApi.login(email, password);
          set({ user: res.user, token: res.token, isLoading: false });
          await get().refreshAccount();
          return res.user;
        } catch (err) {
          set({ isLoading: false });
          throw err;
        }
      },

      register: async (payload) => {
        set({ isLoading: true });
        try {
          const res = await floofApi.register(payload);
          set({ user: res.user, token: res.token, isLoading: false });
          return res.user;
        } catch (err) {
          set({ isLoading: false });
          throw err;
        }
      },

      refreshAccount: async () => {
        const token = get().token;
        if (!token) return;
        try {
          const [meRes, ordersRes] = await Promise.all([
            floofApi.me(token),
            floofApi.myOrders(token),
          ]);
          set({
            user: meRes.user,
            addresses: meRes.addresses,
            orders: ordersRes.orders,
          });
        } catch {
          set({ user: null, token: null, addresses: [], orders: [] });
        }
      },

      logout: () => {
        set({ user: null, token: null, addresses: [], orders: [] });
      },
    }),
    {
      name: "floof-customer-auth",
      partialize: (state) => ({
        user: state.user,
        token: state.token,
      }),
    }
  )
);
