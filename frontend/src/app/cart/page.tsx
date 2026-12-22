"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Minus, Plus, ShoppingBag, Tag, Trash2, X } from "lucide-react";
import { useCart } from "@/hooks/useCart";
import { floofApi } from "@/lib/api";
import { formatPricePaise } from "@/lib/formatters";
import { FloofProductVisual } from "@/components/floof/FloofPackArtwork";
import { useToast } from "@/hooks/useToast";

export default function CartPage() {
  const {
    items,
    updateQuantity,
    removeItem,
    subtotalPaise,
    couponCode,
    discountPaise,
    couponDescription,
    applyCoupon,
    removeCoupon,
  } = useCart();
  const { addToast } = useToast();

  const [mounted, setMounted] = useState(false);
  const [couponInput, setCouponInput] = useState("");
  const [pincodeInput, setPincodeInput] = useState("");
  const [shippingInfo, setShippingInfo] = useState<{
    shippingPaise: number;
    zoneName: string;
    estimatedDaysLabel: string;
  } | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const subtotal = mounted ? subtotalPaise() : 0;
  const discount = mounted ? Math.min(subtotal, discountPaise) : 0;

  useEffect(() => {
    if (!mounted) return;
    floofApi
      .checkShipping("", pincodeInput.trim(), Math.max(0, subtotal - discount))
      .then((res) =>
        setShippingInfo({
          shippingPaise: res.shippingPaise,
          zoneName: res.zoneName,
          estimatedDaysLabel: res.estimatedDaysLabel,
        })
      )
      .catch(() => {});
  }, [mounted, subtotal, discount, pincodeInput]);

  const handleCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await applyCoupon(couponInput);
    addToast(res.ok ? "Coupon applied" : "Coupon invalid", res.message, res.ok ? "success" : "warning");
    if (res.ok) setCouponInput("");
  };

  if (!mounted) {
    return <div className="mx-auto max-w-6xl px-4 py-12 font-mono text-sm">Loading cart...</div>;
  }

  const shippingPaise = shippingInfo?.shippingPaise ?? 0;
  const totalPaise = Math.max(0, subtotal - discount) + shippingPaise;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="font-mono text-xs font-black uppercase tracking-widest text-floof-red">
            M/s PRIMOVA Foods • Shopping Bag
          </span>
          <h1 className="font-display text-4xl sm:text-5xl text-floof-plum">Your Cart</h1>
        </div>
        <Link href="/shop" className="floof-btn-secondary py-2.5 px-5 text-xs">
          <ArrowLeft className="h-4 w-4" /> Continue Shopping
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="rounded-4xl border-3 border-floof-brown bg-floof-paper p-12 text-center shadow-retro space-y-4">
          <ShoppingBag className="mx-auto h-12 w-12 text-floof-plum" />
          <h2 className="font-display text-3xl text-floof-plum">Your cart is currently empty</h2>
          <p className="mx-auto max-w-md text-sm text-floof-brown/80">
            Browse PRIMOVA Foods Pancake Mixes, Milkshake Mixes, Mocktail Mixes, and Snack Seasonings to
            fill your pantry bag.
          </p>
          <Link href="/shop" className="floof-btn-primary text-xs">
            Explore Shop All
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Items list */}
          <div className="lg:col-span-8 space-y-4">
            {items.map((item) => (
              <div
                key={item.variantId}
                className="flex flex-col gap-4 rounded-3xl border-2 border-floof-brown bg-floof-paper p-4 shadow-retro-sm sm:flex-row sm:items-center"
              >
                <div className="h-24 w-24 shrink-0 overflow-hidden rounded-2xl border-2 border-floof-brown/40">
                  <FloofProductVisual
                    src={item.image}
                    alt={item.name}
                    name={item.name}
                    plainName={item.plainName}
                    categorySlug={item.categorySlug}
                    productSlug={item.slug}
                    packSizeLabel={item.packSizeLabel}
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <Link
                    href={`/product/${item.slug}`}
                    className="font-display text-xl text-floof-plum hover:underline"
                  >
                    {item.name}
                  </Link>
                  <p className="text-xs font-extrabold uppercase text-floof-brown/75">
                    {item.plainName}
                  </p>
                  <p className="mt-1 font-mono text-xs font-bold text-floof-blue">
                    {item.variantTitle} • {item.packSizeLabel}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-4 sm:justify-end">
                  <div className="inline-flex items-center rounded-xl border-2 border-floof-brown bg-floof-ivory">
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.variantId, item.quantity - 1)}
                      aria-label="Decrease quantity"
                      className="p-2 hover:bg-floof-yellow rounded-l-lg"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-8 text-center font-mono text-sm font-black">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                      aria-label="Increase quantity"
                      className="p-2 hover:bg-floof-yellow rounded-r-lg"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="text-right min-w-[85px]">
                    <div className="font-mono text-base font-black text-floof-plum">
                      {formatPricePaise(item.pricePaise * item.quantity)}
                    </div>
                    <div className="font-mono text-[10px] text-floof-brown/65">
                      {formatPricePaise(item.pricePaise)} each
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => removeItem(item.variantId)}
                    aria-label={`Remove ${item.name}`}
                    className="rounded-xl border border-floof-brown/30 p-2 text-floof-brown/60 hover:border-floof-red hover:text-floof-red"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Summary card */}
          <div className="lg:col-span-4">
            <div className="rounded-4xl border-3 border-floof-brown bg-floof-paper p-6 shadow-retro space-y-5">
              <h2 className="font-display text-2xl text-floof-plum">Order Summary</h2>

              {/* Coupon */}
              <form onSubmit={handleCoupon} className="space-y-2">
                <label className="font-mono text-[11px] font-black uppercase text-floof-brown/80">
                  Promo Coupon Code
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Enter coupon code"
                    className="flex-1 rounded-xl border-2 border-floof-brown bg-floof-ivory px-3 py-2 font-mono text-xs font-bold uppercase"
                  />
                  <button type="submit" className="floof-btn-secondary py-2 px-4 text-xs">
                    Apply
                  </button>
                </div>
                {couponCode && (
                  <div className="flex items-center justify-between rounded-xl border border-emerald-700 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-900">
                    <span className="inline-flex items-center gap-1.5">
                      <Tag className="h-3.5 w-3.5" /> {couponCode} ({couponDescription})
                    </span>
                    <button type="button" onClick={removeCoupon} aria-label="Remove coupon">
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </form>

              {/* Shipping check */}
              <div>
                <label className="font-mono text-[11px] font-black uppercase text-floof-brown/80">
                  Estimate Shipping (Indian PIN Code)
                </label>
                <input
                  type="text"
                  maxLength={6}
                  value={pincodeInput}
                  onChange={(e) => setPincodeInput(e.target.value.replace(/\D+/g, ""))}
                  placeholder="e.g. 110007"
                  className="mt-1 w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3 py-2 font-mono text-xs font-bold"
                />
                {shippingInfo && (
                  <p className="mt-1 font-mono text-[11px] text-floof-brown/75">
                    {shippingInfo.zoneName} ({shippingInfo.estimatedDaysLabel})
                  </p>
                )}
              </div>

              <div className="space-y-2 border-t-2 border-dashed border-floof-brown/20 pt-4 text-sm font-bold">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-mono">{formatPricePaise(subtotal)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount</span>
                    <span className="font-mono">-{formatPricePaise(discount)}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Shipping</span>
                  <span className="font-mono">
                    {shippingPaise === 0 ? "Free / Pending Policy" : formatPricePaise(shippingPaise)}
                  </span>
                </div>
                <div className="flex justify-between border-t-2 border-floof-brown pt-3 text-lg font-black text-floof-plum">
                  <span>Total</span>
                  <span className="font-mono">{formatPricePaise(totalPaise)}</span>
                </div>
              </div>

              <div className="rounded-xl border border-floof-brown/30 bg-floof-yellow/35 p-3 text-xs font-bold text-floof-brown">
                M/s PRIMOVA Foods • <strong>Soon you will be able to buy online</strong> — proceed
                to Checkout to view the payment notice or record an order request.
              </div>

              <Link href="/checkout" className="w-full floof-btn-primary py-3.5 text-xs text-center">
                Proceed to Checkout <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
