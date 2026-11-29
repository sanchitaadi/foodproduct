"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Activity,
  BarChart3,
  Boxes,
  Building2,
  ClipboardList,
  ExternalLink,
  FileText,
  FolderTree,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  PackageCheck,
  Settings,
  ShoppingBag,
  Sparkles,
  Tag,
  Users,
  X,
} from "lucide-react";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import { FloofLogo } from "@/components/floof/FloofLogo";

interface NavItem {
  label: string;
  href: string;
  permission?: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ADMIN_NAV: NavItem[] = [
  { label: "Dashboard", href: "/admin", icon: LayoutDashboard },
  { label: "Products & Import Review", href: "/admin/products", permission: "products.manage", icon: ShoppingBag },
  { label: "Product Images", href: "/admin/images", permission: "images.manage", icon: ImageIcon },
  { label: "Categories", href: "/admin/categories", permission: "categories.manage", icon: FolderTree },
  { label: "Brands", href: "/admin/brands", permission: "brands.manage", icon: Building2 },
  { label: "Inventory", href: "/admin/inventory", permission: "inventory.manage", icon: Boxes },
  { label: "Orders & Tracking", href: "/admin/orders", permission: "orders.manage", icon: PackageCheck },
  { label: "Contact Enquiries", href: "/admin/enquiries", permission: "enquiries.manage", icon: ClipboardList },
  { label: "Customers", href: "/admin/customers", permission: "customers.view", icon: Users },
  { label: "Coupons", href: "/admin/coupons", permission: "coupons.manage", icon: Tag },
  { label: "Reviews", href: "/admin/reviews", permission: "reviews.manage", icon: MessageSquare },
  { label: "CMS Pages & Banners", href: "/admin/content", permission: "content.manage", icon: FileText },
  { label: "Lifestyle Gallery", href: "/admin/gallery", permission: "gallery.manage", icon: Sparkles },
  { label: "Newsletter List", href: "/admin/newsletter", permission: "content.manage", icon: Tag },
  { label: "Reports", href: "/admin/reports", permission: "reports.view", icon: BarChart3 },
  { label: "Staff & Permissions", href: "/admin/staff", permission: "staff.manage", icon: Users },
  { label: "Site Settings", href: "/admin/settings", permission: "settings.manage", icon: Settings },
  { label: "Audit Logs", href: "/admin/audit-logs", permission: "audit.view", icon: Activity },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = (usePathname() || "/admin").replace(/\/$/, "") || "/admin";
  const router = useRouter();
  const { adminUser, token, refreshSession, logout, hasPermission } = useAdminAuth();
  const [mounted, setMounted] = useState(false);
  const [checkedSession, setCheckedSession] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isLoginRoute = pathname === "/admin/login";

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted || isLoginRoute) {
      setCheckedSession(true);
      return;
    }
    if (!token) {
      setCheckedSession(true);
      router.replace("/admin/login");
      return;
    }
    refreshSession().then((u) => {
      setCheckedSession(true);
      if (!u) router.replace("/admin/login");
    });
  }, [mounted, isLoginRoute, token, refreshSession, router]);

  if (isLoginRoute) {
    return <>{children}</>;
  }

  if (!mounted || !checkedSession || !adminUser || adminUser.role !== "staff") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#180A14] text-floof-cream font-mono text-sm">
        Verifying Primova Foods Admin session...
      </div>
    );
  }

  const visibleNav = ADMIN_NAV.filter((n) => !n.permission || hasPermission(n.permission));

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#1F0B19] text-floof-cream border-r border-white/10">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-4">
        <Link href="/admin" className="flex items-center gap-2.5">
          <FloofLogo variant="cream" size="sm" />
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden rounded-lg p-1.5 text-white/70 hover:bg-white/10"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="border-b border-white/10 px-4 py-3 text-xs">
        <p className="font-bold text-floof-yellow truncate">{adminUser.name}</p>
        <p className="font-mono text-[10px] uppercase tracking-wider text-white/60">
          {adminUser.staffRole?.name || "Staff"}
        </p>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-3">
        {visibleNav.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold transition ${
                active
                  ? "bg-floof-yellow text-floof-brown"
                  : "text-floof-cream/80 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-3 space-y-2">
        <Link
          href="/"
          target="_blank"
          className="flex items-center justify-center gap-1.5 rounded-xl border border-white/20 px-3 py-2 font-mono text-[11px] font-bold text-floof-cream/85 hover:bg-white/10"
        >
          <ExternalLink className="h-3.5 w-3.5" /> View Live Storefront
        </Link>
        <button
          type="button"
          onClick={() => {
            logout();
            router.replace("/admin/login");
          }}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-floof-red/20 px-3 py-2 font-mono text-[11px] font-bold text-red-200 hover:bg-floof-red hover:text-white"
        >
          <LogOut className="h-3.5 w-3.5" /> Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F7F1E5] text-floof-brown">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-black/60" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 w-64 h-full">{sidebarContent}</aside>
        </div>
      )}

      {/* Main workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b-2 border-floof-brown/15 bg-white/95 px-4 sm:px-6 backdrop-blur-xs">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Toggle admin sidebar"
              className="lg:hidden rounded-lg border border-floof-brown/30 p-1.5 text-floof-brown"
            >
              <Menu className="h-5 w-5" />
            </button>
            <span className="font-mono text-xs font-extrabold uppercase tracking-wider text-floof-plum">
              FLOOF™ by M/s Primova Foods — Admin Console
            </span>
          </div>
          <span className="hidden sm:inline rounded-full border border-floof-brown/30 bg-floof-yellow/50 px-3 py-0.5 font-mono text-[10px] font-black uppercase">
            Online Payments: Coming Soon
          </span>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
