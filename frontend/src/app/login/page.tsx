"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogIn, ArrowRight } from "lucide-react";
import { useCustomerAuth } from "@/hooks/useCustomerAuth";
import { useToast } from "@/hooks/useToast";
import { FloofLogo } from "@/components/floof/FloofLogo";

export default function LoginPage() {
  const router = useRouter();
  const { login, isLoading } = useCustomerAuth();
  const { addToast } = useToast();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const user = await login(email.trim(), password);
      addToast(`Welcome back, ${user.name}!`, undefined, "success");
      router.push("/account");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Invalid login credentials.";
      setError(msg);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-md flex-col justify-center px-4 py-12 sm:py-16">
      <div className="rounded-4xl border-3 border-floof-brown bg-floof-paper p-6 sm:p-8 shadow-retro space-y-6">
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <FloofLogo variant="plum" size="md" />
          </div>
          <h1 className="font-display text-3xl text-floof-plum">Customer Sign In</h1>
          <p className="text-xs font-semibold text-floof-brown/75">
            Access your Primova Foods wishlist, saved addresses, and order tracking history.
          </p>
        </div>

        {error && (
          <div className="rounded-2xl border-2 border-floof-red bg-floof-red/10 px-4 py-3 text-xs font-bold text-floof-red">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block font-mono text-[11px] font-black uppercase mb-1">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3.5 py-2.5 text-sm font-semibold"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="font-mono text-[11px] font-black uppercase">Password</label>
              <Link
                href="/forgot-password"
                className="font-mono text-[11px] font-bold text-floof-blue hover:underline"
              >
                Forgot password?
              </Link>
            </div>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3.5 py-2.5 text-sm font-semibold"
            />
          </div>

          <button type="submit" disabled={isLoading} className="w-full floof-btn-primary py-3.5 text-xs">
            <LogIn className="h-4 w-4" />
            {isLoading ? "Signing In..." : "Sign In"}
          </button>
        </form>

        <div className="border-t border-floof-brown/15 pt-4 text-center text-xs font-bold">
          New to Primova Foods?{" "}
          <Link href="/register" className="text-floof-red hover:underline inline-flex items-center gap-1">
            Create an account <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
