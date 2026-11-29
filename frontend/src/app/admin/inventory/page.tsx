"use client";

import React, { useEffect, useState } from "react";
import { Boxes, Search } from "lucide-react";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import { floofApi } from "@/lib/api";
import { formatIndianDate, formatPricePaise } from "@/lib/formatters";
import { useToast } from "@/hooks/useToast";

type InvData = Awaited<ReturnType<typeof floofApi.adminInventory>>;

export default function AdminInventoryPage() {
  const { token } = useAdminAuth();
  const { addToast } = useToast();
  const [data, setData] = useState<InvData | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);

  const load = () => {
    if (!token) return;
    floofApi
      .adminInventory(token)
      .then((res) => {
        setData(res);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleAdjust = async (variantId: number, delta: number, notes: string) => {
    if (!token || delta === 0) return;
    try {
      const res = await floofApi.adminAdjustInventory(
        {
          variantId,
          quantityChange: delta,
          movementType: delta > 0 ? "manual_addition" : "manual_reduction",
          notes: notes || "Admin inventory adjustment",
        },
        token
      );
      addToast("Inventory adjusted", res.message, "success");
      load();
    } catch (err) {
      addToast("Adjustment blocked", err instanceof Error ? err.message : "Error", "warning");
    }
  };

  if (loading || !data) return <div className="py-10 font-mono text-sm">Loading inventory...</div>;

  const q = search.trim().toLowerCase();
  const items = data.inventory.filter(
    (i) =>
      !q ||
      i.product_name.toLowerCase().includes(q) ||
      i.sku.toLowerCase().includes(q) ||
      i.category_name.toLowerCase().includes(q)
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-floof-plum">Inventory &amp; Stock Ledger</h1>
        <p className="text-xs font-semibold text-floof-brown/75">
          All variant stock updates automatically record immutable audit movements.
        </p>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-floof-plum" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search SKU or product name..."
          className="w-full rounded-xl border-2 border-floof-brown bg-white py-2 pl-9 pr-3 text-xs font-bold"
        />
      </div>

      <div className="space-y-2.5">
        {items.map((row) => (
          <InventoryItemRow key={row.variant_id} row={row} onAdjust={handleAdjust} />
        ))}
      </div>

      <section className="rounded-3xl border-2 border-floof-brown bg-white p-5 shadow-retro-sm space-y-3">
        <h2 className="inline-flex items-center gap-2 font-display text-xl text-floof-plum">
          <Boxes className="h-5 w-5 text-floof-red" /> Recent Stock Movements
        </h2>
        <div className="space-y-2 max-h-72 overflow-y-auto text-xs">
          {data.movements.map((m) => (
            <div
              key={m.id}
              className="flex flex-wrap items-center justify-between gap-2 border-b border-floof-brown/10 pb-2"
            >
              <div>
                <span className="font-mono font-bold text-floof-plum">{m.sku}</span> •{" "}
                <strong>{m.product_name}</strong> ({m.movement_type}):{" "}
                <span className={m.quantity_change >= 0 ? "text-emerald-700 font-bold" : "text-floof-red font-bold"}>
                  {m.quantity_change >= 0 ? `+${m.quantity_change}` : m.quantity_change}
                </span>{" "}
                → Bal: {m.balance_after}
                {m.notes && <span className="text-floof-brown/70"> — {m.notes}</span>}
              </div>
              <span className="font-mono text-[10px] text-floof-brown/60">
                {formatIndianDate(m.created_at)}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function InventoryItemRow({
  row,
  onAdjust,
}: {
  row: InvData["inventory"][number];
  onAdjust: (variantId: number, delta: number, notes: string) => Promise<void>;
}) {
  const [delta, setDelta] = useState("10");
  const [note, setNote] = useState("");
  const isLow = row.stock_on_hand <= row.low_stock_threshold;

  return (
    <div
      className={`rounded-2xl border-2 p-3.5 grid grid-cols-1 gap-3 md:grid-cols-12 items-center text-xs ${
        isLow ? "border-floof-red bg-rose-50" : "border-floof-brown bg-white"
      }`}
    >
      <div className="md:col-span-4">
        <p className="font-bold text-sm text-floof-plum">
          {row.product_name} — <span className="font-mono text-xs">{row.variant_title}</span>
        </p>
        <p className="font-mono text-[11px] text-floof-brown/70">
          {row.sku} • {row.pack_size_label} • {formatPricePaise(row.price_paise)}
        </p>
      </div>
      <div className="md:col-span-2 font-mono">
        <span className={`text-sm font-black ${isLow ? "text-floof-red" : "text-emerald-800"}`}>
          {row.stock_on_hand} units
        </span>
        <div className="text-[10px] text-floof-brown/65">Low alert ≤ {row.low_stock_threshold}</div>
      </div>
      <div className="md:col-span-2">
        <input
          type="number"
          value={delta}
          onChange={(e) => setDelta(e.target.value)}
          placeholder="+/- Qty"
          className="w-full rounded-lg border border-floof-brown/40 bg-white px-2.5 py-1.5 font-mono font-bold"
        />
      </div>
      <div className="md:col-span-2">
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Reason / Batch note"
          className="w-full rounded-lg border border-floof-brown/40 bg-white px-2.5 py-1.5"
        />
      </div>
      <div className="md:col-span-2 flex justify-end gap-1.5">
        <button
          type="button"
          onClick={() => onAdjust(row.variant_id, Number(delta || 0), note)}
          className="rounded-xl bg-floof-plum px-3 py-1.5 font-mono text-[10px] font-bold text-floof-cream hover:bg-floof-red"
        >
          Apply Adj
        </button>
      </div>
    </div>
  );
}
