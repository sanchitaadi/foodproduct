"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Check, Flame, Sparkles, Star } from "lucide-react";
import { FloofLogo } from "./FloofLogo";
import { VegSymbol } from "./FloofBadges";
import { useStorefrontData } from "@/hooks/useStorefrontData";
import { resolveAssetUrl } from "@/lib/api";

const ROTATING_LINES = [
  "ADD MILK. SHAKE. POUR. FLIP.",
  "BLENDING CAFÉ-STYLE MILKSHAKE MIXES...",
  "POURING ZERO-PROOF PARTY MOCKTAILS...",
  "TOSSING SNACKS IN BOLD SEASONINGS...",
];

const PANTRY_CHECKLIST = [
  { code: "01", label: "Pancakes", threshold: 10, bg: "#D6B4DF" },
  { code: "02", label: "Shakes", threshold: 35, bg: "#F4B9B1" },
  { code: "03", label: "Mocktails", threshold: 62, bg: "#8ED1B2" },
  { code: "04", label: "Seasonings", threshold: 86, bg: "#F28C28" },
];

const FLOATING_PACKS = [
  {
    src: "/images/floof/pancakes-bakes/vanilla-cloud-pancake-mix-pouch-5.png",
    tag: "PANCAKE MIX",
    bg: "#D6B4DF",
    pos: "hidden md:flex top-16 left-5 lg:left-10 -rotate-6",
    delay: 0.05,
  },
  {
    src: "/images/floof/pancakes-bakes/floof-choconana-pancake-mix-pouch-20.png",
    tag: "CHOCONANA",
    bg: "#F4B9B1",
    pos: "hidden md:flex top-16 right-5 lg:right-10 rotate-6",
    delay: 0.12,
  },
  {
    src: "/images/floof/mocktail-mixes/floof-mint-mojito-mocktail-display.png",
    tag: "MOCKTAILS",
    bg: "#8ED1B2",
    pos: "hidden md:flex bottom-20 left-6 lg:left-14 rotate-3",
    delay: 0.18,
  },
  {
    src: "/images/floof/snack-seasonings/floof-peri-peri-seasoning-bottle-2.png",
    tag: "SEASONINGS",
    bg: "#F28C28",
    pos: "hidden md:flex bottom-20 right-6 lg:right-14 -rotate-6",
    delay: 0.24,
  },
];

const LOADER_MARQUEE = [
  "★ FLOOF™ BY M/S PRIMOVA FOODS",
  "BIG FLAVOUR. ZERO FUSS.",
  "100% VEGETARIAN & EGG-FREE",
  "PANCAKES & BAKES",
  "MILKSHAKE MIXES",
  "MOCKTAIL MIXES",
  "SNACK SEASONINGS",
];

const DURATION_MS = 2000;

export function FloofPreloader() {
  const { data } = useStorefrontData();
  const shouldReduceMotion = useReducedMotion();
  const [visible, setVisible] = useState(true);
  const [progress, setProgress] = useState(0);
  const [lineIdx, setLineIdx] = useState(0);
  const completedRef = useRef(false);

  const settings = data?.settings;
  const enabledInCms = settings?.preloader_enabled !== "0";
  const tagline = settings?.preloader_tagline || "BIG FLAVOUR. ZERO FUSS.";
  const customLogoUrl = settings?.brand_logo_url ? resolveAssetUrl(settings.brand_logo_url) : "";

  const dismiss = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    setProgress(100);
    setVisible(false);
  }, []);

  useEffect(() => {
    if (shouldReduceMotion || !enabledInCms) {
      setVisible(false);
      return;
    }

    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      if (completedRef.current) return;
      const elapsed = now - startTime;
      const raw = Math.min(1, elapsed / DURATION_MS);
      // Ease-out cubic for satisfying retro dial ramp-up
      const eased = 1 - Math.pow(1 - raw, 2.4);
      const nextPct = Math.min(100, Math.round(eased * 100));
      setProgress(nextPct);

      if (raw < 1) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    const textTimer = window.setInterval(() => {
      setLineIdx((i) => (i + 1) % ROTATING_LINES.length);
    }, 480);

    const exitTimer = window.setTimeout(() => {
      dismiss();
    }, DURATION_MS + 180);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") dismiss();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearInterval(textTimer);
      window.clearTimeout(exitTimer);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [shouldReduceMotion, enabledInCms, dismiss]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label="Floof brand intro loader"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, y: "-6%" }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-[100] flex flex-col justify-between bg-floof-yellow bg-halftone-cream text-floof-brown select-none overflow-hidden"
        >
          {/* Rotating Retro Diner Sunburst Rays Backdrop */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center overflow-hidden opacity-30">
            <div
              className="h-[150vmax] w-[150vmax] floof-spin-slow"
              style={{
                background:
                  "repeating-conic-gradient(from 0deg, rgba(255, 241, 210, 0.65) 0deg 10deg, transparent 10deg 22deg)",
              }}
            />
          </div>

          {/* Top Candy-Stripe + Diner Checker Frame */}
          <div className="relative z-10 shrink-0">
            <div className="p-2.5 sm:p-4">
              <div className="h-3.5 w-full rounded-full border-2 border-floof-brown bg-floof-candy-stripe shadow-retro-sm" />
            </div>
            <div className="h-2.5 w-full bg-floof-diner-checker border-y-2 border-floof-brown" />
          </div>

          {/* Floating Spinning Vegetarian Kitchen Stamp (Desktop Left Mid) */}
          <motion.div
            initial={{ scale: 0.7, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.4, delay: 0.15 }}
            className="hidden xl:flex fixed left-14 top-1/2 -translate-y-1/2 z-10 flex-col items-center pointer-events-none"
          >
            <div className="relative flex h-28 w-28 items-center justify-center rounded-full border-[3px] border-floof-brown bg-floof-paper shadow-retro">
              <svg
                viewBox="0 0 120 120"
                className="h-full w-full floof-spin-slow p-1"
                aria-hidden="true"
              >
                <defs>
                  <path
                    id="floofLoaderSeal"
                    d="M 60, 60 m -44, 0 a 44,44 0 1,1 88,0 a 44,44 0 1,1 -88,0"
                  />
                </defs>
                <text
                  fill="#4E1234"
                  fontSize="9.5"
                  fontWeight="900"
                  letterSpacing="2.1"
                  fontFamily="'Space Mono', monospace"
                >
                  <textPath href="#floofLoaderSeal">
                    100% EGG-FREE • VEG PANTRY •
                  </textPath>
                </text>
              </svg>
              <div className="absolute flex h-11 w-11 items-center justify-center rounded-full border-2 border-floof-brown bg-floof-cream">
                <VegSymbol />
              </div>
            </div>
          </motion.div>

          {/* Floating Vintage Batch Stamp (Desktop Right Mid) */}
          <motion.div
            initial={{ scale: 0.7, opacity: 0, rotate: 8 }}
            animate={{ scale: 1, opacity: 1, rotate: 5 }}
            transition={{ duration: 0.4, delay: 0.2 }}
            className="hidden xl:flex fixed right-12 top-1/2 -translate-y-1/2 z-10 flex-col items-center pointer-events-none"
          >
            <div className="rounded-2xl border-[3px] border-floof-brown bg-floof-plum px-4 py-3 text-center text-floof-cream shadow-retro">
              <div className="flex items-center justify-center gap-1 font-mono text-[10px] font-black uppercase tracking-widest text-floof-yellow">
                <Flame className="h-3.5 w-3.5" />
                <span>28 CREATIONS</span>
              </div>
              <p className="mt-1 font-display text-lg leading-none">DELHI CRAFTED</p>
              <p className="mt-1 font-mono text-[9px] uppercase tracking-widest text-floof-pink">
                PAN-INDIA DISPATCH
              </p>
            </div>
          </motion.div>

          {/* Floating Corner Product Polaroids (Tablet & Desktop) */}
          {FLOATING_PACKS.map((pack, i) => (
            <motion.div
              key={pack.tag}
              initial={{ opacity: 0, scale: 0.75, y: 18 }}
              animate={{
                opacity: 1,
                scale: 1,
                y: [0, i % 2 === 0 ? -7 : 7, 0],
              }}
              transition={{
                opacity: { duration: 0.35, delay: pack.delay },
                scale: { duration: 0.35, delay: pack.delay },
                y: { repeat: Infinity, duration: 2.6 + i * 0.25, ease: "easeInOut" },
              }}
              className={`${pack.pos} fixed z-10 flex-col items-center rounded-2xl border-[3px] border-floof-brown bg-floof-paper p-2 shadow-retro pointer-events-none`}
            >
              <div className="h-20 w-20 lg:h-24 lg:w-24 overflow-hidden rounded-xl border-2 border-floof-brown/20 bg-floof-ivory">
                <img
                  src={resolveAssetUrl(pack.src)}
                  alt={pack.tag}
                  className="h-full w-full object-cover"
                />
              </div>
              <span
                className="mt-1.5 rounded-full border border-floof-brown px-2 py-0.5 font-mono text-[9px] font-black uppercase tracking-wider text-floof-brown"
                style={{ backgroundColor: pack.bg }}
              >
                {pack.tag}
              </span>
            </motion.div>
          ))}

          {/* Center Poster Lockup */}
          <div className="relative z-20 mx-auto flex w-full max-w-xl flex-1 items-center justify-center px-4 py-3">
            <motion.div
              initial={{ scale: 0.9, y: 14, rotate: -1.5 }}
              animate={{ scale: 1, y: 0, rotate: 0 }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              className="w-full rounded-[2rem] border-4 border-floof-brown bg-floof-cream p-5 sm:p-7 shadow-retro-lg text-center"
            >
              {/* Top Batch Pill Row */}
              <div className="flex flex-wrap items-center justify-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-floof-brown bg-floof-plum px-3.5 py-1 font-mono text-[10px] sm:text-[11px] font-black uppercase tracking-widest text-floof-yellow shadow-retro-sm">
                  <Star className="h-3 w-3 fill-current" />
                  M/S PRIMOVA FOODS
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-floof-brown bg-floof-mint px-3 py-1 font-mono text-[10px] font-black uppercase tracking-widest text-floof-brown shadow-retro-sm">
                  <span className="h-2 w-2 rounded-full bg-floof-red animate-ping" />
                  OPENING KITCHEN
                </span>
              </div>

              {/* Animated FLOOF™ Emblem Box */}
              <div className="relative mt-4 inline-flex flex-col items-center">
                <motion.div
                  animate={{ y: [0, -4, 0] }}
                  transition={{ repeat: Infinity, duration: 2.2, ease: "easeInOut" }}
                  className="relative rounded-3xl border-[3px] border-floof-brown bg-floof-paper px-7 py-3.5 shadow-retro"
                >
                  {customLogoUrl ? (
                    <img
                      src={customLogoUrl}
                      alt="FLOOF™ by Primova Foods"
                      className="h-14 sm:h-16 w-auto object-contain"
                    />
                  ) : (
                    <FloofLogo variant="plum" size="lg" />
                  )}

                  <span className="absolute -right-4 -top-3 rotate-12 rounded-full border-2 border-floof-brown bg-floof-red px-2.5 py-0.5 font-mono text-[10px] font-black uppercase text-floof-cream shadow-retro-sm">
                    100% VEG
                  </span>
                </motion.div>
              </div>

              {/* Tagline Pill */}
              <div className="mt-4 flex justify-center">
                <div className="inline-flex items-center gap-2 rounded-full border-2 border-floof-brown bg-white px-4 py-1 font-mono text-[11px] font-black uppercase tracking-widest shadow-retro-sm">
                  <Sparkles className="h-3.5 w-3.5 text-floof-red" />
                  <span>{tagline}</span>
                </div>
              </div>

              {/* Mobile Compact Showcase Strip */}
              <div className="mt-4 grid grid-cols-4 gap-2 md:hidden">
                {FLOATING_PACKS.map((pack) => (
                  <div
                    key={pack.tag}
                    className="rounded-xl border-2 border-floof-brown bg-floof-paper p-1 shadow-retro-sm"
                  >
                    <div className="aspect-square overflow-hidden rounded-lg bg-floof-ivory">
                      <img
                        src={resolveAssetUrl(pack.src)}
                        alt={pack.tag}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  </div>
                ))}
              </div>

              {/* 4-Stage Pantry Checklist Chips */}
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {PANTRY_CHECKLIST.map((stage) => {
                  const active = progress >= stage.threshold;
                  return (
                    <div
                      key={stage.code}
                      className={`flex items-center justify-center gap-1.5 rounded-xl border-2 border-floof-brown px-2.5 py-1.5 font-mono text-[10px] font-black uppercase tracking-wider transition-all duration-200 ${
                        active ? "shadow-retro-sm scale-[1.02]" : "bg-white/75 opacity-60"
                      }`}
                      style={active ? { backgroundColor: stage.bg } : undefined}
                    >
                      <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-floof-brown bg-floof-paper text-[9px]">
                        {active ? <Check className="h-2.5 w-2.5 text-floof-plum" /> : stage.code}
                      </span>
                      <span className="truncate">{stage.label}</span>
                    </div>
                  );
                })}
              </div>

              {/* Percentage + Candy Progress Bar */}
              <div className="mt-5 space-y-2">
                <div className="flex items-end justify-between px-1">
                  <span className="font-mono text-[10px] sm:text-xs font-black uppercase tracking-widest text-floof-brown/75">
                    PANTRY CALIBRATION
                  </span>
                  <span className="font-display text-3xl sm:text-4xl leading-none tabular-nums text-floof-plum">
                    {String(progress).padStart(2, "0")}%
                  </span>
                </div>

                <div className="relative h-6 w-full overflow-hidden rounded-full border-2 border-floof-brown bg-white p-0.5 shadow-retro-sm">
                  <div
                    className="relative h-full rounded-full bg-floof-candy-stripe transition-all duration-75 ease-out"
                    style={{ width: `${Math.max(4, progress)}%` }}
                  >
                    <span className="absolute right-1 top-1/2 -translate-y-1/2 h-3.5 w-3.5 rounded-full border-2 border-floof-brown bg-floof-cream" />
                  </div>
                </div>
              </div>

              {/* Rotating Flavour Line */}
              <div className="mt-3 h-5 flex items-center justify-center overflow-hidden">
                <AnimatePresence mode="wait">
                  <motion.p
                    key={lineIdx}
                    initial={{ y: 10, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: -10, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="font-mono text-[11px] font-black uppercase tracking-wider text-floof-plum"
                  >
                    {ROTATING_LINES[lineIdx]}
                  </motion.p>
                </AnimatePresence>
              </div>
            </motion.div>
          </div>

          {/* Bottom Infinite Diner Marquee + Non-Blocking Skip Button */}
          <div className="relative z-20 shrink-0 px-3 pb-3 sm:px-5 sm:pb-4 flex items-center gap-3">
            <div className="flex-1 overflow-hidden rounded-full border-2 border-floof-brown bg-floof-plum py-2 shadow-retro-sm">
              <div className="floof-ticker-track">
                {[0, 1].map((dup) => (
                  <div
                    key={dup}
                    aria-hidden={dup === 1}
                    className="flex shrink-0 items-center gap-6 px-4 text-floof-yellow font-mono text-[11px] font-black uppercase tracking-widest whitespace-nowrap"
                  >
                    {LOADER_MARQUEE.map((item, idx) => (
                      <span key={`${dup}-${idx}`} className="inline-flex items-center gap-2">
                        <span>{item}</span>
                        <span className="text-floof-pink">✦</span>
                      </span>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={dismiss}
              className="shrink-0 inline-flex items-center gap-1.5 rounded-full border-2 border-floof-brown bg-floof-paper px-4 py-2 font-mono text-xs font-black uppercase text-floof-brown shadow-retro-sm transition-transform hover:-translate-y-0.5 hover:bg-floof-red hover:text-floof-cream"
            >
              <span>Skip</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
