"use client";

import React, { useEffect, useState } from "react";
import { Search, Trash2, Users } from "lucide-react";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import { floofApi } from "@/lib/api";
import { formatIndianDate, formatPricePaise } from "@/lib/formatters";
import { useToast } from "@/hooks/useToast";

type CustomerRow = Awaited<ReturnType<typeof floofApi.adminCustomers>>["customers"][number];

export default function AdminCustomersPage() {
  const { token } = useAdminAuth();
  const { addToast } = useToast();
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [search, setSearch] = useState("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    if (!token) return;
    floofApi
      .adminCustomers(token)
      .then((res) => {
        setCustomers(res.customers);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleStatusChange = async (c: CustomerRow, next: "active" | "inactive" | "flagged") => {
    if (!token) return;
    try {
      await floofApi.adminUpdateCustomer(c.id, next, token);
      addToast("Customer status updated", c.email, "success");
      load();
    } catch (err) {
      addToast("Update failed", err instanceof Error ? err.message : "Could not update status.", "warning");
    }
  };

  const handleDelete = async (c: CustomerRow) => {
    if (!token) return;
    setDeletingId(c.id);
    try {
      await floofApi.adminDeleteCustomer(c.id, token);
      addToast("Customer user deleted", c.email, "info");
      setConfirmDeleteId(null);
      load();
    } catch (err) {
      addToast("Delete blocked", err instanceof Error ? err.message : "Could not delete customer.", "warning");
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) return <div className="py-10 font-mono text-sm">Loading customers...</div>;

  const q = search.trim().toLowerCase();
  const visible = customers.filter(
    (c) =>
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      (c.phone || "").toLowerCase().includes(q)
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-floof-plum">
          Customer Directory ({customers.length})
        </h1>
        <p className="text-xs font-semibold text-floof-brown/75">
          Registered buyers &amp; migrated customer accounts preserved during rebuild. Order
          snapshots remain intact if an account is deleted.
        </p>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-floof-plum" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search customer by name, email, or phone..."
          className="w-full rounded-xl border-2 border-floof-brown bg-white py-2 pl-9 pr-3 text-xs font-bold"
        />
      </div>

      <div className="space-y-3">
        {visible.length === 0 ? (
          <div className="rounded-2xl border-2 border-floof-brown bg-white p-8 text-center text-sm text-floof-brown/75">
            No customer accounts match your filter.
          </div>
        ) : (
          visible.map((c) => (
            <div
              key={c.id}
              className="rounded-2xl border-2 border-floof-brown bg-white p-4 shadow-retro-sm flex flex-wrap items-center justify-between gap-4 text-xs"
            >
              <div>
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-floof-plum" />
                  <span className="font-bold text-sm text-floof-plum">{c.name}</span>
                </div>
                <p className="font-mono text-floof-brown/80">
                  {c.email} {c.phone ? `• ${c.phone}` : ""}
                </p>
                <p className="text-floof-brown/65">
                  Joined {formatIndianDate(c.created_at)} • Orders: {c.total_orders} • Value:{" "}
                  {formatPricePaise(c.total_spend_paise)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  aria-label={`Status for ${c.email}`}
                  value={c.status}
                  onChange={(e) =>
                    handleStatusChange(c, e.target.value as "active" | "inactive" | "flagged")
                  }
                  className="rounded-xl border-2 border-floof-brown bg-floof-ivory px-3 py-1.5 font-mono text-xs font-bold"
                >
                  <option value="active">active</option>
                  <option value="inactive">inactive</option>
                  <option value="flagged">flagged</option>
                </select>

                {confirmDeleteId === c.id ? (
                  <div className="inline-flex items-center gap-1.5 rounded-xl border-2 border-floof-red bg-rose-50 px-2.5 py-1">
                    <button
                      type="button"
                      disabled={deletingId === c.id}
                      onClick={() => handleDelete(c)}
                      className="rounded-lg bg-floof-red px-2.5 py-1 font-mono text-[10px] font-black uppercase text-white hover:bg-red-700 disabled:opacity-50"
                    >
                      {deletingId === c.id ? "Deleting..." : "Confirm Delete"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(null)}
                      className="rounded-lg border border-floof-brown/30 bg-white px-2.5 py-1 font-mono text-[10px] font-bold text-floof-brown hover:bg-floof-ivory"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    aria-label={`Delete customer ${c.email}`}
                    onClick={() => setConfirmDeleteId(c.id)}
                    className="inline-flex items-center gap-1 rounded-xl border border-floof-brown/35 px-3 py-1.5 font-mono text-[11px] font-bold text-floof-red hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
