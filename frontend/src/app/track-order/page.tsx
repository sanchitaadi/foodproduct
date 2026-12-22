"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, Clock, ExternalLink, PackageSearch, Truck } from "lucide-react";
import { floofApi } from "@/lib/api";
import { formatIndianDate, formatPricePaise } from "@/lib/formatters";
import type { OrderRecord } from "@/types/floof";

function TrackOrderContent() {
  const searchParams = useSearchParams();
  const initialOrder = searchParams.get("order") || "";
  const isNewlyCreated = searchParams.get("created") === "1";

  const [orderInput, setOrderInput] = useState(initialOrder);
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lookup = async (orderNumber: string) => {
    const clean = orderNumber.trim().toUpperCase();
    if (!clean) return;
    setLoading(true);
    setError(null);
    try {
      const res = await floofApi.trackOrder(clean);
      setOrder(res.order);
    } catch (err) {
      setOrder(null);
      setError(err instanceof Error ? err.message : "Order not found.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialOrder) {
      setOrderInput(initialOrder);
      lookup(initialOrder);
    }
  }, [initialOrder]);

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 space-y-8">
      <div className="rounded-4xl border-3 border-floof-brown bg-floof-paper p-6 sm:p-9 shadow-retro space-y-4">
        <div className="flex items-center gap-2.5 text-floof-plum">
          <PackageSearch className="h-7 w-7 text-floof-red" />
          <h1 className="font-display text-4xl">Order Tracking</h1>
        </div>
        <p className="text-sm font-medium text-floof-brown/85">
          Enter your PRIMOVA Foods Order Number (e.g. from your Checkout confirmation) to view genuine
          fulfilment status and courier tracking details once dispatched.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            lookup(orderInput);
          }}
          className="flex flex-col gap-3 sm:flex-row"
        >
          <input
            type="text"
            required
            value={orderInput}
            onChange={(e) => setOrderInput(e.target.value)}
            placeholder="Enter Order Number e.g. FLF-20270512-XXXX"
            className="flex-1 rounded-2xl border-2 border-floof-brown bg-floof-ivory px-4 py-3 font-mono text-sm font-bold uppercase"
          />
          <button type="submit" disabled={loading} className="floof-btn-primary text-xs px-7">
            {loading ? "Checking..." : "Track Order"}
          </button>
        </form>
      </div>

      {isNewlyCreated && order && (
        <div className="rounded-3xl border-2 border-emerald-700 bg-emerald-50 p-5 text-emerald-950 flex items-start gap-3">
          <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-700 mt-0.5" />
          <div className="text-sm">
            <p className="font-extrabold">
              Order Request Saved ({order.order_number}) — Online Payments Coming Soon
            </p>
            <p className="mt-0.5 text-xs">
              M/s PRIMOVA Foods has recorded your request without processing an online payment. You
              can revisit this page anytime to track real status updates.
            </p>
          </div>
        </div>
      )}

      {error && (
        <div className="rounded-3xl border-2 border-floof-red bg-floof-red/10 p-6 text-center text-sm font-bold text-floof-red">
          {error}
        </div>
      )}

      {order && (
        <div className="rounded-4xl border-3 border-floof-brown bg-floof-paper p-6 sm:p-8 shadow-retro space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b-2 border-floof-brown/15 pb-4">
            <div>
              <span className="font-mono text-[11px] font-black uppercase text-floof-brown/65">
                Order Number
              </span>
              <h2 className="font-mono text-2xl font-black text-floof-plum">{order.order_number}</h2>
              <p className="text-xs text-floof-brown/75">
                Created {formatIndianDate(order.created_at)}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <span className="rounded-full border-2 border-floof-brown bg-floof-yellow px-3.5 py-1 font-mono text-xs font-black uppercase">
                Fulfilment: {order.fulfilment_status}
              </span>
              <span className="rounded-full border-2 border-floof-brown bg-floof-plum px-3.5 py-1 font-mono text-xs font-black uppercase text-floof-cream">
                Payment: Coming Soon
              </span>
            </div>
          </div>

          {/* Courier / AWB Section (Only shown when populated in DB — NEVER fabricated) */}
          <div className="rounded-2xl border-2 border-floof-brown/30 bg-floof-ivory p-4 space-y-2">
            <div className="flex items-center gap-2 font-mono text-xs font-black uppercase text-floof-plum">
              <Truck className="h-4 w-4 text-floof-red" /> Courier &amp; Dispatch Details
            </div>
            {order.courier_name || order.awb_number || order.tracking_url ? (
              <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-3 pt-1">
                <div>
                  <span className="font-bold text-floof-brown/70">Courier:</span>{" "}
                  <strong>{order.courier_name || "Pending assignment"}</strong>
                </div>
                <div>
                  <span className="font-bold text-floof-brown/70">AWB Number:</span>{" "}
                  <strong className="font-mono">{order.awb_number || "Pending"}</strong>
                </div>
                <div>
                  {order.tracking_url ? (
                    <a
                      href={order.tracking_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-bold text-floof-blue underline"
                    >
                      Open Courier Tracking <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  ) : (
                    <span>Tracking link pending</span>
                  )}
                </div>
              </div>
            ) : (
              <p className="text-xs italic text-floof-brown/75">
                Courier name, AWB number, and live tracking link will appear here only after M/s
                PRIMOVA Foods dispatches your parcel.
              </p>
            )}
          </div>

          {/* Order Timeline */}
          <div>
            <h3 className="font-mono text-xs font-black uppercase tracking-wider text-floof-plum mb-3">
              Order Timeline
            </h3>
            <ol className="space-y-3">
              {order.timeline.map((ev) => (
                <li
                  key={ev.id}
                  className="flex items-start gap-3 rounded-2xl border border-floof-brown/25 bg-floof-ivory p-3.5 text-xs"
                >
                  <Clock className="h-4 w-4 shrink-0 text-floof-red mt-0.5" />
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono font-black uppercase text-floof-plum">
                        {ev.status}
                      </span>
                      <span className="font-mono text-[11px] text-floof-brown/65">
                        {ev.created_at}
                      </span>
                    </div>
                    {ev.note && <p className="mt-1 font-medium text-floof-brown/90">{ev.note}</p>}
                  </div>
                </li>
              ))}
            </ol>
          </div>

          {/* Items & Shipping summary */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 border-t border-floof-brown/15 pt-5">
            <div>
              <h3 className="font-mono text-xs font-black uppercase text-floof-plum mb-2">
                Shipping To
              </h3>
              <p className="text-sm font-bold">{order.customer_name}</p>
              <p className="text-xs text-floof-brown/85">
                {order.shipping_street}, {order.shipping_city}, {order.shipping_state} -{" "}
                {order.shipping_pincode}
              </p>
              <p className="text-xs font-mono text-floof-brown/75 mt-1">{order.customer_phone}</p>
            </div>

            <div className="space-y-2 text-xs">
              <h3 className="font-mono text-xs font-black uppercase text-floof-plum">Items</h3>
              {order.items.map((it) => (
                <div key={it.id} className="flex justify-between">
                  <span>
                    {it.product_name_snapshot} ({it.pack_size_snapshot}) × {it.quantity}
                  </span>
                  <span className="font-mono font-bold">{formatPricePaise(it.line_total_paise)}</span>
                </div>
              ))}
              <div className="flex justify-between border-t border-dashed border-floof-brown/25 pt-2 text-sm font-black text-floof-plum">
                <span>Order Total</span>
                <span className="font-mono">{formatPricePaise(order.total_paise)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center font-mono text-sm">Loading tracking...</div>}>
      <TrackOrderContent />
    </Suspense>
  );
}
