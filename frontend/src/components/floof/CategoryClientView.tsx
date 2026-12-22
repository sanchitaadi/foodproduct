"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Search, SlidersHorizontal, Sparkles } from "lucide-react";
import { floofApi, resolveAssetUrl } from "@/lib/api";
import { FloofProductCard } from "@/components/floof/FloofProductCard";
import type { Category, Product } from "@/types/floof";

export function CategoryClientView({ slugFromRoute }: { slugFromRoute?: string }) {
  const [slug, setSlug] = useState(slugFromRoute || "");
  const [category, setCategory] = useState<Category | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [sortBy, setSortBy] = useState("featured");
  const [availability, setAvailability] = useState<"all" | "in_stock" | "priced">("all");

  useEffect(() => {
    if (slugFromRoute) {
      setSlug(slugFromRoute);
      return;
    }
    if (typeof window !== "undefined") {
      const qs = new URLSearchParams(window.location.search).get("slug");
      if (qs) {
        setSlug(qs);
        return;
      }
      const match = window.location.pathname.match(/\/category\/([^/]+)/);
      if (match && match[1]) {
        setSlug(decodeURIComponent(match[1]));
      }
    }
  }, [slugFromRoute]);

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;
    setLoading(true);
    setError(null);
    floofApi
      .category(slug)
      .then((res) => {
        if (cancelled) return;
        setCategory(res.category);
        setProducts(res.products);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Could not load category.");
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products
      .filter((p) => {
        if (availability === "in_stock" && !p.availability.inStock) return false;
        if (availability === "priced" && !p.pricing.isPriced) return false;
        if (q) {
          const hay = `${p.name} ${p.plainName} ${p.tagline || ""}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        switch (sortBy) {
          case "price_asc":
            return (
              (a.pricing.minPricePaise ?? Number.MAX_SAFE_INTEGER) -
              (b.pricing.minPricePaise ?? Number.MAX_SAFE_INTEGER)
            );
          case "price_desc":
            return (b.pricing.minPricePaise ?? -1) - (a.pricing.minPricePaise ?? -1);
          case "name_asc":
            return a.name.localeCompare(b.name);
          default:
            return a.displayOrder - b.displayOrder;
        }
      });
  }, [products, search, availability, sortBy]);

  if (loading) {
    return (
      <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 space-y-6">
        <div className="h-56 animate-pulse rounded-4xl border-2 border-floof-brown/20 bg-floof-paper" />
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-96 animate-pulse rounded-3xl border-2 border-floof-brown/20 bg-floof-paper"
            />
          ))}
        </div>
      </div>
    );
  }

  if (error || !category) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="font-display text-3xl text-floof-plum">Category Not Found</h1>
        <p className="mt-2 text-sm text-floof-brown/80">{error || "Unable to load this category."}</p>
        <Link href="/shop" className="mt-6 floof-btn-primary text-xs">
          <ArrowLeft className="h-4 w-4" /> Back to Shop All
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      {/* Category Hero */}
      <section className="border-b-4 border-floof-brown bg-floof-paper bg-halftone-cream">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:py-14">
          <Link
            href="/shop"
            className="inline-flex items-center gap-1.5 font-mono text-xs font-extrabold uppercase tracking-wider text-floof-blue hover:underline mb-4"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> All PRIMOVA Foods Categories
          </Link>

          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border-2 border-floof-brown bg-floof-yellow px-3.5 py-1 font-mono text-xs font-black uppercase">
                <Sparkles className="h-3.5 w-3.5 text-floof-red" />
                {category.productCount} Published Products
              </div>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl text-floof-plum leading-none">
                {category.name}
              </h1>
              {category.tagline && (
                <p className="font-editorial text-xl font-bold text-floof-red">
                  {category.tagline}
                </p>
              )}
              {category.description && (
                <p className="max-w-2xl text-sm sm:text-base font-medium leading-relaxed text-floof-brown/90">
                  {category.description}
                </p>
              )}
            </div>

            {category.heroImage && (
              <div className="lg:col-span-5">
                <div className="overflow-hidden rounded-4xl border-3 border-floof-brown bg-floof-cream p-4 shadow-retro">
                  <img
                    src={resolveAssetUrl(category.heroImage)}
                    alt={category.name}
                    className="mx-auto max-h-72 w-full object-contain"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 space-y-8">
        {/* Category Promo Strip */}
        {(category.promoTitle || category.promoCopy) && (
          <div className="rounded-3xl border-2 border-floof-brown bg-floof-yellow/45 p-5 sm:p-6 shadow-retro-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              {category.promoTitle && (
                <h2 className="font-display text-xl sm:text-2xl text-floof-plum">
                  {category.promoTitle}
                </h2>
              )}
              {category.promoCopy && (
                <p className="mt-1 text-sm font-semibold text-floof-brown/90">
                  {category.promoCopy}
                </p>
              )}
            </div>
            <Link href="/contact" className="floof-btn-secondary text-xs shrink-0">
              Bulk / Café Enquiry
            </Link>
          </div>
        )}

        {/* Filter & Sort Controls */}
        <div className="grid grid-cols-1 gap-3 rounded-3xl border-2 border-floof-brown bg-floof-paper p-4 shadow-retro-sm md:grid-cols-12">
          <div className="relative md:col-span-6">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-floof-plum" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search inside ${category.name}...`}
              className="w-full rounded-2xl border-2 border-floof-brown bg-floof-ivory py-2.5 pl-10 pr-4 text-sm font-semibold focus:outline-none"
            />
          </div>
          <div className="md:col-span-3">
            <select
              aria-label="Availability filter"
              value={availability}
              onChange={(e) => setAvailability(e.target.value as typeof availability)}
              className="w-full rounded-2xl border-2 border-floof-brown bg-floof-ivory px-3.5 py-2.5 text-sm font-bold text-floof-brown"
            >
              <option value="all">All Flavours ({products.length})</option>
              <option value="priced">Priced Only</option>
              <option value="in_stock">In Stock Only</option>
            </select>
          </div>
          <div className="relative md:col-span-3">
            <SlidersHorizontal className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-floof-plum" />
            <select
              aria-label="Sort category products"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full rounded-2xl border-2 border-floof-brown bg-floof-ivory py-2.5 pl-9 pr-3 text-sm font-bold text-floof-brown"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="name_asc">Name: A to Z</option>
            </select>
          </div>
        </div>

        {/* Grid */}
        {filtered.length === 0 ? (
          <div className="rounded-3xl border-2 border-floof-brown bg-floof-paper p-10 text-center">
            <p className="font-display text-2xl text-floof-plum">No matching flavours in this category.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filtered.map((p) => (
              <FloofProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
