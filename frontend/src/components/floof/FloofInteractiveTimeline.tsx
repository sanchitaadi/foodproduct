"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Sparkles } from "lucide-react";
import { resolveAssetUrl } from "@/lib/api";
import { ScrollReveal } from "@/components/animation/ScrollReveal";
import { MagneticButton } from "@/components/animation/MagneticButton";
import type { HomepageSectionConfig, TimelineStage } from "@/types/floof";

const DEFAULT_STAGES: TimelineStage[] = [
  {
    id: "act-01",
    stepNumber: "ACT 01",
    label: "THE SPARK • NEW DELHI",
    title: "BUILT AROUND FLAVOUR FIRST",
    subtitle: "M/s PRIMOVA Foods Origin",
    description:
      "PRIMOVA Foods started with a simple observation: India had plenty of ready mixes and seasonings, but very few tasted the way young India actually wanted. Every PRIMOVA Foods recipe is egg-free and 100% vegetarian.",
    imageUrl: "/images/floof/lifestyle/vanilla-cloud-pancake-delight-10.png",
    highlights: ["100% Vegetarian", "Made in New Delhi"],
  },
  {
    id: "act-02",
    stepNumber: "ACT 02",
    label: "ADD MILK. SHAKE. POUR.",
    title: "THE ZERO-BOWL PANCAKE RITUAL",
    subtitle: "Pancakes & Mug Cake",
    description:
      "Our pancake mixes are made to be cooked with milk for a richer café finish. Pour into the reusable PRIMOVA Foods shaker, add milk, shake until smooth, and pour straight onto a warm pan.",
    imageUrl: "/images/floof/pancakes-bakes/floof-choconana-pancake-mix-pouch-20.png",
    highlights: ["No Mixing Bowl", "Egg-Free Recipes"],
  },
  {
    id: "act-03",
    stepNumber: "ACT 03",
    label: "CHILLED SHAKES & PARTY MOCKTAILS",
    title: "CAFÉ SHAKES & ONE-SACHET MOCKTAILS",
    subtitle: "8 Milkshakes + 8 Mocktails",
    description:
      "Stir rich 150 g milkshake mixes into chilled milk—or dissolve single-serve mocktail sachets in chilled water or soda for mojitos, lychee rose, shikanji, jaljeera and aam panna.",
    imageUrl: "/images/floof/brand-campaigns/floof-mocktail-mix-collection.png",
    highlights: ["150 g Shake Pouches", "Zero-Proof & Mixers"],
  },
  {
    id: "act-04",
    stepNumber: "ACT 04",
    label: "SHAKE IT ON. LEVEL IT UP.",
    title: "SNACK SEASONINGS FOR REAL KITCHENS",
    subtitle: "Sprinkle-Top Seasonings",
    description:
      "Sprinkle bold desi masala, smoky peri peri, or nacho cheese over fries, popcorn, momos, pakodas, roasted nuts and slices right at home.",
    imageUrl: "/images/floof/lifestyle/floof-chatpata-masala-snack-magic-3.png",
    highlights: ["Sprinkle Over Hot Snacks", "Pan-India Delivery"],
  },
];

export function FloofInteractiveTimeline({ section }: { section?: HomepageSectionConfig }) {
  const shouldReduceMotion = useReducedMotion();
  const stages: TimelineStage[] =
    Array.isArray(section?.config) && section.config.length > 0
      ? (section.config as TimelineStage[])
      : DEFAULT_STAGES;

  const [activeIndex, setActiveIndex] = useState(0);
  const current = stages[activeIndex] ?? stages[0];

  return (
    <section
      id="story-timeline"
      className="relative overflow-hidden border-y-4 border-floof-brown bg-floof-yellow bg-halftone-cream py-14 sm:py-16 text-floof-brown"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-8 relative z-10">
        {/* Heading */}
        <ScrollReveal>
          <div className="text-center space-y-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-floof-brown bg-floof-plum px-4 py-1 font-mono text-xs font-black uppercase tracking-widest text-floof-cream shadow-retro-sm">
              <Sparkles className="h-3.5 w-3.5 text-floof-yellow" />
              {section?.subheading || "FOUR ACTS OF PRIMOVA FOODS CRAFT"}
            </span>
            <h2 className="font-display text-4xl sm:text-5xl text-floof-plum">
              {section?.heading || "HOW WE MAKE IT FUN"}
            </h2>
            {section?.bodyText && (
              <p className="mx-auto max-w-2xl text-sm sm:text-base font-bold text-floof-brown/85">
                {section.bodyText}
              </p>
            )}
          </div>
        </ScrollReveal>

        {/* Clickable Interactive Stage Pills with Spring Sliding Highlight */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
          {stages.map((st, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={st.id || idx}
                type="button"
                onClick={() => setActiveIndex(idx)}
                className={`relative rounded-full border-2 border-floof-brown px-4 sm:px-5 py-2 font-mono text-xs font-black uppercase tracking-wider transition-transform ${
                  active
                    ? "text-floof-cream shadow-retro -translate-y-0.5"
                    : "bg-floof-paper text-floof-brown shadow-retro-sm hover:bg-floof-cream hover:-translate-y-0.5"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId={shouldReduceMotion ? undefined : "timelineActivePill"}
                    transition={{ type: "spring", stiffness: 360, damping: 28 }}
                    className="absolute inset-0 rounded-full bg-floof-red -z-0"
                  />
                )}
                <span className="relative z-10">
                  {st.stepNumber}: {st.subtitle || st.label}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Stage Split Cinema Card */}
        <AnimatePresence mode="wait">
          <motion.div
            key={current.id || activeIndex}
            initial={shouldReduceMotion ? false : { opacity: 0, y: 18, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={shouldReduceMotion ? undefined : { opacity: 0, y: -14, scale: 0.985 }}
            transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
            className="grid grid-cols-1 items-center gap-6 rounded-4xl border-4 border-floof-brown bg-floof-paper p-5 sm:p-8 shadow-retro-lg lg:grid-cols-12"
          >
            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.36, delay: 0.04 }}
              className="lg:col-span-6 space-y-4"
            >
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg border-2 border-floof-brown bg-floof-yellow px-3 py-1 font-mono text-xs font-black shadow-retro-sm">
                  {current.stepNumber}
                </span>
                <span className="font-mono text-xs font-black uppercase tracking-wider text-floof-red">
                  {current.label}
                </span>
              </div>

              <h3 className="font-display text-3xl sm:text-4xl text-floof-plum leading-tight">
                {current.title}
              </h3>

              <p className="text-sm sm:text-base font-medium leading-relaxed text-floof-brown/90">
                {current.description}
              </p>

              {current.highlights && current.highlights.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {current.highlights.map((h, hIdx) => (
                    <motion.span
                      key={hIdx}
                      initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ duration: 0.25, delay: 0.08 + hIdx * 0.05 }}
                      className={`rounded-full border-2 border-floof-brown px-3.5 py-1 font-mono text-[11px] font-black uppercase ${
                        hIdx % 2 === 0
                          ? "bg-floof-brown text-floof-yellow"
                          : "bg-floof-red text-floof-cream"
                      }`}
                    >
                      ★ {h}
                    </motion.span>
                  ))}
                </div>
              )}

              <div className="pt-2">
                <MagneticButton strength={0.18}>
                  <Link
                    href={section?.ctaLink || "/about"}
                    className="floof-btn-primary py-2.5 px-5 text-xs"
                  >
                    {section?.ctaLabel || "Read Full Story"} <ArrowRight className="h-4 w-4" />
                  </Link>
                </MagneticButton>
              </div>
            </motion.div>

            <motion.div
              initial={shouldReduceMotion ? false : { opacity: 0, scale: 0.93, rotate: 1.5 }}
              animate={{ opacity: 1, scale: 1, rotate: 0 }}
              transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 relative"
            >
              <div className="group relative aspect-[4/3] overflow-hidden rounded-3xl border-4 border-floof-brown bg-floof-cream p-2 shadow-retro">
                <img
                  src={resolveAssetUrl(
                    current.imageUrl || "/images/floof/lifestyle/vanilla-cloud-pancake-delight-10.png"
                  )}
                  alt={current.title}
                  className="h-full w-full rounded-2xl object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <span className="pointer-events-none absolute bottom-4 right-4 rounded-full border-2 border-floof-brown bg-floof-yellow/95 px-3 py-1 font-mono text-[10px] font-black uppercase text-floof-brown shadow-retro-sm">
                  {current.stepNumber} / 0{stages.length}
                </span>
              </div>
            </motion.div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}
