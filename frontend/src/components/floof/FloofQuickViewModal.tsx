"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart, Minus, Plus, ShoppingBag, Trash2, X, Zap } from "lucide-react";
import { useQuickView } from "@/hooks/useQuickView";
import { useCart } from "@/hooks/useCart";
import { useWishlist } from "@/hooks/useWishlist";
import { useCustomerAuth } from "@/hooks/useCustomerAuth";
import { useToast } from "@/hooks/useToast";
import { formatPricePaise } from "@/lib/formatters";
import { FloofProductVisual } from "./FloofPackArtwork";
import { FloofBadgeList, RichTextWithBold, VegSymbol } from "./FloofBadges";

export function FloofQuickViewModal() {
  const router = useRouter();
  const { selectedProduct, isOpen, closeQuickView } = useQuickView();
  const { items, addItem, updateQuantity, removeItem, closeCart } = useCart();
  const { token } = useCustomerAuth();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { addToast } = useToast();

  const [variantIndex, setVariantIndex] = useState(0);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    setVariantIndex(0);
    setQty(1);
  }, [selectedProduct?.id]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeQuickView();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, closeQuickView]);

  if (!isOpen || !selectedProduct) return null;

  const variant = selectedProduct.variants[variantIndex] ?? selectedProduct.variants[0];
  const isPriced =
    variant?.pricePaise !== null && variant?.pricePaise !== undefined && variant.pricePaise > 0;
  const inStock = (variant?.availableStock ?? 0) > 0;
  const wished = isInWishlist(selectedProduct.id);

  const handleAdd = () => {
    if (!variant) return;
    const res = addItem(selectedProduct, variant, qty);
    if (!res.ok) {
      addToast("Pricing Pending", res.reason, "info");
      return;
    }
    addToast(`${selectedProduct.name} added`, `${qty} × ${variant.packSizeLabel}`, "success");
    closeQuickView();
  };

  const handleBuyNow = () => {
    if (!variant) return;
    const existing = items.find((i) => i.variantId === variant.id);
    if (!existing) {
      const res = addItem(selectedProduct, variant, qty);
      if (!res.ok) {
        addToast("Pricing Pending", res.reason, "info");
        return;
      }
    }
    closeQuickView();
    closeCart();
    router.push("/checkout");
  };

  const existingInCart = variant ? items.find((i) => i.variantId === variant.id) : undefined;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Quick view: ${selectedProduct.name}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-floof-brown/65 p-4 backdrop-blur-xs"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeQuickView();
      }}
    >
      <div className="relative grid w-full max-w-3xl grid-cols-1 overflow-hidden rounded-4xl border-4 border-floof-brown bg-floof-cream shadow-retro-lg md:grid-cols-2 max-h-[90vh]">
        <button
          type="button"
          onClick={closeQuickView}
          aria-label="Close quick view"
          className="absolute right-4 top-4 z-20 rounded-full border-2 border-floof-brown bg-floof-paper p-2 text-floof-brown shadow-retro-sm hover:bg-floof-yellow"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Image side */}
        <div className="aspect-square border-b-2 border-floof-brown md:border-b-0 md:border-r-2 bg-floof-ivory">
          <FloofProductVisual
            src={selectedProduct.primaryImage}
            alt={selectedProduct.name}
            name={selectedProduct.name}
            plainName={selectedProduct.plainName}
            categorySlug={selectedProduct.category.slug}
            productSlug={selectedProduct.slug}
            packSizeLabel={variant?.packSizeLabel}
            seasonalBadge={selectedProduct.seasonalEdition}
          />
        </div>

        {/* Details side */}
        <div className="flex flex-col overflow-y-auto p-5 sm:p-6">
          <div className="flex items-center gap-2">
            {selectedProduct.labelInfo.vegetarianSymbol && <VegSymbol label />}
          </div>
          <h2 className="mt-2 font-display text-3xl text-floof-plum leading-tight">
            {selectedProduct.name}
          </h2>
          <p className="text-xs font-extrabold uppercase tracking-wider text-floof-brown/75">
            {selectedProduct.plainName}
          </p>

          {selectedProduct.tagline && (
            <p className="mt-3 rounded-xl border border-floof-brown/30 bg-floof-paper px-3 py-2 font-editorial text-sm italic text-floof-brown">
              &ldquo;{selectedProduct.tagline}&rdquo;
            </p>
          )}

          <div className="mt-3">
            <FloofBadgeList
              badges={selectedProduct.badges}
              nameStatus={selectedProduct.nameStatus}
              seasonalEdition={selectedProduct.seasonalEdition}
            />
          </div>

          {selectedProduct.descriptionParagraphs[0] && (
            <p className="mt-3 text-sm leading-relaxed text-floof-brown/90 line-clamp-4">
              <RichTextWithBold text={selectedProduct.descriptionParagraphs[0]} />
            </p>
          )}

          {/* Variant selector */}
          {selectedProduct.variants.length > 0 && (
            <div className="mt-4">
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-floof-brown/70 mb-1.5">
                Pack / Edition
              </p>
              <div className="flex flex-wrap gap-2">
                {selectedProduct.variants.map((v, i) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setVariantIndex(i)}
                    className={`rounded-xl border-2 px-3 py-1.5 font-mono text-xs font-bold transition ${
                      i === variantIndex
                        ? "border-floof-brown bg-floof-plum text-floof-cream"
                        : "border-floof-brown/30 bg-floof-paper text-floof-brown"
                    }`}
                  >
                    {v.isEditionVariant ? v.title : v.packSizeLabel}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="mt-4 flex items-center justify-between border-t border-dashed border-floof-brown/25 pt-3">
            <div>
              {isPriced ? (
                <span className="font-mono text-xl font-black text-floof-plum">
                  {formatPricePaise(variant.pricePaise)}
                </span>
              ) : (
                <span className="rounded-lg border border-floof-brown/30 bg-floof-paper px-2.5 py-1 font-mono text-xs font-bold text-floof-brown">
                  MRP Pending Final Label
                </span>
              )}
            </div>

            {isPriced && inStock && (
              <div className="inline-flex items-center rounded-xl border-2 border-floof-brown bg-floof-paper">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="px-2.5 py-1.5 hover:bg-floof-yellow rounded-l-lg"
                >
                  <Minus className="h-3.5 w-3.5" />
                </button>
                <span className="px-3 font-mono text-xs font-extrabold">{qty}</span>
                <button
                  type="button"
                  onClick={() =>
                    setQty((q) => Math.min(variant.availableStock || 10, q + 1))
                  }
                  className="px-2.5 py-1.5 hover:bg-floof-yellow rounded-r-lg"
                >
                  <Plus className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            {isPriced && inStock ? (
              <>
                {existingInCart ? (
                  <div className="flex flex-1 items-center justify-between gap-2 rounded-full border-2 border-floof-brown bg-floof-ivory px-3 py-1.5 shadow-retro-sm">
                    <button
                      type="button"
                      onClick={() => updateQuantity(variant.id, existingInCart.quantity - 1)}
                      aria-label="Decrease cart quantity"
                      className="rounded-full p-1 hover:bg-floof-yellow"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="font-mono text-xs font-black text-floof-plum">
                      {existingInCart.quantity} in cart
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQuantity(variant.id, existingInCart.quantity + 1)}
                      aria-label="Increase cart quantity"
                      className="rounded-full p-1 hover:bg-floof-yellow"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(variant.id)}
                      aria-label="Remove item from cart"
                      className="rounded-full p-1 text-floof-red hover:bg-floof-red hover:text-floof-cream"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <button type="button" onClick={handleAdd} className="flex-1 floof-btn-secondary text-xs">
                    <ShoppingBag className="h-4 w-4" />
                    Add to Cart
                  </button>
                )}
                <button type="button" onClick={handleBuyNow} className="flex-1 floof-btn-primary text-xs">
                  <Zap className="h-4 w-4" />
                  Buy Now
                </button>
              </>
            ) : (
              <Link
                href={`/product/${selectedProduct.slug}`}
                onClick={closeQuickView}
                className="flex-1 floof-btn-primary text-xs text-center"
              >
                Full Details &amp; Label
              </Link>
            )}
            <button
              type="button"
              onClick={() => toggleWishlist(selectedProduct.id, token)}
              aria-label="Toggle wishlist"
              className={`rounded-full border-2 border-floof-brown p-3 shadow-retro-sm ${
                wished ? "bg-floof-red text-floof-cream" : "bg-floof-paper text-floof-brown"
              }`}
            >
              <Heart className={`h-4 w-4 ${wished ? "fill-current" : ""}`} />
            </button>
          </div>

          <Link
            href={`/product/${selectedProduct.slug}`}
            onClick={closeQuickView}
            className="mt-3 text-center font-mono text-xs font-extrabold uppercase tracking-wider text-floof-blue hover:underline"
          >
            View Complete Product Page &amp; Label Info →
          </Link>
        </div>
      </div>
    </div>
  );
}
