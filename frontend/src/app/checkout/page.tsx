"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, Clock, CreditCard, ShieldCheck, Tag, X } from "lucide-react";
import { useCart } from "@/hooks/useCart";
import { useCustomerAuth } from "@/hooks/useCustomerAuth";
import { floofApi } from "@/lib/api";
import { formatPricePaise } from "@/lib/formatters";
import { useToast } from "@/hooks/useToast";

const INDIAN_STATES = [
  "Delhi",
  "Maharashtra",
  "Karnataka",
  "Haryana",
  "Uttar Pradesh",
  "Tamil Nadu",
  "Telangana",
  "West Bengal",
  "Gujarat",
  "Rajasthan",
  "Punjab",
  "Kerala",
  "Madhya Pradesh",
  "Bihar",
  "Odisha",
  "Assam",
  "Chandigarh",
  "Goa",
  "Other Indian State/UT",
];

export default function CheckoutPage() {
  const router = useRouter();
  const {
    items,
    subtotalPaise,
    couponCode,
    discountPaise,
    applyCoupon,
    removeCoupon,
    clearCart,
  } = useCart();
  const { user, token, addresses } = useCustomerAuth();
  const { addToast } = useToast();

  const [mounted, setMounted] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [street, setStreet] = useState("");
  const [landmark, setLandmark] = useState("");
  const [city, setCity] = useState("");
  const [stateName, setStateName] = useState("Delhi");
  const [pincode, setPincode] = useState("");
  const [customerNotes, setCustomerNotes] = useState("");
  const [couponInput, setCouponInput] = useState("");
  const [shippingPaise, setShippingPaise] = useState(0);
  const [shippingZone, setShippingZone] = useState("Pan-India Delivery");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    if (user) {
      setCustomerName((v) => v || user.name);
      setCustomerEmail((v) => v || user.email);
      setCustomerPhone((v) => v || user.phone || "");
    }
    const defAddr = addresses.find((a) => Boolean(a.is_default)) ?? addresses[0];
    if (defAddr) {
      setCustomerName((v) => v || defAddr.full_name);
      setCustomerPhone((v) => v || defAddr.phone);
      setStreet((v) => v || defAddr.street_line1);
      setLandmark((v) => v || defAddr.landmark || "");
      setCity((v) => v || defAddr.city);
      setStateName(defAddr.state || "Delhi");
      setPincode((v) => v || defAddr.pincode);
    }
  }, [mounted, user, addresses]);

  const subtotal = mounted ? subtotalPaise() : 0;
  const discount = mounted ? Math.min(subtotal, discountPaise) : 0;

  useEffect(() => {
    if (!mounted) return;
    floofApi
      .checkShipping(stateName, pincode, Math.max(0, subtotal - discount))
      .then((res) => {
        setShippingPaise(res.shippingPaise);
        setShippingZone(res.zoneName);
      })
      .catch(() => {});
  }, [mounted, stateName, pincode, subtotal, discount]);

  if (!mounted) {
    return <div className="mx-auto max-w-6xl px-4 py-12 font-mono text-sm">Loading checkout...</div>;
  }

  const finalTotal = Math.max(0, subtotal - discount) + shippingPaise;

  const handleCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await applyCoupon(couponInput);
    addToast(res.ok ? "Coupon applied" : "Coupon error", res.message, res.ok ? "success" : "warning");
    if (res.ok) setCouponInput("");
  };

  const handleSaveOrderRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(pincode)) {
      addToast("Invalid PIN code", "Please enter a valid 6-digit Indian PIN code.", "warning");
      return;
    }
    if (items.length === 0) {
      addToast("Empty cart", "Add priced products before placing an order request.", "warning");
      return;
    }

    setSubmitting(true);
    try {
      const res = await floofApi.createOrder(
        {
          customerName: customerName.trim(),
          customerEmail: customerEmail.trim(),
          customerPhone: customerPhone.trim(),
          shippingStreet: street.trim(),
          shippingLandmark: landmark.trim() || undefined,
          shippingCity: city.trim(),
          shippingState: stateName,
          shippingPincode: pincode.trim(),
          couponCode: couponCode || undefined,
          customerNotes: customerNotes.trim() || undefined,
          items: items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
        },
        token
      );
      clearCart();
      addToast("Order request recorded!", `Order ID: ${res.order.order_number}`, "success");
      router.push(`/track-order?order=${encodeURIComponent(res.order.order_number)}&created=1`);
    } catch (err) {
      addToast(
        "Checkout error",
        err instanceof Error ? err.message : "Could not record order request.",
        "warning"
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="font-mono text-xs font-black uppercase tracking-widest text-floof-red">
            Floof™ Checkout
          </span>
          <h1 className="font-display text-4xl sm:text-5xl text-floof-plum">Checkout</h1>
        </div>
        <Link href="/cart" className="floof-btn-secondary py-2 px-4 text-xs">
          <ArrowLeft className="h-4 w-4" /> Back to Cart
        </Link>
      </div>

      {items.length === 0 ? (
        <div className="rounded-3xl border-2 border-floof-brown bg-floof-paper p-10 text-center shadow-retro space-y-4">
          <h2 className="font-display text-2xl text-floof-plum">Your cart is empty</h2>
          <p className="text-sm text-floof-brown/80">
            Add priced Floof™ items before proceeding to checkout.
          </p>
          <Link href="/shop" className="floof-btn-primary text-xs">
            Browse Products
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSaveOrderRequest} className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Left: Shipping & Mandatory Payment Gateway Coming Soon Notice */}
          <div className="lg:col-span-7 space-y-6">
            {/* Customer & Address Card */}
            <div className="rounded-4xl border-3 border-floof-brown bg-floof-paper p-6 sm:p-8 shadow-retro space-y-5">
              <h2 className="font-display text-2xl text-floof-plum">
                1. Customer &amp; Shipping Details
              </h2>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block font-mono text-[11px] font-black uppercase mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3.5 py-2.5 text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[11px] font-black uppercase mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="+91 98XXXXXXXX"
                    className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3.5 py-2.5 text-sm font-semibold"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-mono text-[11px] font-black uppercase mb-1">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3.5 py-2.5 text-sm font-semibold"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-mono text-[11px] font-black uppercase mb-1">
                    Street Address / House / Apartment *
                  </label>
                  <input
                    type="text"
                    required
                    value={street}
                    onChange={(e) => setStreet(e.target.value)}
                    className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3.5 py-2.5 text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[11px] font-black uppercase mb-1">
                    Landmark (Optional)
                  </label>
                  <input
                    type="text"
                    value={landmark}
                    onChange={(e) => setLandmark(e.target.value)}
                    className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3.5 py-2.5 text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[11px] font-black uppercase mb-1">
                    PIN Code (6 Digits) *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value.replace(/\D+/g, ""))}
                    placeholder="110007"
                    className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3.5 py-2.5 font-mono text-sm font-bold"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[11px] font-black uppercase mb-1">
                    City *
                  </label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3.5 py-2.5 text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="block font-mono text-[11px] font-black uppercase mb-1">
                    State / UT *
                  </label>
                  <select
                    value={stateName}
                    onChange={(e) => setStateName(e.target.value)}
                    className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3.5 py-2.5 text-sm font-bold"
                  >
                    {INDIAN_STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-mono text-[11px] font-black uppercase mb-1">
                    Order Notes (Optional)
                  </label>
                  <textarea
                    rows={2}
                    value={customerNotes}
                    onChange={(e) => setCustomerNotes(e.target.value)}
                    placeholder="Delivery preference or enquiry note..."
                    className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3.5 py-2 text-sm font-semibold"
                  />
                </div>
              </div>
            </div>

            {/* MANDATORY PAYMENT GATEWAY — COMING SOON PANEL */}
            <div
              data-testid="payment-coming-soon-panel"
              className="rounded-4xl border-3 border-floof-brown bg-floof-plum p-6 sm:p-8 text-floof-cream shadow-retro-lg space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <CreditCard className="h-6 w-6 text-floof-yellow" />
                  <h2 className="font-display text-2xl text-floof-yellow">
                    2. Payment Gateway
                  </h2>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-floof-brown bg-floof-yellow px-3.5 py-1 font-mono text-xs font-black uppercase text-floof-brown">
                  <Clock className="h-3.5 w-3.5" /> Coming Soon
                </span>
              </div>

              <div className="rounded-2xl border-2 border-floof-yellow/60 bg-floof-plumDeep p-5 space-y-2">
                <p className="font-mono text-sm font-black uppercase tracking-wider text-floof-yellow">
                  ONLINE PAYMENTS COMING SOON
                </p>
                <p className="text-sm leading-relaxed text-floof-cream/90">
                  Online payment checkout is currently under scheduled activation for Floof™ by
                  M/s Primova Foods. No third-party payment gateway is active yet, and we do not
                  accept card, UPI, or netbanking inputs on this screen.
                </p>
                <p className="text-xs text-floof-pink font-semibold pt-1">
                  Submitting this form records your order request in our database (`Payment Status:
                  Coming Soon`) with a trackable Order ID—no fake charge or simulated payment is
                  performed.
                </p>
              </div>
            </div>
          </div>

          {/* Right: Summary & Submit */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-4xl border-3 border-floof-brown bg-floof-paper p-6 shadow-retro space-y-5 sticky top-24">
              <h2 className="font-display text-2xl text-floof-plum">Order Summary</h2>

              <div className="max-h-64 space-y-2.5 overflow-y-auto pr-1">
                {items.map((item) => (
                  <div
                    key={item.variantId}
                    className="flex items-center justify-between gap-2 rounded-2xl border border-floof-brown/20 bg-floof-ivory px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-extrabold text-floof-plum truncate">
                        {item.name} × {item.quantity}
                      </p>
                      <p className="font-mono text-[10px] text-floof-brown/75">
                        {item.packSizeLabel}
                      </p>
                    </div>
                    <span className="font-mono font-black text-floof-brown">
                      {formatPricePaise(item.pricePaise * item.quantity)}
                    </span>
                  </div>
                ))}
              </div>

              {/* Coupon form */}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Coupon code"
                  className="flex-1 rounded-xl border-2 border-floof-brown bg-floof-ivory px-3 py-2 font-mono text-xs font-bold uppercase"
                />
                <button
                  type="button"
                  onClick={handleCoupon}
                  className="floof-btn-secondary py-2 px-4 text-xs"
                >
                  Apply
                </button>
              </div>
              {couponCode && (
                <div className="flex items-center justify-between rounded-xl border border-emerald-700 bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-900">
                  <span className="inline-flex items-center gap-1.5">
                    <Tag className="h-3.5 w-3.5" /> {couponCode} applied
                  </span>
                  <button type="button" onClick={removeCoupon}>
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}

              <div className="space-y-2 border-t-2 border-dashed border-floof-brown/25 pt-4 text-sm font-bold">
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
                  <span>Shipping ({shippingZone})</span>
                  <span className="font-mono">
                    {shippingPaise === 0 ? "Free / Policy Pending" : formatPricePaise(shippingPaise)}
                  </span>
                </div>
                <div className="flex justify-between border-t-2 border-floof-brown pt-3 text-lg font-black text-floof-plum">
                  <span>Final Total</span>
                  <span className="font-mono">{formatPricePaise(finalTotal)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full floof-btn-primary py-4 text-xs"
              >
                <CheckCircle2 className="h-4 w-4" />
                {submitting ? "Recording Order Request..." : "Save Order Request (Payments Coming Soon)"}
              </button>

              <p className="flex items-center justify-center gap-1.5 text-[11px] font-bold text-floof-brown/75">
                <ShieldCheck className="h-4 w-4 text-emerald-700" />
                No card or UPI payment is collected right now.
              </p>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
