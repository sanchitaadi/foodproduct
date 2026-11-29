"use client";

import React, { useEffect, useState } from "react";
import { BarChart3 } from "lucide-react";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import { floofApi } from "@/lib/api";
import { formatPricePaise } from "@/lib/formatters";

type ReportsData = Awaited<ReturnType<typeof floofApi.adminReports>>;

export default function AdminReportsPage() {
  const { token } = useAdminAuth();
  const [reports, setReports] = useState<ReportsData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!token) return;
    floofApi
      .adminReports(token)
      .then((res) => {
        setReports(res);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [token]);

  if (loading || !reports) return <div className="py-10 font-mono text-sm">Loading reports...</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-floof-plum">
        <BarChart3 className="h-6 w-6 text-floof-red" />
        <h1 className="font-display text-3xl">Operations &amp; Catalogue Reports</h1>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-3xl border-2 border-floof-brown bg-white p-5 shadow-retro-sm space-y-3">
          <h2 className="font-display text-xl text-floof-plum">Orders by Category</h2>
          <div className="space-y-2 text-xs">
            {reports.salesByCategory.map((r) => (
              <div
                key={r.category_name}
                className="flex items-center justify-between rounded-xl border border-floof-brown/15 bg-floof-ivory px-3.5 py-2.5"
              >
                <div>
                  <p className="font-bold text-floof-plum">{r.category_name}</p>
                  <p className="font-mono text-floof-brown/70">
                    Orders: {r.orders_count} • Units: {r.units_sold}
                  </p>
                </div>
                <span className="font-mono font-black">{formatPricePaise(r.revenue_paise)}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-3xl border-2 border-floof-brown bg-white p-5 shadow-retro-sm space-y-3">
          <h2 className="font-display text-xl text-floof-plum">Inventory Health by Category</h2>
          <div className="space-y-2 text-xs">
            {reports.inventorySummary.map((r) => (
              <div
                key={r.category_name}
                className="flex items-center justify-between rounded-xl border border-floof-brown/15 bg-floof-ivory px-3.5 py-2.5"
              >
                <div>
                  <p className="font-bold text-floof-plum">{r.category_name}</p>
                  <p className="font-mono text-floof-brown/70">Variants: {r.variants_count}</p>
                </div>
                <div className="text-right font-mono">
                  <div className="font-black">{r.total_units} units</div>
                  <div className="text-[10px] text-floof-red">Low stock: {r.low_stock_variants}</div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="rounded-3xl border-2 border-floof-brown bg-white p-5 shadow-retro-sm space-y-3">
        <h2 className="font-display text-xl text-floof-plum">Enquiries Breakdown</h2>
        {reports.enquiriesByType.length === 0 ? (
          <p className="text-xs text-floof-brown/70">No enquiries recorded yet.</p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
            {reports.enquiriesByType.map((eq) => (
              <div key={eq.enquiry_type} className="rounded-xl border bg-floof-ivory p-3">
                <p className="font-bold text-floof-plum">{eq.enquiry_type}</p>
                <p className="font-mono mt-1">
                  Total: {eq.total} • Resolved: {eq.resolved}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
