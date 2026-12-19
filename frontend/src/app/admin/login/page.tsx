"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, ShieldCheck } from "lucide-react";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import { useToast } from "@/hooks/useToast";
import { FloofLogo } from "@/components/floof/FloofLogo";

export default function AdminLoginPage() {
  const router = useRouter();
  const { login, isLoading } = useAdminAuth();
  const { addToast } = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const user = await login(email.trim(), password);
      addToast("Staff session active", `Signed in as ${user.name} (${user.staffRole?.name || "Staff"})`, "success");
      router.push("/admin");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unauthorized or invalid credentials.");
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#180A14] px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border-2 border-floof-yellow/50 bg-[#24101D] p-7 sm:p-9 text-floof-cream shadow-2xl space-y-6">
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <FloofLogo variant="sticker" size="md" />
          </div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-floof-yellow/15 border border-floof-yellow/40 px-3 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-floof-yellow">
            <ShieldCheck className="h-3.5 w-3.5" /> Primova Foods RBAC Console
          </div>
          <h1 className="font-display text-3xl text-floof-cream">Admin Sign In</h1>
          <p className="text-xs text-floof-cream/70">
            Authorized M/s Primova Foods staff only. Customer accounts are strictly blocked.
          </p>
        </div>

        {error && (
          <div
            data-testid="admin-login-error"
            className="rounded-xl border border-floof-red bg-floof-red/20 px-4 py-3 text-xs font-bold text-red-200"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block font-mono text-[11px] font-bold uppercase tracking-wider text-floof-cream/80 mb-1">
              Staff Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@primovafoods.com"
              className="w-full rounded-xl border border-white/20 bg-[#140710] px-3.5 py-2.5 text-sm font-semibold text-white placeholder:text-white/35 focus:border-floof-yellow focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-mono text-[11px] font-bold uppercase tracking-wider text-floof-cream/80 mb-1">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-white/20 bg-[#140710] px-3.5 py-2.5 text-sm font-semibold text-white focus:border-floof-yellow focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full flex items-center justify-center gap-2 rounded-xl border-2 border-floof-brown bg-floof-yellow py-3 font-mono text-xs font-black uppercase tracking-wider text-floof-brown hover:bg-floof-orange transition disabled:opacity-50"
          >
            <Lock className="h-4 w-4" />
            {isLoading ? "Verifying Staff Session..." : "Sign In to Admin"}
          </button>
        </form>

        <div className="border-t border-white/10 pt-4 text-center text-xs text-floof-cream/65">
          <Link href="/" className="hover:text-floof-yellow underline">
            ← Return to Primova Foods Storefront
          </Link>
        </div>
      </div>
    </div>
  );
}
