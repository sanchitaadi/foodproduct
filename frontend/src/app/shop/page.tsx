"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Filter, Search, SlidersHorizontal, X } from "lucide-react";
import { useStorefrontData } from "@/hooks/useStorefrontData";
import { FloofProductCard } from "@/components/floof/FloofProductCard";

const PAGE_SIZE = 12;

function ShopAllContent() {
  const searchParams = useSearchParams();
  const { data, isLoading, loadBootstrap } = useStorefrontData();

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [selectedCategory, setSelectedCategory] = useState<string>(
    searchParams.get("category") || "all"
  );
  const [sortBy, setSortBy] = useState<string>(searchParams.get("sort") || "featured");
  const [priceFilter, setPriceFilter] = useState<"all" | "priced" | "under_250" | "250_500" | "above_500">("all");
  const [availabilityFilter, setAvailabilityFilter] = useState<"all" | "in_stock">("all");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  useEffect(() => {
    const q = searchParams.get("search");
    if (q !== null) setSearch(q);
    const cat = searchParams.get("category");
    if (cat !== null) setSelectedCategory(cat);
  }, [searchParams]);

  const categories = data?.categories ?? [];
  const allProducts = data?.products ?? [];

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = allProducts.filter((p) => {
      if (selectedCategory !== "all" && p.category.slug !== selectedCategory) return false;
      if (availabilityFilter === "in_stock" && !p.availability.inStock) return false;

      const minPrice = p.pricing.minPricePaise;
      if (priceFilter === "priced" && (minPrice === null || minPrice <= 0)) return false;
      if (priceFilter === "under_250" && (minPrice === null || minPrice >= 25000)) return false;
      if (priceFilter === "250_500" && (minPrice === null || minPrice < 25000 || minPrice > 50000))
        return false;
      if (priceFilter === "above_500" && (minPrice === null || minPrice <= 50000)) return false;

      if (q) {
        const haystack = [
          p.name,
          p.plainName,
          p.tagline || "",
          p.category.name,
          ...p.badges.map((b) => b.label),
          ...p.variants.map((v) => v.packSizeLabel),
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    list = [...list].sort((a, b) => {
      switch (sortBy) {
        case "bestsellers":
          return Number(b.isBestseller) - Number(a.isBestseller) || a.displayOrder - b.displayOrder;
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

    return list;
  }, [allProducts, selectedCategory, availabilityFilter, priceFilter, search, sortBy]);

  const displayed = filtered.slice(0, visibleCount);

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">
      {/* Header Banner */}
      <div className="mb-8 rounded-4xl border-3 border-floof-brown bg-floof-paper p-6 sm:p-9 shadow-retro bg-halftone-cream">
        <span className="font-mono text-xs font-black uppercase tracking-widest text-floof-red">
          M/s PRIMOVA Foods
        </span>
        <h1 className="mt-1 font-display text-4xl sm:text-5xl text-floof-plum">Shop All PRIMOVA Foods</h1>
        <p className="mt-2 max-w-2xl text-sm sm:text-base font-medium text-floof-brown/85">
          Browse our entire pantry lineup across Pancakes &amp; Bakes, Milkshake Mixes, Mocktail
          Mixes, and Snack Seasonings. Proposed product names remain in draft review until client
          sign-off.
        </p>

        {/* Filter & Search Bar */}
        <div className="mt-6 grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-floof-plum" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setVisibleCount(PAGE_SIZE);
              }}
              placeholder="Search flavour, name, or category..."
              className="w-full rounded-2xl border-2 border-floof-brown bg-floof-ivory py-2.5 pl-10 pr-8 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-floof-red"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-floof-brown/60 hover:text-floof-brown"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filter by price"
              value={priceFilter}
              onChange={(e) => setPriceFilter(e.target.value as typeof priceFilter)}
              className="w-full rounded-2xl border-2 border-floof-brown bg-floof-ivory px-3.5 py-2.5 text-sm font-bold text-floof-brown focus:outline-none"
            >
              <option value="all">Price: All Items (incl. Draft MRP)</option>
              <option value="priced">Priced &amp; Orderable Only</option>
              <option value="under_250">Under ₹250</option>
              <option value="250_500">₹250 – ₹500</option>
              <option value="above_500">Above ₹500</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Availability filter"
              value={availabilityFilter}
              onChange={(e) => setAvailabilityFilter(e.target.value as typeof availabilityFilter)}
              className="w-full rounded-2xl border-2 border-floof-brown bg-floof-ivory px-3.5 py-2.5 text-sm font-bold text-floof-brown focus:outline-none"
            >
              <option value="all">All Stock</option>
              <option value="in_stock">In Stock Only</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <div className="relative">
              <SlidersHorizontal className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-floof-plum" />
              <select
                aria-label="Sort products"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full rounded-2xl border-2 border-floof-brown bg-floof-ivory py-2.5 pl-9 pr-3 text-sm font-bold text-floof-brown focus:outline-none"
              >
                <option value="featured">Sort: Featured</option>
                <option value="bestsellers">Bestsellers First</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="name_asc">Name: A to Z</option>
              </select>
            </div>
          </div>
        </div>

        {/* Category Pills */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 font-mono text-[11px] font-bold uppercase text-floof-brown/75 mr-1">
            <Filter className="h-3.5 w-3.5" /> Categories:
          </span>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory("all");
              setVisibleCount(PAGE_SIZE);
            }}
            className={`rounded-full border-2 border-floof-brown px-4 py-1.5 font-mono text-xs font-extrabold transition ${
              selectedCategory === "all"
                ? "bg-floof-plum text-floof-cream shadow-retro-sm"
                : "bg-floof-ivory text-floof-brown hover:bg-floof-yellow"
            }`}
          >
            All ({allProducts.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setSelectedCategory(cat.slug);
                setVisibleCount(PAGE_SIZE);
              }}
              className={`rounded-full border-2 border-floof-brown px-4 py-1.5 font-mono text-xs font-extrabold transition ${
                selectedCategory === cat.slug
                  ? "bg-floof-plum text-floof-cream shadow-retro-sm"
                  : "bg-floof-ivory text-floof-brown hover:bg-floof-yellow"
              }`}
            >
              {cat.name} ({cat.productCount})
            </button>
          ))}
        </div>
      </div>

      {/* Results count */}
      <div className="mb-5 flex items-center justify-between text-xs font-mono font-bold text-floof-brown/80">
        <span>
          Showing {displayed.length} of {filtered.length} products
        </span>
        {(selectedCategory !== "all" || search || priceFilter !== "all" || availabilityFilter !== "all") && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setSelectedCategory("all");
              setPriceFilter("all");
              setAvailabilityFilter("all");
            }}
            className="text-floof-red hover:underline"
          >
            Reset all filters
          </button>
        )}
      </div>

      {/* Product Grid */}
      {isLoading && allProducts.length === 0 ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
            <div
              key={n}
              className="h-96 animate-pulse rounded-3xl border-2 border-floof-brown/20 bg-floof-paper"
            />
          ))}
        </div>
      ) : displayed.length === 0 ? (
        <div className="rounded-3xl border-2 border-floof-brown bg-floof-paper p-12 text-center shadow-retro">
          <h2 className="font-display text-2xl text-floof-plum">No matching products found</h2>
          <p className="mt-2 text-sm text-floof-brown/75">
            Try clearing a filter or searching for another PRIMOVA Foods flavour.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {displayed.map((p) => (
            <FloofProductCard key={p.id} product={p} />
          ))}
        </div>
      )}

      {/* Load More pagination */}
      {visibleCount < filtered.length && (
        <div className="mt-10 text-center">
          <button
            type="button"
            onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
            className="floof-btn-primary text-xs px-8"
          >
            Load More Products ({filtered.length - visibleCount} remaining)
          </button>
        </div>
      )}
    </div>
  );
}

export default function ShopPage() {
  return (
    <Suspense fallback={<div className="p-12 text-center font-mono text-sm">Loading shop...</div>}>
      <ShopAllContent />
    </Suspense>
  );
}
