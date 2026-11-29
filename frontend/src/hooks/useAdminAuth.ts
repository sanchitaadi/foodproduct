"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { floofApi } from "@/lib/api";
import type { User } from "@/types/floof";

interface AdminAuthState {
  adminUser: User | null;
  token: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<User>;
  refreshSession: () => Promise<User | null>;
  logout: () => void;
  hasPermission: (permission: string) => boolean;
}

export const useAdminAuth = create<AdminAuthState>()(
  persist(
    (set, get) => ({
      adminUser: null,
      token: null,
      isLoading: false,

      login: async (email, password) => {
        set({ isLoading: true });
        try {
          const res = await floofApi.adminLogin(email, password);
          set({ adminUser: res.user, token: res.token, isLoading: false });
          return res.user;
        } catch (err) {
          set({ isLoading: false });
          throw err;
        }
      },

      refreshSession: async () => {
        const token = get().token;
        if (!token) return null;
        try {
          const res = await floofApi.me(token);
          if (res.user.role !== "staff") {
            set({ adminUser: null, token: null });
            return null;
          }
          set({ adminUser: res.user });
          return res.user;
        } catch {
          set({ adminUser: null, token: null });
          return null;
        }
      },

      logout: () => set({ adminUser: null, token: null }),

      hasPermission: (permission) => {
        const user = get().adminUser;
        if (!user || user.role !== "staff") return false;
        if (user.staffRole?.slug === "super_admin") return true;
        return user.permissions.includes(permission);
      },
    }),
    {
      name: "floof-admin-auth",
      partialize: (state) => ({
        adminUser: state.adminUser,
        token: state.token,
      }),
    }
  )
);
