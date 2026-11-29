"use client";

import React, { useState } from "react";
import Link from "next/link";
import { KeyRound } from "lucide-react";
import { floofApi } from "@/lib/api";
import { useToast } from "@/hooks/useToast";

export default function ForgotPasswordPage() {
  const { addToast } = useToast();
  const [step, setStep] = useState<"request" | "reset">("request");
  const [email, setEmail] = useState("");
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await floofApi.forgotPassword(email.trim());
      setMessage(res.message);
      setStep("reset");
    } catch (err) {
      addToast("Error", err instanceof Error ? err.message : "Could not process request.", "warning");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await floofApi.resetPassword({
        email: email.trim(),
        token: token.trim(),
        password,
      });
      addToast("Password updated", res.message, "success");
      setMessage(res.message);
    } catch (err) {
      addToast("Reset failed", err instanceof Error ? err.message : "Invalid code.", "warning");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-md flex-col justify-center px-4 py-14">
      <div className="rounded-4xl border-3 border-floof-brown bg-floof-paper p-6 sm:p-8 shadow-retro space-y-5">
        <div className="flex items-center gap-2.5 text-floof-plum">
          <KeyRound className="h-6 w-6 text-floof-red" />
          <h1 className="font-display text-3xl">Reset Password</h1>
        </div>

        {message && (
          <div className="rounded-2xl border-2 border-floof-brown bg-floof-yellow/35 p-3.5 text-xs font-bold">
            {message}
          </div>
        )}

        {step === "request" ? (
          <form onSubmit={handleRequest} className="space-y-4">
            <div>
              <label className="block font-mono text-[11px] font-black uppercase mb-1">
                Registered Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3.5 py-2.5 text-sm font-semibold"
              />
            </div>
            <button type="submit" disabled={loading} className="w-full floof-btn-primary text-xs">
              {loading ? "Sending..." : "Request Reset Code"}
            </button>
          </form>
        ) : (
          <form onSubmit={handleReset} className="space-y-4">
            <div>
              <label className="block font-mono text-[11px] font-black uppercase mb-1">
                Reset Code from Email
              </label>
              <input
                type="text"
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3.5 py-2.5 font-mono text-sm font-bold"
              />
            </div>
            <div>
              <label className="block font-mono text-[11px] font-black uppercase mb-1">
                New Password (min 6 chars)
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
            <button type="submit" disabled={loading} className="w-full floof-btn-primary text-xs">
              {loading ? "Updating..." : "Update Password"}
            </button>
          </form>
        )}

        <div className="border-t border-floof-brown/15 pt-4 text-center text-xs font-bold">
          <Link href="/login" className="text-floof-blue hover:underline">
            Return to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
