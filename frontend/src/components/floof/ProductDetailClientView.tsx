"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Heart,
  Info,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Star,
  Trash2,
  Zap,
} from "lucide-react";
import { floofApi, resolveAssetUrl } from "@/lib/api";
import { calculateDiscountPercent, formatIndianDate, formatPricePaise } from "@/lib/formatters";
import { useCart } from "@/hooks/useCart";
import { useWishlist } from "@/hooks/useWishlist";
import { useCustomerAuth } from "@/hooks/useCustomerAuth";
import { useToast } from "@/hooks/useToast";
import { FloofProductVisual } from "@/components/floof/FloofPackArtwork";
import { FloofBadgeList, RichTextWithBold, VegSymbol } from "@/components/floof/FloofBadges";
import { FloofProductCard } from "@/components/floof/FloofProductCard";
import type { Product, ProductReview } from "@/types/floof";

function LabelRow({ label, value }: { label: string; value?: string | null }) {
  const missing = !value || value.trim() === "";
  return (
    <div className="flex flex-col justify-between gap-1 border-b border-dashed border-floof-brown/20 py-2.5 sm:flex-row sm:items-center text-xs sm:text-sm">
      <dt className="font-bold text-floof-brown/80">{label}</dt>
      <dd
        className={`font-mono ${
          missing ? "italic text-floof-brown/55" : "font-bold text-floof-brown sm:text-right"
        }`}
      >
        {missing ? "Pending final printed label" : value}
      </dd>
    </div>
  );
}

export function ProductDetailClientView({ slugFromRoute }: { slugFromRoute?: string }) {
  const router = useRouter();
  const [slug, setSlug] = useState(slugFromRoute || "");
  const [product, setProduct] = useState<Product | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<Product[]>([]);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);

  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const { items, addItem, updateQuantity, removeItem, closeCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { user, token } = useCustomerAuth();
  const { addToast } = useToast();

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
      const match = window.location.pathname.match(/\/product\/([^/]+)/);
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
    setSelectedVariantIdx(0);
    setSelectedImageIdx(0);
    setQuantity(1);

    floofApi
      .product(slug)
      .then((res) => {
        if (cancelled) return;
        setProduct(res.product);
        setRelatedProducts(res.relatedProducts);
        setReviews(res.reviews);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Product not found.");
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-6 aspect-square animate-pulse rounded-4xl bg-floof-paper border-2 border-floof-brown/20" />
        <div className="lg:col-span-6 space-y-4">
          <div className="h-10 w-2/3 animate-pulse rounded-xl bg-floof-paper" />
          <div className="h-44 animate-pulse rounded-3xl bg-floof-paper" />
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="font-display text-3xl text-floof-plum">Product Not Found</h1>
        <p className="mt-2 text-sm text-floof-brown/80">{error || "This Primova Foods SKU could not be loaded."}</p>
        <Link href="/shop" className="mt-6 floof-btn-primary text-xs">
          <ArrowLeft className="h-4 w-4" /> Browse Shop All
        </Link>
      </div>
    );
  }

  const variant = product.variants[selectedVariantIdx] ?? product.variants[0];
  const isPriced =
    variant?.pricePaise !== null && variant?.pricePaise !== undefined && variant.pricePaise > 0;
  const inStock = (variant?.availableStock ?? 0) > 0;
  const discountPct = calculateDiscountPercent(variant?.mrpPaise, variant?.pricePaise);
  const activeImage = product.images[selectedImageIdx]?.imageUrl ?? product.primaryImage;
  const wished = isInWishlist(product.id);

  const cartItem = variant ? items.find((i) => i.variantId === variant.id) : undefined;

  const handleAdd = () => {
    if (!variant) return;
    const res = addItem(product, variant, quantity);
    if (!res.ok) {
      addToast("Pricing Pending", res.reason, "info");
      return;
    }
    addToast(`${product.name} added to cart`, `${quantity} × ${variant.packSizeLabel}`, "success");
  };

  const handleBuyNow = () => {
    if (!variant) return;
    if (!cartItem) {
      const res = addItem(product, variant, quantity);
      if (!res.ok) {
        addToast("Pricing Pending", res.reason, "info");
        return;
      }
    }
    closeCart();
    router.push("/checkout");
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) {
      addToast("Sign in required", "Please sign in to submit a customer review.", "info");
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await floofApi.submitReview(
        {
          productId: product.id,
          rating: reviewRating,
          title: reviewTitle.trim() || undefined,
          comment: reviewComment.trim(),
        },
        token
      );
      addToast("Review submitted", res.message, "success");
      setReviewTitle("");
      setReviewComment("");
    } catch (err) {
      addToast(
        "Review failed",
        err instanceof Error ? err.message : "Could not submit review.",
        "warning"
      );
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:py-12 space-y-14">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 font-mono text-xs font-bold text-floof-brown/75">
        <Link href="/" className="hover:text-floof-plum">Home</Link>
        <span>/</span>
        <Link href="/shop" className="hover:text-floof-plum">Shop</Link>
        <span>/</span>
        <Link href={`/category/${product.category.slug}`} className="text-floof-blue hover:underline">
          {product.category.name}
        </Link>
        <span>/</span>
        <span className="text-floof-plum">{product.name}</span>
      </nav>

      {/* Top Product Section */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
        {/* Gallery */}
        <div className="lg:col-span-6 space-y-4">
          <div className="relative aspect-square overflow-hidden rounded-4xl border-3 border-floof-brown bg-floof-paper shadow-retro">
            <FloofProductVisual
              src={activeImage}
              alt={`${product.name} — ${product.plainName}`}
              name={product.name}
              plainName={product.plainName}
              categorySlug={product.category.slug}
              productSlug={product.slug}
              packSizeLabel={variant?.packSizeLabel}
              seasonalBadge={product.seasonalEdition}
              imgClassName="h-full w-full object-contain p-5"
            />
            {product.labelInfo.vegetarianSymbol && (
              <div className="absolute left-4 top-4 rounded-xl border border-floof-brown/40 bg-white/95 p-1.5 shadow-xs">
                <VegSymbol size="md" />
              </div>
            )}
          </div>

          {product.images.length > 1 && (
            <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
              {product.images.map((img, i) => (
                <button
                  key={img.id}
                  type="button"
                  onClick={() => setSelectedImageIdx(i)}
                  className={`aspect-square overflow-hidden rounded-2xl border-2 p-1 transition ${
                    i === selectedImageIdx
                      ? "border-floof-brown bg-floof-yellow shadow-retro-sm"
                      : "border-floof-brown/30 bg-floof-paper hover:border-floof-brown"
                  }`}
                >
                  <img
                    src={resolveAssetUrl(img.imageUrl)}
                    alt={img.altText || product.name}
                    className="h-full w-full object-contain"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info Column */}
        <div className="lg:col-span-6 space-y-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-2">
              <Link
                href={`/category/${product.category.slug}`}
                className="rounded-full border border-floof-brown bg-floof-yellow px-3 py-0.5 font-mono text-[11px] font-black uppercase text-floof-brown"
              >
                {product.category.name}
              </Link>
              <span className="rounded-full border border-floof-brown bg-floof-ivory px-3 py-0.5 font-mono text-[11px] font-black uppercase text-floof-plum">
                M/s Primova Foods
              </span>
              {product.labelInfo.vegetarianSymbol && <VegSymbol label />}
            </div>

            <h1 className="font-display text-4xl sm:text-5xl text-floof-plum leading-none">
              {product.name}
            </h1>
            <p className="mt-1.5 font-sans text-base font-extrabold uppercase tracking-wider text-floof-brown/80">
              {product.plainName}
            </p>
          </div>

          {product.tagline && (
            <div className="rounded-2xl border-2 border-floof-brown bg-floof-pink/40 px-4 py-3 font-editorial text-lg font-bold italic text-floof-plum">
              &ldquo;{product.tagline}&rdquo;
            </div>
          )}

          <FloofBadgeList
            badges={product.badges}
            nameStatus={product.nameStatus}
            seasonalEdition={product.seasonalEdition}
          />

          {/* Variant & Pack Size Selector */}
          {product.variants.length > 0 && (
            <div className="space-y-2 rounded-3xl border-2 border-floof-brown bg-floof-paper p-5 shadow-retro-sm">
              <p className="font-mono text-xs font-black uppercase tracking-wider text-floof-plum">
                Pack Size / Edition
              </p>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((v, i) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => {
                      setSelectedVariantIdx(i);
                      setQuantity(1);
                    }}
                    className={`rounded-2xl border-2 px-4 py-2 text-left transition ${
                      i === selectedVariantIdx
                        ? "border-floof-brown bg-floof-plum text-floof-cream shadow-retro-sm"
                        : "border-floof-brown/35 bg-floof-ivory text-floof-brown hover:border-floof-brown"
                    }`}
                  >
                    <div className="font-sans text-xs font-extrabold">{v.title}</div>
                    <div className="font-mono text-[10px] opacity-85">{v.packSizeLabel}</div>
                  </button>
                ))}
              </div>
              {variant?.editionDescription && (
                <p className="mt-2 rounded-xl border border-floof-brown/25 bg-floof-yellow/35 p-3 text-xs font-semibold text-floof-brown">
                  {variant.editionDescription}
                </p>
              )}

              {/* Price & MRP */}
              <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2 border-t border-dashed border-floof-brown/25 pt-4">
                <div>
                  {isPriced ? (
                    <div className="flex flex-wrap items-baseline gap-2.5">
                      <span className="font-mono text-3xl font-black text-floof-plum">
                        {formatPricePaise(variant.pricePaise)}
                      </span>
                      {variant.mrpPaise && variant.mrpPaise > (variant.pricePaise || 0) && (
                        <span className="font-mono text-sm text-floof-brown/50 line-through">
                          MRP {formatPricePaise(variant.mrpPaise)}
                        </span>
                      )}
                      {discountPct !== null && (
                        <span className="rounded-full bg-floof-red px-2.5 py-0.5 font-mono text-xs font-bold text-floof-cream">
                          SAVE {discountPct}%
                        </span>
                      )}
                    </div>
                  ) : (
                    <div className="inline-flex items-center gap-2 rounded-xl border border-floof-brown/40 bg-floof-cream px-3 py-1.5 font-mono text-xs font-extrabold text-floof-brown">
                      <Info className="h-4 w-4 text-floof-red" />
                      MRP &amp; Selling Price Pending Final Printed Label
                    </div>
                  )}
                </div>

                <span className="font-mono text-xs font-bold uppercase text-floof-brown/75">
                  {inStock
                    ? `${variant.availableStock} available`
                    : isPriced
                      ? "Out of Stock"
                      : "Awaiting Launch Pricing"}
                </span>
              </div>

              {/* Quantity & Action Buttons */}
              <div className="mt-4 flex flex-wrap items-center gap-3">
                {isPriced && inStock ? (
                  <>
                    <div className="inline-flex items-center rounded-full border-2 border-floof-brown bg-floof-ivory px-1 py-1">
                      <button
                        type="button"
                        onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                        aria-label="Decrease quantity"
                        className="rounded-full p-2 hover:bg-floof-yellow"
                      >
                        <Minus className="h-4 w-4" />
                      </button>
                      <span className="w-10 text-center font-mono text-sm font-black">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setQuantity((q) => Math.min(variant.availableStock || 10, q + 1))
                        }
                        aria-label="Increase quantity"
                        className="rounded-full p-2 hover:bg-floof-yellow"
                      >
                        <Plus className="h-4 w-4" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={handleAdd}
                      className="flex-1 floof-btn-secondary text-xs py-3.5"
                    >
                      <ShoppingBag className="h-4 w-4" />
                      Add to Cart
                    </button>
                    <button
                      type="button"
                      onClick={handleBuyNow}
                      className="flex-1 floof-btn-primary text-xs py-3.5"
                    >
                      <Zap className="h-4 w-4" />
                      Buy Now
                    </button>
                  </>
                ) : (
                  <Link
                    href="/contact"
                    className="flex-1 floof-btn-secondary text-xs py-3.5 text-center"
                  >
                    Enquire About Launch Availability
                  </Link>
                )}

                <button
                  type="button"
                  onClick={async () => {
                    const saved = await toggleWishlist(product.id, token);
                    addToast(
                      saved ? "Added to Wishlist" : "Removed from Wishlist",
                      product.name,
                      "info"
                    );
                  }}
                  aria-label="Wishlist toggle"
                  className={`inline-flex items-center gap-2 rounded-full border-2 border-floof-brown px-4 py-3.5 font-mono text-xs font-extrabold shadow-retro-sm transition ${
                    wished
                      ? "bg-floof-red text-floof-cream"
                      : "bg-floof-ivory text-floof-brown hover:bg-floof-pink"
                  }`}
                >
                  <Heart className={`h-4 w-4 ${wished ? "fill-current" : ""}`} />
                  {wished ? "Wishlisted" : "Wishlist"}
                </button>
              </div>

              {cartItem && (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-floof-brown bg-floof-mint/35 px-4 py-3">
                  <div className="flex items-center gap-2 font-mono text-xs font-black text-floof-brown">
                    <span>In your cart: {cartItem.quantity} pack(s)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="inline-flex items-center rounded-full border-2 border-floof-brown bg-floof-paper px-1 py-0.5">
                      <button
                        type="button"
                        onClick={() => updateQuantity(variant.id, cartItem.quantity - 1)}
                        aria-label="Decrease cart quantity"
                        className="rounded-full p-1.5 hover:bg-floof-yellow"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-8 text-center font-mono text-xs font-black">
                        {cartItem.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateQuantity(variant.id, cartItem.quantity + 1)}
                        disabled={cartItem.quantity >= (variant.availableStock || 99)}
                        aria-label="Increase cart quantity"
                        className="rounded-full p-1.5 hover:bg-floof-yellow disabled:opacity-40"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        removeItem(variant.id);
                        addToast(`${product.name} removed from cart`, undefined, "info");
                      }}
                      aria-label="Remove item from cart"
                      className="inline-flex items-center gap-1 rounded-full border-2 border-floof-brown bg-floof-paper px-3 py-1.5 font-mono text-[11px] font-black text-floof-red hover:bg-floof-red hover:text-floof-cream transition"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Product Description Paragraphs (Preserved Verbatim with Bold) */}
          <div className="space-y-3 rounded-3xl border-2 border-floof-brown bg-floof-paper p-5 sm:p-6">
            <h2 className="font-mono text-xs font-black uppercase tracking-widest text-floof-red">
              Product Description
            </h2>
            <div className="space-y-3 text-sm sm:text-base leading-relaxed text-floof-brown">
              {product.descriptionParagraphs.map((para, i) => (
                <p key={i}>
                  <RichTextWithBold text={para} />
                </p>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* How to Make & Key Facts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="lg:col-span-6 rounded-3xl border-2 border-floof-brown bg-[#FFE5BC] p-6 sm:p-8 shadow-retro">
          <div className="flex items-center gap-2 mb-3">
            <Sparkles className="h-5 w-5 text-floof-red" />
            <h2 className="font-display text-2xl sm:text-3xl text-floof-plum">
              {product.howToMakeTitle || "How to Make"}
            </h2>
          </div>

          <ol className="space-y-3">
            {product.howToMakeSteps.map((step, i) => (
              <li
                key={i}
                className="flex items-start gap-3 rounded-2xl border-2 border-floof-brown bg-floof-paper p-3.5 text-sm font-semibold text-floof-brown"
              >
                <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-floof-brown bg-floof-yellow font-mono text-xs font-black">
                  {i + 1}
                </span>
                <span>
                  <RichTextWithBold text={step} />
                </span>
              </li>
            ))}
          </ol>

          {product.howToMakeNote && (
            <p className="mt-4 rounded-xl border border-floof-brown/30 bg-floof-paper/90 px-4 py-2.5 text-xs font-bold text-floof-brown">
              {product.howToMakeNote}
            </p>
          )}

          {product.adultServingNote && (
            <div className="mt-4 rounded-xl border-2 border-floof-blue bg-floof-blue/10 px-4 py-3 text-xs font-bold text-floof-blue">
              Bar-style serving suggestion (adults): {product.adultServingNote}
            </div>
          )}
        </section>

        <section className="lg:col-span-6 rounded-3xl border-2 border-floof-brown bg-floof-paper p-6 sm:p-8 shadow-retro space-y-4">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="h-5 w-5 text-floof-plum" />
            <h2 className="font-display text-2xl sm:text-3xl text-floof-plum">Key Facts</h2>
          </div>

          {product.keyFactsSummary && (
            <p className="rounded-2xl border border-floof-brown/25 bg-floof-ivory p-4 text-sm font-semibold leading-relaxed text-floof-brown">
              {product.keyFactsSummary}
            </p>
          )}

          {product.pairings && (
            <div className="rounded-2xl border border-floof-brown/25 bg-floof-cream p-4">
              <p className="font-mono text-[11px] font-black uppercase tracking-wider text-floof-red mb-1">
                Pairs Best With
              </p>
              <p className="text-sm font-semibold text-floof-brown">{product.pairings}</p>
            </div>
          )}

          {product.allergenSummary && (
            <div className="rounded-2xl border border-floof-brown/25 bg-floof-pink/35 p-4">
              <p className="font-mono text-[11px] font-black uppercase tracking-wider text-floof-plum mb-1">
                Allergen Summary
              </p>
              <p className="text-sm font-bold text-floof-brown">{product.allergenSummary}</p>
            </div>
          )}
        </section>
      </div>

      {/* Mandatory Label Information Section (Never fabricated) */}
      <section className="rounded-4xl border-3 border-floof-brown bg-floof-paper p-6 sm:p-8 shadow-retro">
        <div className="flex flex-col justify-between gap-3 border-b-2 border-floof-brown pb-4 sm:flex-row sm:items-center">
          <div>
            <span className="font-mono text-[11px] font-black uppercase tracking-widest text-floof-red">
              Regulatory &amp; Packaging Disclosure
            </span>
            <h2 className="font-display text-2xl sm:text-3xl text-floof-plum">
              Label Information
            </h2>
          </div>

          {product.labelInfo.verificationStatus === "verified" ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-700 bg-emerald-100 px-3.5 py-1.5 font-mono text-xs font-bold text-emerald-900">
              <CheckCircle2 className="h-4 w-4" /> Verified Against Printed Label
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-floof-brown bg-floof-yellow px-3.5 py-1.5 font-mono text-xs font-bold text-floof-brown">
              <AlertTriangle className="h-4 w-4 text-floof-red" />
              Final Label Verification Pending (Unverified fields withheld)
            </span>
          )}
        </div>

        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-2">
          <dl>
            <LabelRow label="Net Quantity" value={product.labelInfo.netQuantity} />
            <LabelRow
              label="MRP (Inclusive of all taxes)"
              value={
                product.labelInfo.mrpInclusiveTaxes ||
                (variant?.mrpPaise ? formatPricePaise(variant.mrpPaise) : null)
              }
            />
            <LabelRow
              label="Unit Sale Price"
              value={product.labelInfo.unitSalePrice || variant?.unitSalePriceDisplay}
            />
            <LabelRow label="Manufacturer Name" value={product.labelInfo.manufacturerName} />
            <LabelRow label="Manufacturer Address" value={product.labelInfo.manufacturerAddress} />
            <LabelRow label="Packer Details" value={product.labelInfo.packerDetails} />
            <LabelRow label="Consumer Care" value={product.labelInfo.consumerCareDetails} />
            <LabelRow label="Country of Origin" value={product.labelInfo.countryOfOrigin} />
            <LabelRow
              label="FSSAI Logo & Licence No."
              value={
                product.labelInfo.fssaiLicenceNo && product.labelInfo.fssaiLogoVerified
                  ? `FSSAI Lic. No. ${product.labelInfo.fssaiLicenceNo}`
                  : null
              }
            />
            <div className="flex items-center justify-between pt-3 text-xs sm:text-sm">
              <dt className="font-bold text-floof-brown/80">Vegetarian Symbol</dt>
              <dd>{product.labelInfo.vegetarianSymbol ? <VegSymbol label /> : "—"}</dd>
            </div>
          </dl>

          <div className="space-y-4">
            <div className="rounded-2xl border-2 border-floof-brown/30 bg-floof-ivory p-4">
              <h3 className="font-mono text-xs font-black uppercase tracking-wider text-floof-plum">
                Ingredients
              </h3>
              <p className="mt-2 text-sm text-floof-brown/90">
                {product.ingredients.ingredientsText ||
                  "Complete ingredient declaration will be published once final printed packaging label is verified."}
              </p>
              <p className="mt-3 text-xs font-bold text-floof-red">
                Allergen Declaration:{" "}
                <span className="text-floof-brown font-semibold">
                  {product.ingredients.allergenDeclaration || "Pending final printed label"}
                </span>
              </p>
            </div>

            <div className="rounded-2xl border-2 border-floof-brown/30 bg-floof-ivory p-4">
              <h3 className="font-mono text-xs font-black uppercase tracking-wider text-floof-plum mb-2">
                Nutrition Information
              </h3>
              {product.nutrition.verificationStatus === "verified" &&
              product.nutrition.energyKcal ? (
                <div className="grid grid-cols-2 gap-2 font-mono text-xs">
                  <div>Serving Size: {product.nutrition.servingSize || "—"}</div>
                  <div>Energy: {product.nutrition.energyKcal} kcal</div>
                  <div>Protein: {product.nutrition.proteinG || "—"} g</div>
                  <div>Carbohydrates: {product.nutrition.carbohydrateG || "—"} g</div>
                  <div>Total Sugars: {product.nutrition.totalSugarsG || "—"} g</div>
                  <div>Added Sugars: {product.nutrition.addedSugarsG || "—"} g</div>
                  <div>Total Fat: {product.nutrition.totalFatG || "—"} g</div>
                  <div>Sodium: {product.nutrition.sodiumMg || "—"} mg</div>
                </div>
              ) : (
                <p className="text-xs italic text-floof-brown/75">
                  Laboratory-verified nutrition table pending final printed label approval. Zero
                  estimated values are displayed.
                </p>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Authentic Reviews (Zero fake reviews) */}
      <section className="rounded-4xl border-2 border-floof-brown bg-floof-paper p-6 sm:p-8 shadow-retro">
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center mb-6">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl text-floof-plum">
              Customer Reviews ({reviews.length})
            </h2>
            <p className="text-xs text-floof-brown/75">
              Only authentic customer-submitted, admin-approved reviews are published here.
            </p>
          </div>
          {product.reviewsCount > 0 && (
            <div className="inline-flex items-center gap-1.5 rounded-full border border-floof-brown bg-floof-yellow px-3 py-1 font-mono text-xs font-black">
              <Star className="h-4 w-4 fill-current text-floof-red" />
              {product.averageRating} / 5
            </div>
          )}
        </div>

        {reviews.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-floof-brown/30 bg-floof-ivory p-5 text-sm font-medium text-floof-brown/80">
            No customer reviews published yet for {product.name}.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 mb-6">
            {reviews.map((r) => (
              <div key={r.id} className="rounded-2xl border-2 border-floof-brown/30 bg-floof-ivory p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-extrabold text-floof-plum">{r.author_name}</span>
                  <span className="font-mono text-floof-brown/60">{formatIndianDate(r.created_at)}</span>
                </div>
                <div className="mt-1 flex items-center gap-0.5 text-floof-orange">
                  {Array.from({ length: r.rating }).map((_, idx) => (
                    <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                  ))}
                </div>
                {r.title && <p className="mt-2 font-bold text-sm">{r.title}</p>}
                <p className="mt-1 text-sm text-floof-brown/85">{r.comment}</p>
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleReviewSubmit} className="mt-6 border-t border-floof-brown/15 pt-6 space-y-3">
          <h3 className="font-mono text-xs font-black uppercase tracking-wider text-floof-plum">
            Leave a Review {user ? `as ${user.name}` : "(Sign in to post)"}
          </h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <select
              value={reviewRating}
              onChange={(e) => setReviewRating(Number(e.target.value))}
              className="rounded-xl border-2 border-floof-brown bg-floof-ivory px-3 py-2 text-sm font-bold"
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} Star{n > 1 ? "s" : ""}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={reviewTitle}
              onChange={(e) => setReviewTitle(e.target.value)}
              placeholder="Headline (optional)"
              className="sm:col-span-2 rounded-xl border-2 border-floof-brown bg-floof-ivory px-3 py-2 text-sm font-semibold"
            />
          </div>
          <textarea
            rows={2}
            required
            value={reviewComment}
            onChange={(e) => setReviewComment(e.target.value)}
            placeholder="Share your experience preparing or tasting this Primova Foods product..."
            className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3 py-2 text-sm font-semibold"
          />
          <button
            type="submit"
            disabled={submittingReview}
            className="floof-btn-secondary py-2 px-5 text-xs"
          >
            {submittingReview ? "Submitting..." : "Submit Review for Moderation"}
          </button>
        </form>
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section>
          <h2 className="mb-6 font-display text-3xl text-floof-plum">You Might Also Love</h2>
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {relatedProducts.map((rp) => (
              <FloofProductCard key={rp.id} product={rp} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
