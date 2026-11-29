"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Boxes,
  CheckCheck,
  ClipboardList,
  Image as ImageIcon,
  Package,
  ShoppingBag,
} from "lucide-react";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import { floofApi } from "@/lib/api";
import { formatIndianDate, formatPricePaise } from "@/lib/formatters";
import { useToast } from "@/hooks/useToast";

type DashboardData = Awaited<ReturnType<typeof floofApi.adminDashboard>>;

export default function AdminDashboardPage() {
  const { token, hasPermission } = useAdminAuth();
  const { addToast } = useToast();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const load = () => {
    if (!token) return;
    setLoading(true);
    floofApi
      .adminDashboard(token)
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

  const markAllRead = async () => {
    if (!token) return;
    try {
      await floofApi.adminMarkNotificationsRead(token);
      addToast("Notifications marked as read", undefined, "success");
      load();
    } catch (err) {
      addToast("Update failed", err instanceof Error ? err.message : "Error", "warning");
    }
  };

  if (loading || !data) {
    return <div className="py-12 font-mono text-sm">Loading Floof™ Operations Overview...</div>;
  }

  const { kpis, recentOrders, recentEnquiries, notifications, recentLogs } = data;

  const cards = [
    {
      label: "Catalogue SKUs",
      value: `${kpis.publishedProducts} Live / ${kpis.draftProducts} Draft`,
      sub: `${kpis.totalProducts} total (${kpis.proposedNames} proposed names)`,
      href: "/admin/products",
      icon: ShoppingBag,
      tone: "bg-floof-paper",
    },
    {
      label: "Pricing & Label Review",
      value: `${kpis.unpricedProducts} Unpriced`,
      sub: `${kpis.pendingLabelProducts} pending final printed label`,
      href: "/admin/products",
      icon: AlertTriangle,
      tone: "bg-amber-50",
    },
    {
      label: "Images Pending Review",
      value: `${kpis.pendingReviewImages}`,
      sub: "Legacy / alternate client assets to verify",
      href: "/admin/images",
      icon: ImageIcon,
      tone: "bg-sky-50",
    },
    {
      label: "Order Requests",
      value: `${kpis.totalOrders}`,
      sub: `${formatPricePaise(kpis.orderValuePaise)} (Payments Coming Soon)`,
      href: "/admin/orders",
      icon: Package,
      tone: "bg-emerald-50",
    },
    {
      label: "Open Enquiries",
      value: `${kpis.openEnquiries}`,
      sub: "Customer Care & Wholesale inbox",
      href: "/admin/enquiries",
      icon: ClipboardList,
      tone: "bg-rose-50",
    },
    {
      label: "Low Stock Variants",
      value: `${kpis.lowStockAlerts}`,
      sub: "Below reorder threshold",
      href: "/admin/inventory",
      icon: Boxes,
      tone: "bg-orange-50",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl text-floof-plum">
            Operations Dashboard
          </h1>
          <p className="text-xs font-semibold text-floof-brown/75">
            FLOOF™ by M/s Primova Foods • Live MySQL / MariaDB Control Center
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {hasPermission("products.manage") && (
            <Link href="/admin/products" className="floof-btn-primary py-2 px-4 text-xs">
              Catalogue &amp; Import Review <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          )}
          {hasPermission("content.manage") && (
            <Link href="/admin/content" className="floof-btn-secondary py-2 px-4 text-xs">
              Edit CMS Pages &amp; Policies
            </Link>
          )}
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link
              key={c.label}
              href={c.href}
              className={`rounded-2xl border-2 border-floof-brown ${c.tone} p-5 shadow-retro-sm transition hover:-translate-y-0.5 hover:shadow-retro`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-black uppercase tracking-wider text-floof-brown/70">
                  {c.label}
                </span>
                <Icon className="h-5 w-5 text-floof-plum" />
              </div>
              <div className="mt-2 font-display text-2xl text-floof-plum">{c.value}</div>
              <div className="mt-1 text-xs font-semibold text-floof-brown/75">{c.sub}</div>
            </Link>
          );
        })}
      </div>

      {/* Recent Orders & Enquiries */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-3xl border-2 border-floof-brown bg-white p-5 shadow-retro-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl text-floof-plum">Recent Order Requests</h2>
            <Link href="/admin/orders" className="font-mono text-xs font-bold text-floof-blue hover:underline">
              Manage Orders →
            </Link>
          </div>
          {recentOrders.length === 0 ? (
            <p className="text-xs text-floof-brown/70 py-4">No orders placed yet.</p>
          ) : (
            <div className="space-y-2.5">
              {recentOrders.map((o) => (
                <div
                  key={o.id}
                  className="flex items-center justify-between rounded-xl border border-floof-brown/20 bg-floof-ivory px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-mono font-black text-floof-plum">{o.order_number}</p>
                    <p className="text-floof-brown/75">
                      {o.customer_name} • {o.shipping_city}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono font-black">{formatPricePaise(o.total_paise)}</p>
                    <span className="rounded-full bg-floof-yellow px-2 py-0.5 font-mono text-[10px] font-bold uppercase">
                      {o.fulfilment_status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-3xl border-2 border-floof-brown bg-white p-5 shadow-retro-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl text-floof-plum">Recent Enquiries</h2>
            <Link href="/admin/enquiries" className="font-mono text-xs font-bold text-floof-blue hover:underline">
              Open Inbox →
            </Link>
          </div>
          {recentEnquiries.length === 0 ? (
            <p className="text-xs text-floof-brown/70 py-4">No contact enquiries submitted yet.</p>
          ) : (
            <div className="space-y-2.5">
              {recentEnquiries.map((eq) => (
                <div
                  key={eq.id}
                  className="flex items-center justify-between rounded-xl border border-floof-brown/20 bg-floof-ivory px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-mono font-black text-floof-plum">
                      {eq.ticket_number} • {eq.enquiry_type}
                    </p>
                    <p className="text-floof-brown/75">
                      {eq.full_name} ({eq.city})
                    </p>
                  </div>
                  <span className="rounded-full border border-floof-brown/30 bg-white px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase">
                    {eq.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Notifications & Recent Audit Trail */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-3xl border-2 border-floof-brown bg-white p-5 shadow-retro-sm space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="inline-flex items-center gap-2 font-display text-xl text-floof-plum">
              <Bell className="h-5 w-5 text-floof-red" /> Alerts &amp; Notifications
            </h2>
            <button
              type="button"
              onClick={markAllRead}
              className="inline-flex items-center gap-1 font-mono text-[11px] font-bold text-floof-blue hover:underline"
            >
              <CheckCheck className="h-3.5 w-3.5" /> Mark Read
            </button>
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {notifications.map((n) => (
              <div
                key={n.id}
                className={`rounded-xl border px-3 py-2 text-xs ${
                  n.is_read ? "border-floof-brown/15 bg-white opacity-75" : "border-floof-brown bg-floof-yellow/25"
                }`}
              >
                <p className="font-bold text-floof-plum">{n.title}</p>
                <p className="text-floof-brown/80">{n.message}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-3xl border-2 border-floof-brown bg-white p-5 shadow-retro-sm space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl text-floof-plum">Recent Admin Audit Trail</h2>
            {hasPermission("audit.view") && (
              <Link href="/admin/audit-logs" className="font-mono text-xs font-bold text-floof-blue hover:underline">
                Full Log →
              </Link>
            )}
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto text-xs">
            {recentLogs.map((log) => (
              <div key={log.id} className="flex items-center justify-between border-b border-floof-brown/10 pb-2">
                <div>
                  <span className="font-mono font-bold text-floof-plum">{log.action}</span>{" "}
                  <span className="text-floof-brown/75">
                    ({log.entity_type} {log.entity_id || ""})
                  </span>
                </div>
                <span className="font-mono text-[10px] text-floof-brown/60">
                  {formatIndianDate(log.created_at)}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
