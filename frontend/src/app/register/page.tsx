"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { UserPlus } from "lucide-react";
import { useCustomerAuth } from "@/hooks/useCustomerAuth";
import { useToast } from "@/hooks/useToast";
import { FloofLogo } from "@/components/floof/FloofLogo";

export default function RegisterPage() {
  const router = useRouter();
  const { register, isLoading } = useCustomerAuth();
  const { addToast } = useToast();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }
    try {
      const user = await register({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        password,
      });
      addToast("Account created!", `Welcome to PRIMOVA Foods, ${user.name}`, "success");
      router.push("/account");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not register account.");
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-md flex-col justify-center px-4 py-12 sm:py-16">
      <div className="rounded-4xl border-3 border-floof-brown bg-floof-paper p-6 sm:p-8 shadow-retro space-y-6">
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <FloofLogo variant="plum" size="md" />
          </div>
          <h1 className="font-display text-3xl text-floof-plum">Create Account</h1>
          <p className="text-xs font-semibold text-floof-brown/75">
            Save shipping addresses, manage your wishlist, and view order status updates.
          </p>
        </div>

        {error && (
          <div className="rounded-2xl border-2 border-floof-red bg-floof-red/10 px-4 py-3 text-xs font-bold text-floof-red">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block font-mono text-[11px] font-black uppercase mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3.5 py-2.5 text-sm font-semibold"
            />
          </div>
          <div>
            <label className="block font-mono text-[11px] font-black uppercase mb-1">
              Email Address *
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
            <label className="block font-mono text-[11px] font-black uppercase mb-1">
              Phone Number (Optional)
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98XXXXXXXX"
              className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3.5 py-2.5 text-sm font-semibold"
            />
          </div>
          <div>
            <label className="block font-mono text-[11px] font-black uppercase mb-1">
              Password (min 6 chars) *
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3.5 py-2.5 text-sm font-semibold"
            />
          </div>

          <button type="submit" disabled={isLoading} className="w-full floof-btn-primary py-3.5 text-xs">
            <UserPlus className="h-4 w-4" />
            {isLoading ? "Creating Account..." : "Register"}
          </button>
        </form>

        <div className="border-t border-floof-brown/15 pt-4 text-center text-xs font-bold">
          Already registered?{" "}
          <Link href="/login" className="text-floof-blue hover:underline">
            Sign in
          </Link>
        </div>
      </div>
    </div>
  );
}
