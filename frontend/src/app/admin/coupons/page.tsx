"use client";

import React, { useEffect, useState } from "react";
import { Plus, Tag, Trash2 } from "lucide-react";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import { floofApi } from "@/lib/api";
import { formatPricePaise } from "@/lib/formatters";
import { useToast } from "@/hooks/useToast";
import type { CouponRecord } from "@/types/floof";

export default function AdminCouponsPage() {
  const { token } = useAdminAuth();
  const { addToast } = useToast();
  const [coupons, setCoupons] = useState<CouponRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [discountType, setDiscountType] = useState<"percentage" | "fixed_paise">("percentage");
  const [discountValue, setDiscountValue] = useState("10");
  const [minOrderRupees, setMinOrderRupees] = useState("0");

  const load = () => {
    if (!token) return;
    floofApi
      .adminCoupons(token)
      .then((res) => {
        setCoupons(res.coupons);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    try {
      const dval =
        discountType === "fixed_paise"
          ? Math.round(Number(discountValue) * 100)
          : Math.round(Number(discountValue));
      await floofApi.adminSaveCoupon(
        null,
        {
          code: code.trim().toUpperCase(),
          description,
          discountType,
          discountValue: dval,
          minOrderPaise: Math.round(Number(minOrderRupees || 0) * 100),
          isActive: true,
        },
        token
      );
      addToast("Coupon created", code.toUpperCase(), "success");
      setCode("");
      setDescription("");
      load();
    } catch (err) {
      addToast("Error creating coupon", err instanceof Error ? err.message : "Error", "warning");
    }
  };

  if (loading) return <div className="py-10 font-mono text-sm">Loading coupons...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-floof-plum">Promotions &amp; Coupons</h1>
        <p className="text-xs font-semibold text-floof-brown/75">
          Server-validated promo codes used during Cart &amp; Checkout.
        </p>
      </div>

      <form
        onSubmit={handleCreate}
        className="rounded-3xl border-2 border-floof-brown bg-white p-5 shadow-retro-sm grid grid-cols-1 gap-3 md:grid-cols-12 items-end text-xs"
      >
        <div className="md:col-span-2">
          <label className="block font-mono text-[10px] font-black uppercase mb-1">Code *</label>
          <input
            type="text"
            required
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="PRIMOVA10"
            className="w-full rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2 font-mono font-bold uppercase"
          />
        </div>
        <div className="md:col-span-4">
          <label className="block font-mono text-[10px] font-black uppercase mb-1">
            Description
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Welcome 10% off"
            className="w-full rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2"
          />
        </div>
        <div className="md:col-span-2">
          <label className="block font-mono text-[10px] font-black uppercase mb-1">Type</label>
          <select
            value={discountType}
            onChange={(e) => setDiscountType(e.target.value as "percentage" | "fixed_paise")}
            className="w-full rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2 font-bold"
          >
            <option value="percentage">Percentage (%)</option>
            <option value="fixed_paise">Flat Discount (₹)</option>
          </select>
        </div>
        <div className="md:col-span-2">
          <label className="block font-mono text-[10px] font-black uppercase mb-1">
            Value ({discountType === "percentage" ? "%" : "₹"})
          </label>
          <input
            type="number"
            required
            value={discountValue}
            onChange={(e) => setDiscountValue(e.target.value)}
            className="w-full rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2 font-mono font-bold"
          />
        </div>
        <div className="md:col-span-2">
          <label className="block font-mono text-[10px] font-black uppercase mb-1">
            Min Order (₹)
          </label>
          <input
            type="number"
            value={minOrderRupees}
            onChange={(e) => setMinOrderRupees(e.target.value)}
            className="w-full rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2 font-mono font-bold"
          />
        </div>
        <div className="md:col-span-12 flex justify-end pt-1">
          <button type="submit" className="floof-btn-primary py-2.5 px-5 text-xs">
            <Plus className="h-4 w-4 shrink-0" /> Create Coupon
          </button>
        </div>
      </form>

      <div className="space-y-3">
        {coupons.map((c) => (
          <div
            key={c.id}
            className="rounded-2xl border-2 border-floof-brown bg-white p-4 shadow-retro-sm flex flex-wrap items-center justify-between gap-4 text-xs"
          >
            <div>
              <span className="inline-flex items-center gap-1.5 font-mono text-base font-black text-floof-plum">
                <Tag className="h-4 w-4 text-floof-red" /> {c.code}
              </span>
              <p className="text-floof-brown/80">{c.description}</p>
              <p className="font-mono text-[11px] text-floof-brown/65">
                Discount:{" "}
                {c.discount_type === "percentage"
                  ? `${c.discount_value}%`
                  : formatPricePaise(c.discount_value)}{" "}
                • Min Order: {formatPricePaise(c.min_order_paise)} • Used: {c.used_count}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={async () => {
                  if (!token) return;
                  try {
                    await floofApi.adminSaveCoupon(
                      c.id,
                      {
                        code: c.code,
                        description: c.description,
                        discountType: c.discount_type,
                        discountValue: c.discount_value,
                        minOrderPaise: c.min_order_paise,
                        isActive: !c.is_active,
                      },
                      token
                    );
                    load();
                  } catch (err) {
                    addToast("Toggle failed", err instanceof Error ? err.message : "Error", "warning");
                  }
                }}
                className={`rounded-full px-3 py-1 font-mono text-[10px] font-bold uppercase ${
                  c.is_active ? "bg-emerald-100 text-emerald-900" : "bg-slate-200 text-slate-700"
                }`}
              >
                {c.is_active ? "Active" : "Inactive"}
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (!token) return;
                  try {
                    await floofApi.adminDeleteCoupon(c.id, token);
                    addToast("Coupon deleted", c.code, "info");
                    load();
                  } catch (err) {
                    addToast("Delete failed", err instanceof Error ? err.message : "Error", "warning");
                  }
                }}
                className="text-floof-brown/50 hover:text-floof-red p-1.5"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
