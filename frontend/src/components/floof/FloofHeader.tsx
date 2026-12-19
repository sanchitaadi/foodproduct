"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Menu, Search, ShoppingBag, Sparkles, User as UserIcon, X, ArrowRight } from "lucide-react";
import { FloofLogo } from "./FloofLogo";
import { useCart } from "@/hooks/useCart";
import { useCustomerAuth } from "@/hooks/useCustomerAuth";
import { useStorefrontData } from "@/hooks/useStorefrontData";
import { resolveAssetUrl } from "@/lib/api";
import { formatPricePaise } from "@/lib/formatters";
import { FloofProductVisual } from "./FloofPackArtwork";
import type { Product } from "@/types/floof";

const CATEGORY_LINKS = [
  { label: "Pancakes & Bakes", href: "/category/pancakes-bakes" },
  { label: "Milkshake Mixes", href: "/category/milkshake-mixes" },
  { label: "Mocktail Mixes", href: "/category/mocktail-mixes" },
  { label: "Snack Seasonings", href: "/category/snack-seasonings" },
];

export function FloofHeader() {
  const { data, loadBootstrap } = useStorefrontData();
  const { openCart, totalCount } = useCart();
  const { user } = useCustomerAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    loadBootstrap();
  }, [loadBootstrap]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setSearchOpen(false);
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const settings = data?.settings;
  const announcementActive = settings?.announcement_active !== "0";
  const customLogoUrl = settings?.brand_logo_url ? resolveAssetUrl(settings.brand_logo_url) : "";

  const tickerMessages: string[] = useMemo(() => {
    if (settings?.announcement_messages_json) {
      try {
        const parsed = JSON.parse(settings.announcement_messages_json);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map(String);
        }
      } catch {
        // Fallback cleanly below
      }
    }
    const barBanner = data?.banners?.find((b) => b.placement === "announcement_bar");
    if (barBanner?.title) {
      return barBanner.title.split("·").map((s) => s.trim()).filter(Boolean);
    }
    return [
      "M/S PRIMOVA FOODS",
      "BIG FLAVOUR. ZERO FUSS.",
      "100% VEGETARIAN • EGG-FREE PANCAKE MIXES",
      "PAN-INDIA DELIVERY FROM NEW DELHI",
      "SOON YOU WILL BE ABLE TO BUY",
    ];
  }, [settings?.announcement_messages_json, data?.banners]);

  const cartCount = mounted ? totalCount() : 0;

  const searchResults: Product[] = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = data?.products || [];
    if (!q) return list.slice(0, 6);
    return list
      .filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.plainName.toLowerCase().includes(q) ||
          p.category.name.toLowerCase().includes(q) ||
          (p.tagline || "").toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [data?.products, query]);

  return (
    <>
      <header className="sticky top-0 z-40 w-full border-b-2 border-floof-brown bg-floof-cream/95 backdrop-blur-md">
        {/* Top Retro Diagonal Candy Stripe */}
        <div className="h-1.5 w-full bg-floof-candy-stripe border-b border-floof-brown" />

        {/* Pause-on-hover Continuous Seamless Ticker */}
        {announcementActive && (
          <div className="floof-ticker-wrapper overflow-hidden border-b-2 border-floof-brown bg-floof-plum py-1.5 text-floof-cream">
            <div className="floof-ticker-track">
              {[0, 1].map((dupIdx) => (
                <div key={dupIdx} className="flex shrink-0 items-center gap-6 px-4">
                  {tickerMessages.map((msg, i) => (
                    <span
                      key={`${dupIdx}-${i}`}
                      className="inline-flex items-center gap-3 font-mono text-[10px] sm:text-xs font-extrabold uppercase tracking-wider whitespace-nowrap"
                    >
                      <Sparkles className="h-3 w-3 text-floof-yellow shrink-0" />
                      <span>{msg}</span>
                      <span className="text-floof-pink/70">★</span>
                    </span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Main Header Bar */}
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-2 px-3 sm:px-5 lg:h-[72px] xl:gap-4 xl:px-6">
          {/* Mobile Left: Hamburger Menu Button */}
          <div className="flex items-center lg:hidden">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border-2 border-floof-brown bg-floof-ivory text-floof-brown shadow-retro-sm transition hover:bg-floof-yellow"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>

          {/* Desktop Left Navigation */}
          <nav className="hidden lg:flex items-center gap-0.5 xl:gap-1 shrink-0" aria-label="Primary categories">
            <Link
              href="/shop"
              className="whitespace-nowrap rounded-full border border-transparent px-2.5 xl:px-3 py-1.5 text-[11px] xl:text-xs font-extrabold uppercase tracking-wider text-floof-brown transition-all hover:border-floof-brown hover:bg-floof-yellow hover:shadow-retro-sm"
            >
              Shop All
            </Link>
            {CATEGORY_LINKS.map((cat) => (
              <Link
                key={cat.href}
                href={cat.href}
                className="whitespace-nowrap rounded-full px-2 xl:px-2.5 py-1.5 text-[11px] xl:text-xs font-bold tracking-tight xl:tracking-normal text-floof-brown/90 transition-colors hover:bg-floof-pink/50 hover:text-floof-plum"
              >
                {cat.label}
              </Link>
            ))}
          </nav>

          {/* Center Logo (Admin customizable override OR vector Primova Foods mark) */}
          <Link
            href="/"
            aria-label="Primova Foods — Home"
            className="flex shrink-0 items-center justify-center py-0.5 transition-transform hover:scale-105"
          >
            {customLogoUrl ? (
              <img
                src={customLogoUrl}
                alt="Primova Foods"
                className="h-9 sm:h-10 w-auto object-contain"
              />
            ) : (
              <FloofLogo variant="plum" size="md" />
            )}
          </Link>

          {/* Desktop Right Navigation & Utility Icons */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="hidden xl:flex items-center gap-0.5 mr-1">
              <Link
                href="/about"
                className="whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-bold text-floof-brown hover:bg-floof-ivory"
              >
                About Us
              </Link>
              <Link
                href="/track-order"
                className="whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-bold text-floof-brown hover:bg-floof-ivory"
              >
                Track Order
              </Link>
              <Link
                href="/contact"
                className="whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-bold text-floof-brown hover:bg-floof-ivory"
              >
                Contact
              </Link>
            </div>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search products"
              className="inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl border-2 border-floof-brown bg-floof-ivory text-floof-brown shadow-retro-sm transition hover:-translate-y-0.5 hover:bg-floof-yellow"
            >
              <Search className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
            </button>

            <Link
              href={mounted && user ? (user.role === "staff" ? "/admin" : "/account") : "/account"}
              aria-label="Customer Account"
              className="inline-flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-xl border-2 border-floof-brown bg-floof-ivory text-floof-brown shadow-retro-sm transition hover:-translate-y-0.5 hover:bg-floof-pink/70"
            >
              <UserIcon className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
            </Link>

            <button
              type="button"
              onClick={openCart}
              aria-label="Open Cart"
              className="relative inline-flex h-9 sm:h-10 items-center gap-1.5 whitespace-nowrap rounded-xl border-2 border-floof-brown bg-floof-red px-2.5 sm:px-3 text-floof-cream shadow-retro-sm transition hover:-translate-y-0.5 hover:bg-floof-orange hover:text-floof-brown"
            >
              <ShoppingBag className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
              <span className="hidden sm:inline font-mono text-xs font-bold uppercase">Cart</span>
              <span className="inline-flex min-w-[20px] h-5 items-center justify-center rounded-full bg-floof-yellow px-1 font-mono text-[11px] font-black text-floof-brown border border-floof-brown">
                {cartCount}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-floof-brown/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 flex h-full w-80 max-w-[88vw] flex-col border-r-2 border-floof-brown bg-floof-cream p-5 shadow-retro-lg overflow-y-auto">
            <div className="flex items-center justify-between border-b-2 border-floof-brown/20 pb-4">
              <FloofLogo variant="plum" size="sm" />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close mobile menu"
                className="rounded-xl border-2 border-floof-brown bg-floof-ivory p-2 text-floof-brown"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 flex flex-col gap-2">
              <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-floof-plum">
                Shop Primova Foods
              </p>
              <Link
                href="/shop"
                onClick={() => setMobileOpen(false)}
                className="flex items-center justify-between rounded-2xl border-2 border-floof-brown bg-floof-yellow px-4 py-3 font-extrabold text-floof-brown shadow-retro-sm"
              >
                <span>Shop All Products</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              {CATEGORY_LINKS.map((cat) => (
                <Link
                  key={cat.href}
                  href={cat.href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-2xl border-2 border-floof-brown bg-floof-paper px-4 py-3 text-sm font-bold text-floof-brown hover:bg-floof-pink/40"
                >
                  {cat.label}
                </Link>
              ))}
            </div>

            <div className="mt-6 flex flex-col gap-2 border-t-2 border-floof-brown/15 pt-5">
              <p className="font-mono text-[11px] font-bold uppercase tracking-widest text-floof-plum">
                Brand &amp; Support
              </p>
              {[
                { label: "About Primova Foods", href: "/about" },
                { label: "Contact Us", href: "/contact" },
                { label: "Track Order", href: "/track-order" },
                { label: "Customer Account", href: "/account" },
                { label: "Cart", href: "/cart" },
              ].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-xl px-3 py-2 text-sm font-bold text-floof-brown hover:bg-floof-ivory"
                >
                  {item.label}
                </Link>
              ))}
            </div>

            <div className="mt-auto pt-6 text-xs text-floof-brown/75">
              <p className="font-bold text-floof-plum">M/s Primova Foods — New Delhi, India.</p>
              <p>7/15 Roop Nagar, Delhi 110007, India</p>
            </div>
          </div>
        </div>
      )}

      {/* Search Modal Overlay */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-floof-brown/60 p-4 pt-16 sm:pt-24 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSearchOpen(false);
          }}
        >
          <div className="w-full max-w-2xl rounded-3xl border-2 border-floof-brown bg-floof-cream p-5 shadow-retro-lg">
            <div className="flex items-center gap-3">
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-floof-plum" />
                <input
                  type="text"
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search pancake mixes, milkshakes, mocktails, or seasonings..."
                  className="w-full rounded-2xl border-2 border-floof-brown bg-floof-paper py-3 pl-11 pr-4 text-sm font-semibold text-floof-brown placeholder:text-floof-brown/50 focus:outline-none focus:ring-2 focus:ring-floof-red"
                />
              </div>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="rounded-2xl border-2 border-floof-brown bg-floof-ivory p-3 text-floof-brown hover:bg-floof-yellow"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 max-h-[60vh] space-y-2.5 overflow-y-auto pr-1">
              {searchResults.length === 0 ? (
                <p className="py-8 text-center text-sm font-semibold text-floof-brown/70">
                  No Primova Foods products match &ldquo;{query}&rdquo;.
                </p>
              ) : (
                searchResults.map((p) => (
                  <Link
                    key={p.id}
                    href={`/product/${p.slug}`}
                    onClick={() => setSearchOpen(false)}
                    className="flex items-center gap-3.5 rounded-2xl border-2 border-floof-brown/80 bg-floof-paper p-2.5 transition hover:border-floof-brown hover:bg-floof-ivory"
                  >
                    <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-floof-brown/30">
                      <FloofProductVisual
                        src={p.primaryImage}
                        alt={p.name}
                        name={p.name}
                        plainName={p.plainName}
                        categorySlug={p.category.slug}
                        productSlug={p.slug}
                        seasonalBadge={p.seasonalEdition}
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-display text-base text-floof-plum truncate">
                          {p.name}
                        </span>
                        <span className="rounded-full bg-floof-cream px-2 py-0.5 font-mono text-[10px] font-bold text-floof-brown">
                          {p.category.name}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-floof-brown/75 truncate">
                        {p.plainName}
                      </p>
                    </div>
                    <div className="text-right font-mono text-xs font-bold text-floof-brown">
                      {formatPricePaise(p.pricing.minPricePaise)}
                    </div>
                  </Link>
                ))
              )}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-floof-brown/15 pt-3">
              <span className="font-mono text-[11px] text-floof-brown/70">
                Showing {searchResults.length} catalogue results
              </span>
              <Link
                href={`/shop${query.trim() ? `?search=${encodeURIComponent(query.trim())}` : ""}`}
                onClick={() => setSearchOpen(false)}
                className="font-mono text-xs font-extrabold uppercase tracking-wider text-floof-red hover:underline"
              >
                Open in Shop All →
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
