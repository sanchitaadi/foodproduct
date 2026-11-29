"use client";

import React, { useEffect, useState } from "react";
import { PackageCheck, Save } from "lucide-react";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import { floofApi } from "@/lib/api";
import { formatIndianDate, formatPricePaise } from "@/lib/formatters";
import { useToast } from "@/hooks/useToast";
import type { OrderRecord } from "@/types/floof";

export default function AdminOrdersPage() {
  const { token } = useAdminAuth();
  const { addToast } = useToast();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    if (!token) return;
    floofApi
      .adminOrders(token)
      .then((res) => {
        setOrders(res.orders);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  if (loading) return <div className="py-10 font-mono text-sm">Loading orders...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-floof-plum">
          Orders &amp; Dispatch Tracking ({orders.length})
        </h1>
        <p className="text-xs font-semibold text-floof-brown/75">
          All checkout requests save with Payment Status: Online Payments Coming Soon. Enter real
          courier/AWB details only when dispatched.
        </p>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-3xl border-2 border-floof-brown bg-white p-10 text-center text-sm font-semibold text-floof-brown/75">
          No order requests recorded yet.
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((ord) => (
            <OrderAdminCard
              key={ord.id}
              order={ord}
              onSave={async (patch) => {
                if (!token) return;
                try {
                  await floofApi.adminUpdateOrder(ord.id, patch, token);
                  addToast("Order updated", ord.order_number, "success");
                  load();
                } catch (err) {
                  addToast("Update failed", err instanceof Error ? err.message : "Error", "warning");
                }
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function OrderAdminCard({
  order,
  onSave,
}: {
  order: OrderRecord;
  onSave: (patch: Record<string, unknown>) => Promise<void>;
}) {
  const [status, setStatus] = useState<string>(order.fulfilment_status);
  const [courier, setCourier] = useState(order.courier_name || "");
  const [awb, setAwb] = useState(order.awb_number || "");
  const [trackingUrl, setTrackingUrl] = useState(order.tracking_url || "");
  const [notes, setNotes] = useState(order.internal_notes || "");

  return (
    <div className="rounded-3xl border-2 border-floof-brown bg-white p-5 shadow-retro-sm space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
        <div>
          <span className="inline-flex items-center gap-1.5 font-mono text-sm font-black text-floof-plum">
            <PackageCheck className="h-4 w-4 text-floof-red" />
            {order.order_number}
          </span>
          <p className="text-floof-brown/80">
            {order.customer_name} • {order.customer_email} • {order.customer_phone}
          </p>
          <p className="text-floof-brown/70">
            {order.shipping_street}, {order.shipping_city}, {order.shipping_state} -{" "}
            {order.shipping_pincode}
          </p>
        </div>
        <div className="text-right font-mono">
          <div className="text-base font-black text-floof-plum">
            {formatPricePaise(order.total_paise)}
          </div>
          <div className="text-[10px] uppercase text-floof-brown/70">
            {order.payment_method_label || "Online Payments Coming Soon"}
          </div>
          <div className="text-[10px] text-floof-brown/60">{formatIndianDate(order.created_at)}</div>
        </div>
      </div>

      <div className="rounded-xl bg-floof-ivory p-3 space-y-1">
        {order.items.map((it) => (
          <div key={it.id} className="flex justify-between">
            <span>
              <strong>{it.product_name_snapshot}</strong> ({it.pack_size_snapshot}) × {it.quantity}
            </span>
            <span className="font-mono font-bold">{formatPricePaise(it.line_total_paise)}</span>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2 font-bold"
        >
          <option value="placed">placed</option>
          <option value="confirmed">confirmed</option>
          <option value="packed">packed</option>
          <option value="shipped">shipped</option>
          <option value="delivered">delivered</option>
          <option value="cancelled">cancelled</option>
        </select>
        <input
          type="text"
          value={courier}
          onChange={(e) => setCourier(e.target.value)}
          placeholder="Courier Name"
          className="rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2"
        />
        <input
          type="text"
          value={awb}
          onChange={(e) => setAwb(e.target.value)}
          placeholder="AWB Number"
          className="rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2 font-mono"
        />
        <input
          type="url"
          value={trackingUrl}
          onChange={(e) => setTrackingUrl(e.target.value)}
          placeholder="Tracking URL"
          className="rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2"
        />
        <button
          type="button"
          onClick={() =>
            onSave({
              fulfilmentStatus: status,
              courierName: courier,
              awbNumber: awb,
              trackingUrl,
              internalNotes: notes,
            })
          }
          className="floof-btn-primary py-2 px-4 text-xs"
        >
          <Save className="h-3.5 w-3.5" /> Update
        </button>
      </div>
      <input
        type="text"
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Internal staff dispatch / payment follow-up notes..."
        className="w-full rounded-xl border border-floof-brown/30 bg-floof-ivory px-3 py-2"
      />
    </div>
  );
}
