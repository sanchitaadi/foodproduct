"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Check, Eye, Heart, ShoppingBag } from "lucide-react";
import type { Product } from "@/types/floof";
import { resolveAssetUrl } from "@/lib/api";
import { calculateDiscountPercent, formatPricePaise } from "@/lib/formatters";
import { useCart } from "@/hooks/useCart";
import { useWishlist } from "@/hooks/useWishlist";
import { useCustomerAuth } from "@/hooks/useCustomerAuth";
import { useQuickView } from "@/hooks/useQuickView";
import { useToast } from "@/hooks/useToast";
import { FloofProductVisual } from "./FloofPackArtwork";
import { FloofBadgeList, VegSymbol } from "./FloofBadges";

function cleanPackChip(label: string): string {
  return label.replace(/\s*\(confirm[^)]*\)/gi, "").trim();
}

export function FloofProductCard({ product }: { product: Product }) {
  const { addItem } = useCart();
  const { token } = useCustomerAuth();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { openQuickView } = useQuickView();
  const { addToast } = useToast();
  const [selectedVariantIndex, setSelectedVariantIndex] = useState(0);
  const [addedFeedback, setAddedFeedback] = useState(false);

  const variant = product.variants[selectedVariantIndex] ?? product.variants[0];
  const isPriced =
    variant?.pricePaise !== null && variant?.pricePaise !== undefined && variant.pricePaise > 0;
  const inStock = (variant?.availableStock ?? 0) > 0;
  const discountPct = calculateDiscountPercent(variant?.mrpPaise, variant?.pricePaise);
  const wished = isInWishlist(product.id);
  const secondaryImg = product.images[1]?.imageUrl ?? null;

  const handleAddToCart = () => {
    if (!variant) return;
    const res = addItem(product, variant, 1);
    if (!res.ok) {
      addToast("Cannot add to cart yet", res.reason, "info");
      return;
    }
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1400);
    addToast(`${product.name} added to cart`, cleanPackChip(variant.packSizeLabel), "success");
  };

  const handleWishlist = async () => {
    const added = await toggleWishlist(product.id, token);
    addToast(
      added ? `${product.name} saved to wishlist` : `${product.name} removed from wishlist`,
      undefined,
      "info"
    );
  };

  return (
    <article className="group relative flex flex-col overflow-hidden rounded-3xl border-2 border-floof-brown bg-floof-paper shadow-retro transition-all duration-300 hover:-translate-y-1.5 hover:shadow-retro-lg">
      {/* Visual container with smooth hover crossfade when 2nd image exists */}
      <div className="relative aspect-[4/4.1] w-full overflow-hidden border-b-2 border-floof-brown bg-floof-ivory">
        <Link href={`/product/${product.slug}`} className="block h-full w-full relative">
          <FloofProductVisual
            src={product.primaryImage}
            alt={`${product.name} — ${product.plainName}`}
            name={product.name}
            plainName={product.plainName}
            categorySlug={product.category.slug}
            productSlug={product.slug}
            packSizeLabel={variant ? cleanPackChip(variant.packSizeLabel) : undefined}
            seasonalBadge={product.seasonalEdition}
            imgClassName={`h-full w-full object-contain p-3 transition-all duration-500 ${
              secondaryImg ? "group-hover:opacity-0 group-hover:scale-95" : "group-hover:scale-108"
            }`}
          />
          {secondaryImg && (
            <img
              src={resolveAssetUrl(secondaryImg)}
              alt={`${product.name} lifestyle`}
              loading="lazy"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-0 transition-all duration-500 group-hover:opacity-100 group-hover:scale-105"
            />
          )}
        </Link>

        {/* Top left Veg mark & Discount */}
        <div className="absolute left-3 top-3 z-10 flex items-center gap-1.5">
          {product.labelInfo.vegetarianSymbol && <VegSymbol />}
          {discountPct !== null && (
            <span className="rounded-full border border-floof-brown bg-floof-red px-2 py-0.5 font-mono text-[10px] font-black text-floof-cream shadow-xs">
              -{discountPct}%
            </span>
          )}
        </div>

        {/* Top right quick actions */}
        <div className="absolute right-3 top-3 z-10 flex flex-col gap-1.5">
          <button
            type="button"
            onClick={handleWishlist}
            aria-label={wished ? "Remove from wishlist" : "Add to wishlist"}
            className={`inline-flex h-9 w-9 items-center justify-center rounded-full border-2 border-floof-brown shadow-retro-sm transition hover:scale-105 ${
              wished
                ? "bg-floof-red text-floof-cream"
                : "bg-floof-paper text-floof-brown hover:bg-floof-pink"
            }`}
          >
            <Heart className={`h-4 w-4 ${wished ? "fill-current" : ""}`} />
          </button>
          <button
            type="button"
            onClick={() => openQuickView(product)}
            aria-label={`Quick view ${product.name}`}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border-2 border-floof-brown bg-floof-paper text-floof-brown shadow-retro-sm transition hover:scale-105 hover:bg-floof-yellow"
          >
            <Eye className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <Link
            href={`/category/${product.category.slug}`}
            className="font-mono text-[10px] font-extrabold uppercase tracking-widest text-floof-blue hover:underline"
          >
            {product.category.name}
          </Link>
          {product.isBestseller && (
            <span className="rounded-full border border-floof-brown bg-floof-yellow px-2 py-0.5 font-mono text-[9px] font-black uppercase text-floof-brown">
              Bestseller
            </span>
          )}
        </div>

        <Link href={`/product/${product.slug}`} className="group/title">
          <h3 className="font-display text-xl leading-tight text-floof-plum group-hover/title:text-floof-red transition-colors">
            {product.name}
          </h3>
          <p className="mt-0.5 text-xs font-extrabold uppercase tracking-wide text-floof-brown/75">
            {product.plainName}
          </p>
        </Link>

        {product.tagline && (
          <p className="mt-2 line-clamp-2 text-xs font-medium leading-relaxed text-floof-brown/85">
            {product.tagline}
          </p>
        )}

        <div className="mt-3">
          <FloofBadgeList
            badges={product.badges}
            nameStatus={product.nameStatus}
            seasonalEdition={product.seasonalEdition}
            compact
          />
        </div>

        {/* Variant selector pills */}
        {product.variants.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {product.variants.map((v, idx) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setSelectedVariantIndex(idx)}
                className={`rounded-lg border px-2 py-1 font-mono text-[10px] font-bold transition ${
                  idx === selectedVariantIndex
                    ? "border-floof-brown bg-floof-plum text-floof-cream shadow-xs"
                    : "border-floof-brown/30 bg-floof-ivory text-floof-brown hover:border-floof-brown"
                }`}
              >
                {cleanPackChip(v.isEditionVariant ? v.title : v.packSizeLabel)}
              </button>
            ))}
          </div>
        )}

        {/* Pricing + CTA footer */}
        <div className="mt-auto pt-4">
          <div className="mb-3 flex items-baseline justify-between border-t border-dashed border-floof-brown/25 pt-3">
            {isPriced ? (
              <div className="flex items-baseline gap-2">
                <span className="font-mono text-lg font-black text-floof-plum">
                  {formatPricePaise(variant.pricePaise)}
                </span>
                {variant.mrpPaise && variant.mrpPaise > (variant.pricePaise || 0) && (
                  <span className="font-mono text-xs text-floof-brown/50 line-through">
                    {formatPricePaise(variant.mrpPaise)}
                  </span>
                )}
              </div>
            ) : (
              <span className="rounded-lg border border-floof-brown/30 bg-floof-cream px-2 py-1 font-mono text-[10px] font-bold text-floof-brown">
                MRP Coming Soon
              </span>
            )}
            <span className="font-mono text-[10px] font-bold uppercase text-floof-brown/70">
              {inStock ? `${variant.availableStock} in stock` : isPriced ? "Out of stock" : "Preview"}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2">
            {isPriced && inStock ? (
              <button
                type="button"
                onClick={handleAddToCart}
                className={`w-full py-2.5 text-xs ${
                  addedFeedback
                    ? "inline-flex items-center justify-center gap-2 rounded-full border-2 border-floof-brown bg-floof-mint px-5 font-extrabold uppercase text-floof-brown shadow-retro-sm"
                    : "floof-btn-primary"
                }`}
              >
                {addedFeedback ? (
                  <>
                    <Check className="h-4 w-4" /> Added to Cart!
                  </>
                ) : (
                  <>
                    <ShoppingBag className="h-4 w-4" /> Add to Cart
                  </>
                )}
              </button>
            ) : (
              <Link
                href={`/product/${product.slug}`}
                className="w-full floof-btn-secondary py-2.5 text-xs text-center"
              >
                View Details
              </Link>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
