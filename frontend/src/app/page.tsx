"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Flame, Mail, Sparkles, Star } from "lucide-react";
import { useStorefrontData } from "@/hooks/useStorefrontData";
import { floofApi, resolveAssetUrl } from "@/lib/api";
import { FloofProductCard } from "@/components/floof/FloofProductCard";
import { FloofPackArtwork, FloofProductVisual } from "@/components/floof/FloofPackArtwork";
import { FloofBadgeList, RichTextWithBold, VegSymbol } from "@/components/floof/FloofBadges";
import { FloofInteractiveTimeline } from "@/components/floof/FloofInteractiveTimeline";
import { FloofHorizontalGallery } from "@/components/floof/FloofHorizontalGallery";
import { FloofBenefitsSection } from "@/components/floof/FloofBenefitsSection";
import { FloofWholesaleSection } from "@/components/floof/FloofWholesaleSection";
import { FloofReviewsSection } from "@/components/floof/FloofReviewsSection";
import { ScrollReveal } from "@/components/animation/ScrollReveal";
import { MarqueeBanner } from "@/components/animation/MarqueeBanner";
import { MagneticButton } from "@/components/animation/MagneticButton";
import { ParallaxContainer } from "@/components/animation/ParallaxContainer";
import { useToast } from "@/hooks/useToast";
import { formatPricePaise } from "@/lib/formatters";
import type { Category, Product } from "@/types/floof";

const CATEGORY_THEMES: Record<string, { bg: string; badge: string }> = {
  "pancakes-bakes": {
    bg: "bg-[#FFE5BC]",
    badge: "bg-floof-orange text-floof-brown",
  },
  "milkshake-mixes": {
    bg: "bg-floof-pink/75",
    badge: "bg-floof-plum text-floof-cream",
  },
  "mocktail-mixes": {
    bg: "bg-[#CBEAD9]",
    badge: "bg-floof-blue text-floof-cream",
  },
  "snack-seasonings": {
    bg: "bg-[#FAD0BA]",
    badge: "bg-floof-red text-floof-cream",
  },
};

export default function HomePage() {
  const { data, isLoading, error, loadBootstrap } = useStorefrontData();
  const { addToast } = useToast();
  const shouldReduceMotion = useReducedMotion();
  const heroRef = useRef<HTMLDivElement>(null);
  const heroAnimatedRef = useRef(false);

  const [shelfTab, setShelfTab] = useState<string>("bestsellers");
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [subscribing, setSubscribing] = useState(false);

  useEffect(() => {
    loadBootstrap();
  }, [loadBootstrap]);

  useEffect(() => {
    if (!heroRef.current || heroAnimatedRef.current || shouldReduceMotion) return;
    heroAnimatedRef.current = true;

    const ctx = gsap.context(() => {
      gsap.from(".hero-stagger", {
        y: 26,
        opacity: 0,
        duration: 0.72,
        stagger: 0.08,
        ease: "power3.out",
        clearProps: "transform",
      });
      gsap.from(".hero-poster-reveal", {
        scale: 0.92,
        rotate: 3,
        opacity: 0,
        duration: 0.85,
        delay: 0.12,
        ease: "power3.out",
      });
    }, heroRef);
    return () => ctx.revert();
  }, [shouldReduceMotion]);

  const categories: Category[] = data?.categories ?? [];
  const products: Product[] = data?.products ?? [];
  const banners = data?.banners ?? [];
  const sections = data?.sections ?? {};
  const sectionsOrdered = data?.sectionsOrdered ?? [];
  const gallery = data?.gallery ?? [];
  const approvedReviews = data?.approvedReviews ?? [];

  const mainBanner = banners.find((b) => b.placement === "hero") ?? banners[0];

  const heroSpotlightProduct = useMemo(() => {
    return (
      products.find((p) => p.slug === "vanilla-cloud") ??
      products.find((p) => p.isProductOfWeek) ??
      products[0]
    );
  }, [products]);

  const productOfWeek = useMemo(() => {
    return (
      products.find((p) => p.isProductOfWeek && p.slug !== "vanilla-cloud") ??
      products.find((p) => p.slug === "choconana") ??
      products.find((p) => p.isProductOfWeek) ??
      products[0]
    );
  }, [products]);

  const shelfProducts = useMemo(() => {
    if (shelfTab === "bestsellers") {
      return products.filter((p) => p.isBestseller).slice(0, 8);
    }
    if (shelfTab === "new_arrivals") {
      return products.filter((p) => p.isNewArrival).slice(0, 8);
    }
    return products.filter((p) => p.category.slug === shelfTab).slice(0, 8);
  }, [products, shelfTab]);

  const handleNewsletter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubscribing(true);
    try {
      const res = await floofApi.subscribeNewsletter(newsletterEmail);
      addToast("You're on the list!", res.message, "success");
      setNewsletterEmail("");
    } catch (err) {
      addToast(
        "Subscription error",
        err instanceof Error ? err.message : "Could not subscribe.",
        "warning"
      );
    } finally {
      setSubscribing(false);
    }
  };

  // Helper checking CMS visibility cleanly (default visible unless explicitly disabled in Admin)
  const isSectionVisible = (key: string) => {
    if (sectionsOrdered.length === 0) return true;
    return Boolean(sections[key]);
  };

  const renderOrderedBlock = (key: string) => {
    switch (key) {
      case "shop_by_category":
        return (
          <section key="shop_by_category" className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6">
            <ScrollReveal>
              <div className="mb-7 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
                <div>
                  <span className="inline-block rounded-full border border-floof-brown bg-floof-yellow px-3 py-0.5 font-mono text-[10px] font-black uppercase tracking-widest text-floof-brown">
                    {sections.shop_by_category?.subheading || "4 Kitchen Collections"}
                  </span>
                  <h2 className="mt-2 font-display text-3xl sm:text-5xl text-floof-plum">
                    {sections.shop_by_category?.heading || "Shop by Category"}
                  </h2>
                </div>
                <Link
                  href="/shop"
                  className="font-mono text-xs font-black uppercase tracking-wider text-floof-blue hover:underline"
                >
                  View All {products.length} Published SKUs →
                </Link>
              </div>
            </ScrollReveal>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {categories.map((cat, idx) => {
                const theme = CATEGORY_THEMES[cat.slug] ?? {
                  bg: "bg-floof-ivory",
                  badge: "bg-floof-plum text-floof-cream",
                };
                return (
                  <ScrollReveal key={cat.id} delay={idx * 0.05}>
                    <Link
                      href={`/category/${cat.slug}`}
                      className={`group flex h-full flex-col justify-between rounded-3xl border-3 border-floof-brown ${theme.bg} p-5 shadow-retro transition-all hover:-translate-y-1.5 hover:shadow-retro-lg`}
                    >
                      <div>
                        <div className="mb-3 flex items-center justify-between gap-2">
                          <span
                            className={`rounded-full border border-floof-brown px-3 py-1 font-mono text-[10px] font-black uppercase tracking-wider ${theme.badge}`}
                          >
                            {cat.productCount} Items
                          </span>
                          <ArrowRight className="h-5 w-5 text-floof-brown transition-transform group-hover:translate-x-1" />
                        </div>
                        <h3 className="font-display text-2xl text-floof-plum leading-snug">
                          {cat.name}
                        </h3>
                        {cat.tagline && (
                          <p className="mt-1.5 text-xs font-bold leading-relaxed text-floof-brown/85">
                            {cat.tagline}
                          </p>
                        )}
                      </div>

                      <div className="floof-sheen-target mt-4 h-36 overflow-hidden rounded-2xl border-2 border-floof-brown bg-floof-paper">
                        {cat.heroImage ? (
                          <img
                            src={resolveAssetUrl(cat.heroImage)}
                            alt={cat.name}
                            loading="lazy"
                            className="h-full w-full object-contain p-2 transition-transform duration-500 group-hover:scale-108 group-hover:-rotate-2"
                          />
                        ) : (
                          <FloofPackArtwork
                            name={cat.name}
                            plainName={cat.tagline || "Café-style Mixes"}
                            categorySlug={cat.slug}
                            productSlug={`${cat.slug}-preview`}
                            packSizeLabel="150 g pouches"
                          />
                        )}
                      </div>
                    </Link>
                  </ScrollReveal>
                );
              })}
            </div>
          </section>
        );

      case "bestsellers":
        return (
          <section
            key="bestsellers"
            id="pantry-shelf"
            className="border-y-4 border-floof-brown bg-floof-ivory/90 py-14"
          >
            <div className="mx-auto max-w-7xl px-4 sm:px-6 space-y-7">
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
                <div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-floof-brown bg-floof-red px-3 py-0.5 font-mono text-[10px] font-black uppercase tracking-widest text-floof-cream">
                    <Flame className="h-3.5 w-3.5" /> Interactive Pantry Shelf
                  </span>
                  <h2 className="mt-2 font-display text-3xl sm:text-5xl text-floof-plum">
                    {sections.bestsellers?.heading || "Bestselling Pantry Drops"}
                  </h2>
                  {sections.bestsellers?.subheading && (
                    <p className="mt-1 text-sm font-semibold text-floof-brown/80">
                      {sections.bestsellers.subheading}
                    </p>
                  )}
                </div>

                {/* Concept-B Style Interactive Filter Tabs with Sliding Pill */}
                <div className="flex flex-wrap gap-2">
                  {[
                    { id: "bestsellers", label: "★ Bestsellers" },
                    { id: "new_arrivals", label: "New Arrivals" },
                    ...categories.map((c) => ({ id: c.slug, label: c.name })),
                  ].map((tabItem) => {
                    const active = shelfTab === tabItem.id;
                    return (
                      <button
                        key={tabItem.id}
                        type="button"
                        onClick={() => setShelfTab(tabItem.id)}
                        className={`relative rounded-full border-2 border-floof-brown px-4 py-1.5 font-mono text-[11px] font-black uppercase tracking-wider transition-transform ${
                          active
                            ? "text-floof-yellow shadow-retro-sm -translate-y-0.5"
                            : "bg-floof-paper text-floof-brown hover:bg-floof-yellow"
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId={shouldReduceMotion ? undefined : "pantryShelfTabPill"}
                            transition={{ type: "spring", stiffness: 360, damping: 28 }}
                            className="absolute inset-0 rounded-full bg-floof-plum"
                          />
                        )}
                        <span className="relative z-10">{tabItem.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {isLoading && products.length === 0 ? (
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {[1, 2, 3, 4].map((n) => (
                    <div
                      key={n}
                      className="h-96 animate-pulse rounded-3xl border-2 border-floof-brown/30 bg-floof-paper"
                    />
                  ))}
                </div>
              ) : (
                <AnimatePresence mode="wait">
                  <motion.div
                    key={shelfTab}
                    initial={shouldReduceMotion ? false : { opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={shouldReduceMotion ? undefined : { opacity: 0, y: -10 }}
                    transition={{ duration: 0.25 }}
                    className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4"
                  >
                    {shelfProducts.map((p, idx) => (
                      <motion.div
                        key={p.id}
                        initial={shouldReduceMotion ? false : { opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.3, delay: Math.min(idx * 0.04, 0.24) }}
                      >
                        <FloofProductCard product={p} />
                      </motion.div>
                    ))}
                  </motion.div>
                </AnimatePresence>
              )}

              <div className="pt-2 text-center">
                <MagneticButton strength={0.16}>
                  <Link href="/shop" className="floof-btn-primary text-xs px-8 py-3.5">
                    View Full PRIMOVA Foods Catalogue ({products.length} Published SKUs) →
                  </Link>
                </MagneticButton>
              </div>
            </div>
          </section>
        );

      case "brand_story_timeline":
        return <FloofInteractiveTimeline key="brand_story_timeline" section={sections.brand_story_timeline} />;

      case "product_of_week":
        return productOfWeek ? (
          <section
            key="product_of_week"
            className="relative overflow-hidden border-y-4 border-floof-brown bg-floof-plum py-14 text-floof-cream bg-halftone-plum"
          >
            {/* Subtle rotating spotlight burst */}
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-15 overflow-hidden">
              <div
                className="h-[110vmax] w-[110vmax] floof-spin-slow"
                style={{
                  background:
                    "repeating-conic-gradient(from 0deg, rgba(248, 195, 36, 0.45) 0deg 8deg, transparent 8deg 24deg)",
                }}
              />
            </div>

            <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
              <ScrollReveal direction="zoom">
                <div className="grid grid-cols-1 items-center gap-8 rounded-4xl border-4 border-floof-yellow bg-floof-cream p-6 sm:p-10 text-floof-brown shadow-retro-lg lg:grid-cols-12">
                  <div className="lg:col-span-5 relative">
                    <motion.div
                      animate={shouldReduceMotion ? undefined : { y: [0, -6, 0] }}
                      transition={{ repeat: Infinity, duration: 4.2, ease: "easeInOut" }}
                      className="group floof-sheen-target aspect-square overflow-hidden rounded-3xl border-[3px] border-floof-brown bg-floof-paper shadow-retro"
                    >
                      <FloofProductVisual
                        src={productOfWeek.primaryImage}
                        alt={productOfWeek.name}
                        name={productOfWeek.name}
                        plainName={productOfWeek.plainName}
                        categorySlug={productOfWeek.category.slug}
                        productSlug={productOfWeek.slug}
                        seasonalBadge={productOfWeek.seasonalEdition}
                      />
                    </motion.div>
                  </div>

                  <div className="lg:col-span-7 space-y-4">
                    <div className="inline-flex items-center gap-2 rounded-full border-2 border-floof-brown bg-floof-yellow px-4 py-1 font-mono text-xs font-black uppercase">
                      <Star className="h-3.5 w-3.5 fill-current text-floof-red" />
                      Product Spotlight of the Week
                    </div>
                    <h2 className="font-display text-4xl sm:text-5xl text-floof-plum">
                      {productOfWeek.name}
                    </h2>
                    <p className="text-sm font-extrabold uppercase tracking-wider text-floof-brown/75">
                      {productOfWeek.plainName} • {productOfWeek.category.name}
                    </p>
                    {productOfWeek.tagline && (
                      <p className="font-editorial text-xl font-bold italic text-floof-red">
                        &ldquo;{productOfWeek.tagline}&rdquo;
                      </p>
                    )}
                    <FloofBadgeList
                      badges={productOfWeek.badges}
                      seasonalEdition={productOfWeek.seasonalEdition}
                    />
                    {productOfWeek.descriptionParagraphs[0] && (
                      <p className="text-sm sm:text-base leading-relaxed text-floof-brown/90">
                        <RichTextWithBold text={productOfWeek.descriptionParagraphs[0]} />
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-4 pt-2">
                      <MagneticButton strength={0.18}>
                        <Link href={`/product/${productOfWeek.slug}`} className="floof-btn-primary text-xs">
                          Explore {productOfWeek.name} <ArrowRight className="h-4 w-4" />
                        </Link>
                      </MagneticButton>
                      {productOfWeek.pricing.isPriced ? (
                        <span className="rounded-xl border-2 border-floof-brown bg-floof-yellow px-3.5 py-1.5 font-mono text-sm font-black text-floof-brown shadow-retro-sm">
                          {formatPricePaise(productOfWeek.pricing.minPricePaise)}
                        </span>
                      ) : (
                        <span className="font-mono text-xs font-bold text-floof-brown/75">
                          MRP Pending Final Printed Label
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </ScrollReveal>
            </div>
          </section>
        ) : null;

      case "brand_benefits":
        return <FloofBenefitsSection key="brand_benefits" section={sections.brand_benefits} />;

      case "lifestyle_gallery":
        return (
          <FloofHorizontalGallery
            key="lifestyle_gallery"
            gallery={gallery}
            section={sections.lifestyle_gallery}
          />
        );

      case "wholesale_banner":
        return <FloofWholesaleSection key="wholesale_banner" section={sections.wholesale_banner} />;

      case "reviews_spotlight":
        return (
          <FloofReviewsSection
            key="reviews_spotlight"
            reviews={approvedReviews}
            section={sections.reviews_spotlight}
          />
        );

      case "brand_intro":
        return (
          <section key="brand_intro" className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6">
            <div className="grid grid-cols-1 items-center gap-8 rounded-4xl border-[3px] border-floof-brown bg-floof-paper p-6 sm:p-10 shadow-retro lg:grid-cols-12">
              <ScrollReveal direction="right" className="lg:col-span-7 space-y-4">
                <span className="font-mono text-xs font-black uppercase tracking-widest text-floof-red">
                  Meet M/s PRIMOVA Foods
                </span>
                <h2 className="font-display text-3xl sm:text-4xl text-floof-plum">
                  {sections.brand_intro?.heading || "Made for Real Kitchens by M/s PRIMOVA Foods"}
                </h2>
                <p className="text-base leading-relaxed text-floof-brown/90">
                  <RichTextWithBold
                    text={
                      sections.brand_intro?.bodyText ||
                      "PRIMOVA Foods is a food company based in New Delhi that makes flavour-forward products for young India. Everything starts with one question: is this as tasty as it can be?"
                    }
                  />
                </p>
                <div className="flex flex-wrap gap-3 pt-2">
                  <MagneticButton strength={0.16}>
                    <Link href="/about" className="floof-btn-primary text-xs">
                      Read Our Story <ArrowRight className="h-4 w-4" />
                    </Link>
                  </MagneticButton>
                  <Link href="/contact" className="floof-btn-secondary text-xs">
                    Contact PRIMOVA Foods
                  </Link>
                </div>
              </ScrollReveal>

              <ScrollReveal direction="left" delay={0.08} className="lg:col-span-5 grid grid-cols-2 gap-3">
                <div className="group floof-sheen-target overflow-hidden rounded-2xl border-2 border-floof-brown bg-floof-cream shadow-retro-sm -rotate-1 transition-transform duration-300 hover:rotate-0">
                  <img
                    src="/images/floof/lifestyle/vanilla-cloud-pancake-delight-10.png"
                    alt="PRIMOVA Foods Vanilla Cloud kitchen scene"
                    loading="lazy"
                    className="h-44 w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="group floof-sheen-target overflow-hidden rounded-2xl border-2 border-floof-brown bg-floof-cream shadow-retro-sm rotate-1 transition-transform duration-300 hover:rotate-0">
                  <img
                    src="/images/floof/lifestyle/floof-choconana-pancake-breakfast-23.png"
                    alt="PRIMOVA Foods Choconana pancake breakfast"
                    loading="lazy"
                    className="h-44 w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="col-span-2 rounded-2xl border-2 border-floof-brown bg-floof-yellow/50 px-4 py-3 font-mono text-xs font-bold text-floof-brown">
                  100% Vegetarian Lineup • Egg-Free Pancakes • Transparent Clean-Label Philosophy
                </div>
              </ScrollReveal>
            </div>
          </section>
        );

      default:
        return null;
    }
  };

  // Default order when sectionsOrdered hasn't loaded yet or uses upgraded sequence
  const BLOCK_ORDER = useMemo(() => {
    const coreKeys = new Set([
      "shop_by_category",
      "bestsellers",
      "brand_story_timeline",
      "product_of_week",
      "brand_benefits",
      "lifestyle_gallery",
      "wholesale_banner",
      "reviews_spotlight",
      "brand_intro",
    ]);
    if (sectionsOrdered.length > 0) {
      const fromDb = sectionsOrdered
        .map((s) => s.sectionKey)
        .filter((k) => coreKeys.has(k));
      if (fromDb.length >= 4) return fromDb;
    }
    return [
      "shop_by_category",
      "bestsellers",
      "brand_story_timeline",
      "product_of_week",
      "brand_benefits",
      "lifestyle_gallery",
      "wholesale_banner",
      "reviews_spotlight",
      "brand_intro",
    ];
  }, [sectionsOrdered]);

  const heroHeadline = (mainBanner?.title || "BIG FLAVOUR. ZERO FUSS.").trim();
  const useRetroTriSplitHero =
    heroHeadline.toUpperCase() === "BIG FLAVOUR. ZERO FUSS.";

  return (
    <div className="flex flex-col">
      {/* SECTION 1: CONCEPT-B INSPIRED RETRO POSTER HERO */}
      {isSectionVisible("hero") && (
        <section
          ref={heroRef}
          className="relative overflow-hidden border-b-4 border-floof-brown bg-floof-cream bg-halftone-cream"
        >
          <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:py-16">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
              {/* Hero Left Poster Typography */}
              <div className="lg:col-span-6 space-y-5">
                <div className="hero-stagger inline-flex items-center gap-2 rounded-full border-2 border-floof-brown bg-floof-yellow px-4 py-1.5 font-mono text-xs font-black uppercase tracking-widest text-floof-brown shadow-retro-sm">
                  <Sparkles className="h-3.5 w-3.5 text-floof-red" />
                  <span>M/s PRIMOVA Foods</span>
                </div>

                <h1 className="hero-stagger font-display text-5xl sm:text-6xl xl:text-[4.6rem] leading-[0.95] tracking-tight text-floof-plum">
                  {useRetroTriSplitHero ? (
                    <>
                      <span className="block">BIG</span>
                      <span className="my-1.5 inline-block -rotate-2 rounded-xl border-4 border-floof-brown bg-floof-paper px-4 py-1 text-floof-red shadow-retro-lg">
                        FLAVOUR.
                      </span>
                      <span className="block drop-shadow-[3px_3px_0px_#F8C324]">ZERO FUSS.</span>
                    </>
                  ) : (
                    <span className="block drop-shadow-[3px_3px_0px_#F8C324]">{heroHeadline}</span>
                  )}
                </h1>

                <p className="hero-stagger max-w-xl font-sans text-base sm:text-lg font-semibold leading-relaxed text-floof-brown/90">
                  {mainBanner?.subtitle ||
                    sections.hero?.bodyText ||
                    "PRIMOVA Foods offers 28 products across four categories: pancake mixes, milkshake mixes, mocktail mixes and snack seasonings. Every recipe is egg-free and suitable for vegetarians."}
                </p>

                <div className="hero-stagger flex flex-wrap items-center gap-3.5 pt-1">
                  <MagneticButton strength={0.2}>
                    <Link
                      href={mainBanner?.cta_link || "/shop"}
                      className="floof-btn-primary text-sm px-7 py-3.5"
                    >
                      {mainBanner?.cta_label || "Shop All PRIMOVA Foods"}
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </MagneticButton>
                  <MagneticButton strength={0.14}>
                    <a
                      href="#wholesale"
                      className="floof-btn-secondary text-sm px-6 py-3.5"
                    >
                      Wholesale &amp; Café Supply
                    </a>
                  </MagneticButton>
                </div>

                <div className="hero-stagger flex flex-wrap items-center gap-3 pt-2">
                  <span className="inline-flex items-center gap-1.5 rounded-xl border-2 border-floof-brown bg-white px-3 py-1.5 font-mono text-[11px] font-black text-floof-brown shadow-retro-sm">
                    <VegSymbol /> 100% Vegetarian Range
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-xl border-2 border-floof-brown bg-floof-pink/60 px-3 py-1.5 font-mono text-[11px] font-black text-floof-plum shadow-retro-sm">
                    4 Collections • Pan-India
                  </span>
                </div>
              </div>

              {/* Hero Right Neo-Brutalist Retro Spotlight Card + Layered 2.5D Parallax */}
              <div className="lg:col-span-6 relative">
                {/* Ambient rotating retro starburst behind poster */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-6 flex items-center justify-center opacity-25 overflow-hidden"
                >
                  <div
                    className="h-[460px] w-[460px] rounded-full floof-spin-slow"
                    style={{
                      background:
                        "repeating-conic-gradient(from 0deg, rgba(248, 195, 36, 0.7) 0deg 10deg, transparent 10deg 22deg)",
                    }}
                  />
                </div>

                {/* Floating decorative confetti badges */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none hidden md:inline-flex floof-float-slow absolute left-2 top-4 z-10 h-9 w-9 items-center justify-center rounded-full border-2 border-floof-brown bg-floof-pink font-mono text-sm font-black text-floof-plum shadow-retro-sm"
                >
                  ★
                </span>
                <span
                  aria-hidden="true"
                  className="pointer-events-none hidden md:inline-flex floof-float-delayed absolute right-4 bottom-8 z-10 h-8 w-8 items-center justify-center rounded-xl border-2 border-floof-brown bg-floof-mint font-mono text-sm font-black text-floof-brown shadow-retro-sm rotate-12"
                >
                  ✦
                </span>

                <div className="hero-poster-reveal relative mx-auto max-w-lg pt-4 pb-6 px-2 sm:px-6">
                  {/* Rotating circular seal stamp with foreground parallax */}
                  <ParallaxContainer offset={14} className="absolute right-2 top-0 z-20">
                    <div className="flex h-20 w-20 items-center justify-center rounded-full border-[3px] border-floof-brown bg-floof-yellow text-center font-mono text-[9px] font-black uppercase leading-tight text-floof-brown shadow-retro floof-spin-slow">
                      <span>
                        100%
                        <br />
                        EGG-FREE
                        <br />
                        VEG
                      </span>
                    </div>
                  </ParallaxContainer>

                  {/* Tilted Featured Pack Poster Card with opposing subtle depth parallax */}
                  <ParallaxContainer offset={-10}>
                    <motion.div
                      whileHover={shouldReduceMotion ? undefined : { rotate: 0, scale: 1.015 }}
                      transition={{ type: "spring", stiffness: 260, damping: 20 }}
                      className="group relative rounded-4xl border-4 border-floof-brown bg-white p-4 sm:p-5 shadow-retro-lg rotate-1"
                    >
                      <div className="floof-sheen-target aspect-[4/3.7] overflow-hidden rounded-2xl border-2 border-floof-brown bg-floof-ivory">
                        <FloofProductVisual
                          src={
                            mainBanner?.image_url ||
                            heroSpotlightProduct?.primaryImage ||
                            "/images/floof/pancakes-bakes/vanilla-cloud-pancake-mix-pouch-5.png"
                          }
                          alt={heroSpotlightProduct?.name || "PRIMOVA Foods Vanilla Cloud Pancake Mix"}
                          name={heroSpotlightProduct?.name || "Vanilla Cloud"}
                          plainName={heroSpotlightProduct?.plainName || "Classic Vanilla Pancake Mix"}
                          categorySlug={heroSpotlightProduct?.category.slug || "pancakes-bakes"}
                          productSlug={heroSpotlightProduct?.slug || "vanilla-cloud"}
                          imgClassName="h-full w-full object-contain p-3 transition-transform duration-700 group-hover:scale-105"
                        />
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-mono text-[10px] font-black uppercase tracking-wider text-floof-red">
                            ★ Kitchen Signature
                          </span>
                          <h2 className="font-display text-2xl sm:text-3xl text-floof-plum leading-none">
                            {heroSpotlightProduct?.name || "Vanilla Cloud"}
                          </h2>
                          <p className="mt-1 text-xs font-bold uppercase text-floof-brown/75">
                            {heroSpotlightProduct?.plainName || "Classic Vanilla Pancake Mix"}
                          </p>
                        </div>

                        <Link
                          href={`/product/${heroSpotlightProduct?.slug || "vanilla-cloud"}`}
                          className="rounded-2xl border-2 border-floof-brown bg-floof-yellow px-4 py-2 font-mono text-xs font-black text-floof-brown shadow-retro-sm transition-transform hover:-translate-y-0.5 hover:bg-floof-orange"
                        >
                          {heroSpotlightProduct?.pricing.isPriced
                            ? formatPricePaise(heroSpotlightProduct.pricing.minPricePaise)
                            : "View Pack →"}
                        </Link>
                      </div>
                    </motion.div>
                  </ParallaxContainer>

                  {/* Retro Speech-Bubble Callout with foreground parallax */}
                  <ParallaxContainer offset={16} className="relative -mt-4 ml-2 sm:ml-6 inline-block z-20">
                    <div className="-rotate-2 rounded-2xl border-[3px] border-floof-brown bg-white px-4 py-2.5 font-mono text-xs font-black text-floof-plum shadow-retro floof-float-slow">
                      &ldquo;
                      {heroSpotlightProduct?.tagline || "Soft, fluffy, and good with anything."}
                      &rdquo;
                    </div>
                  </ParallaxContainer>
                </div>
              </div>
            </div>
          </div>

          {/* Scrolling Retro Orange Marquee Ribbon */}
          <div className="border-t-2 border-floof-brown bg-floof-orange py-2.5 text-floof-brown">
            <MarqueeBanner
              items={[
                "BIG FLAVOUR. ZERO FUSS.",
                "ADD MILK. SHAKE. POUR. FLIP.",
                "100% VEGETARIAN RANGE",
                "PANCAKES & BAKES",
                "MILKSHAKE MIXES",
                "MOCKTAIL & SUMMER MIXES",
                "SNACK SEASONINGS",
                "M/S PRIMOVA FOODS",
              ]}
              separator="★"
              speedSec={26}
              itemClassName="font-mono text-xs font-black uppercase tracking-widest"
            />
          </div>
        </section>
      )}

      {error && (
        <div className="mx-auto mt-6 max-w-4xl rounded-2xl border-2 border-floof-red bg-floof-red/10 px-5 py-4 text-sm font-bold text-floof-red">
          API Notice: {error}. Ensure the PRIMOVA Foods PHP backend is running to load live database
          catalogue records.
        </div>
      )}

      {/* ADMIN-ORDERED & VISIBILITY-CONTROLLED HOMEPAGE SECTIONS */}
      {BLOCK_ORDER.map((sectionKey) =>
        isSectionVisible(sectionKey) ? renderOrderedBlock(sectionKey) : null
      )}

      {/* SECTION: NEWSLETTER SIGNUP */}
      {isSectionVisible("newsletter") && (
        <section
          id="newsletter"
          className="border-t-4 border-floof-brown bg-floof-yellow/65 py-14 bg-halftone-warm"
        >
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6">
            <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-floof-brown bg-floof-paper shadow-retro-sm mb-4">
              <Mail className="h-6 w-6 text-floof-plum" />
            </div>
            <h2 className="font-display text-3xl sm:text-5xl text-floof-plum">
              {data?.settings?.newsletter_heading ||
                sections.newsletter?.heading ||
                "First in line for PRIMOVA Foods drops"}
            </h2>
            <p className="mx-auto mt-2 max-w-xl text-sm sm:text-base font-semibold text-floof-brown/85">
              {data?.settings?.newsletter_subheading ||
                sections.newsletter?.subheading ||
                "Get notified when final pricing goes live, seasonal editions return, and new flavours launch."}
            </p>

            <form
              onSubmit={handleNewsletter}
              className="mx-auto mt-6 flex max-w-lg flex-col gap-3 sm:flex-row"
            >
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Enter your email address"
                className="flex-1 rounded-full border-2 border-floof-brown bg-floof-paper px-5 py-3.5 text-sm font-semibold text-floof-brown placeholder:text-floof-brown/50 focus:outline-none focus:ring-2 focus:ring-floof-plum shadow-retro-sm"
              />
              <button
                type="submit"
                disabled={subscribing}
                className="floof-btn-primary px-7 py-3.5 text-xs shrink-0"
              >
                {subscribing ? "Saving..." : "Join The Pantry List"}
              </button>
            </form>
          </div>
        </section>
      )}
    </div>
  );
}
