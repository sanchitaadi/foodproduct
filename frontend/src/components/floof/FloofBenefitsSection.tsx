"use client";

import React from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ScrollReveal } from "@/components/animation/ScrollReveal";
import type { BrandBenefitItem, HomepageSectionConfig } from "@/types/floof";

const DEFAULT_BENEFITS: BrandBenefitItem[] = [
  {
    number: "01",
    title: "FLAVOUR COMES FIRST",
    description:
      "Every product begins with one question: is this genuinely delicious? From real cocoa and banana powder to tangy chaat spice, nothing launches unless it tastes unforgettable.",
    accentColor: "#F8C324",
  },
  {
    number: "02",
    title: "ZERO BOWL PANCAKE FORMAT",
    description:
      "Pour into the reusable PRIMOVA Foods shaker, add cold milk, shake smooth, and pour straight onto the pan—almost zero dishes to wash.",
    accentColor: "#F4B9B1",
  },
  {
    number: "03",
    title: "100% VEGETARIAN & EGG-FREE",
    description:
      "Developed specifically for Indian home kitchens so families, kids, and vegetarians can enjoy every flavour confidently.",
    accentColor: "#8ED1B2",
  },
  {
    number: "04",
    title: "HONEST CLEAN-LABEL STANCE",
    description:
      "No invented nutritional claims or placeholder facts. Full mandatory printed-pack declarations are published strictly once verified.",
    accentColor: "#D6B4DF",
  },
];

export function FloofBenefitsSection({ section }: { section?: HomepageSectionConfig }) {
  const shouldReduceMotion = useReducedMotion();
  const items: BrandBenefitItem[] =
    Array.isArray(section?.config) && section.config.length > 0
      ? (section.config as BrandBenefitItem[])
      : DEFAULT_BENEFITS;

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6">
      <ScrollReveal>
        <div className="mb-9 text-center space-y-2">
          <span className="inline-block rounded-full border-2 border-floof-brown bg-floof-red px-4 py-1 font-mono text-[11px] font-black uppercase tracking-widest text-floof-cream shadow-retro-sm">
            {section?.subheading || "WHAT WE BELIEVE IN"}
          </span>
          <h2 className="font-display text-3xl sm:text-5xl text-floof-plum">
            {section?.heading || "WHY PRIMOVA FOODS HITS DIFFERENT"}
          </h2>
        </div>
      </ScrollReveal>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item, idx) => (
          <ScrollReveal key={item.number || idx} delay={idx * 0.07} direction={idx % 2 === 0 ? "up" : "zoom"}>
            <motion.div
              whileHover={
                shouldReduceMotion
                  ? undefined
                  : { y: -7, rotate: idx % 2 === 0 ? -1 : 1, transition: { type: "spring", stiffness: 320, damping: 18 } }
              }
              className="group h-full rounded-3xl border-[3px] border-floof-brown bg-floof-paper p-6 shadow-retro hover:shadow-retro-lg transition-shadow"
              style={idx === 1 ? { backgroundColor: "#FFF5D6" } : undefined}
            >
              <div
                className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl border-2 border-floof-brown font-mono text-base font-black text-floof-brown shadow-retro-sm transition-transform duration-300 group-hover:rotate-12 group-hover:scale-110"
                style={{ backgroundColor: item.accentColor || "#F8C324" }}
              >
                {item.number}
              </div>
              <h3 className="font-display text-xl text-floof-plum leading-snug">{item.title}</h3>
              <p className="mt-2.5 text-sm font-medium leading-relaxed text-floof-brown/85">
                {item.description}
              </p>
            </motion.div>
          </ScrollReveal>
        ))}
      </div>
    </section>
  );
}
