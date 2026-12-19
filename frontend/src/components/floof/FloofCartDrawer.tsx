"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useCart } from "@/hooks/useCart";
import { formatPricePaise } from "@/lib/formatters";
import { FloofProductVisual } from "./FloofPackArtwork";

export function FloofCartDrawer() {
  const { items, isOpen, closeCart, updateQuantity, removeItem, subtotalPaise, discountPaise, couponCode } =
    useCart();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeCart();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, closeCart]);

  if (!mounted || !isOpen) return null;

  const subtotal = subtotalPaise();
  const discount = Math.min(subtotal, discountPaise);
  const netTotal = Math.max(0, subtotal - discount);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="fixed inset-0 bg-floof-brown/55 backdrop-blur-xs" onClick={closeCart} />

      <aside
        aria-label="Shopping cart"
        className="relative z-10 flex h-full w-full max-w-md flex-col border-l-4 border-floof-brown bg-floof-cream shadow-retro-lg"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b-2 border-floof-brown bg-floof-plum px-5 py-4 text-floof-cream">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-floof-yellow" />
            <div>
              <h2 className="font-display text-xl tracking-wide leading-none">Your Primova Cart</h2>
              <p className="font-mono text-[9px] font-bold uppercase tracking-widest text-floof-yellow">
                M/s Primova Foods
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={closeCart}
            aria-label="Close cart"
            className="rounded-xl border border-floof-cream/30 bg-floof-plumDeep p-1.5 text-floof-cream hover:bg-floof-red"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Cart items */}
        <div className="flex-1 space-y-3 overflow-y-auto p-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-12 px-4">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl border-2 border-floof-brown bg-floof-yellow shadow-retro-sm">
                <ShoppingBag className="h-8 w-8 text-floof-brown" />
              </div>
              <h3 className="font-display text-2xl text-floof-plum">Your cart is empty!</h3>
              <p className="mt-2 text-sm text-floof-brown/80">
                Explore pancake mixes, milkshakes, mocktails, and snack seasonings crafted by
                Primova Foods.
              </p>
              <Link href="/shop" onClick={closeCart} className="mt-5 floof-btn-primary text-xs">
                Browse Shop All
              </Link>
            </div>
          ) : (
            items.map((item) => (
              <div
                key={item.variantId}
                className="flex gap-3 rounded-2xl border-2 border-floof-brown bg-floof-paper p-3 shadow-retro-sm"
              >
                <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-floof-brown/40">
                  <FloofProductVisual
                    src={item.image}
                    alt={item.name}
                    name={item.name}
                    plainName={item.plainName}
                    categorySlug={item.categorySlug}
                    productSlug={item.slug}
                    packSizeLabel={item.packSizeLabel}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/product/${item.slug}`}
                      onClick={closeCart}
                      className="font-display text-base text-floof-plum hover:underline truncate"
                    >
                      {item.name}
                    </Link>
                    <button
                      type="button"
                      onClick={() => removeItem(item.variantId)}
                      aria-label={`Remove ${item.name}`}
                      className="text-floof-brown/50 hover:text-floof-red"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="text-[11px] font-bold text-floof-brown/75">{item.packSizeLabel}</p>

                  <div className="mt-2.5 flex items-center justify-between">
                    <div className="inline-flex items-center rounded-xl border-2 border-floof-brown bg-floof-ivory">
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.variantId, item.quantity - 1)}
                        aria-label="Decrease quantity"
                        className="px-2 py-1 text-floof-brown hover:bg-floof-yellow rounded-l-lg"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="px-2.5 font-mono text-xs font-extrabold">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                        aria-label="Increase quantity"
                        className="px-2 py-1 text-floof-brown hover:bg-floof-yellow rounded-r-lg"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <span className="font-mono text-sm font-black text-floof-plum">
                      {formatPricePaise(item.pricePaise * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer summary */}
        {items.length > 0 && (
          <div className="border-t-2 border-floof-brown bg-floof-paper p-5 space-y-3">
            <div className="flex justify-between text-xs font-bold text-floof-brown">
              <span>Subtotal</span>
              <span className="font-mono">{formatPricePaise(subtotal)}</span>
            </div>
            {couponCode && discount > 0 && (
              <div className="flex justify-between text-xs font-bold text-emerald-700">
                <span>Coupon ({couponCode})</span>
                <span className="font-mono">-{formatPricePaise(discount)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-dashed border-floof-brown/25 pt-2 text-base font-black text-floof-plum">
              <span>Estimated Total</span>
              <span className="font-mono">{formatPricePaise(netTotal)}</span>
            </div>

            <div className="rounded-xl border border-floof-brown/30 bg-floof-yellow/30 px-3 py-2 text-[11px] font-bold text-floof-brown">
              <strong>Soon you will be able to buy online</strong> with M/s Primova Foods. Preview
              checkout or save an order request!
            </div>

            <div className="grid grid-cols-2 gap-2.5 pt-1">
              <Link
                href="/cart"
                onClick={closeCart}
                className="floof-btn-secondary py-2.5 text-xs text-center"
              >
                View Cart
              </Link>
              <Link
                href="/checkout"
                onClick={closeCart}
                className="floof-btn-primary py-2.5 text-xs text-center"
              >
                Checkout <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
