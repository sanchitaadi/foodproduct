"use client";

import React, { useState } from "react";
import { resolveAssetUrl } from "@/lib/api";

interface CategoryPalette {
  bg: string;
  accent: string;
  trim: string;
  shape: "pouch" | "shaker" | "mug" | "milkshake" | "mocktail" | "jar";
}

function getCategoryStyle(categorySlug: string, productSlug: string): CategoryPalette {
  if (productSlug.includes("shaker")) {
    return { bg: "#F4B9B1", accent: "#E94B35", trim: "#4E1234", shape: "shaker" };
  }
  if (productSlug.includes("mug")) {
    return { bg: "#D6B4DF", accent: "#4E1234", trim: "#F8C324", shape: "mug" };
  }
  switch (categorySlug) {
    case "pancakes-bakes":
    case "pancakes-and-bakes":
      return { bg: "#FFE1B6", accent: "#F28C28", trim: "#4E1234", shape: "pouch" };
    case "milkshake-mixes":
      return { bg: "#F9D6DC", accent: "#E94B35", trim: "#4E1234", shape: "milkshake" };
    case "mocktail-mixes":
      return { bg: "#CDE9DD", accent: "#3155A6", trim: "#4E1234", shape: "mocktail" };
    case "snack-seasonings":
      return { bg: "#FCE2AE", accent: "#E94B35", trim: "#38241E", shape: "jar" };
    default:
      return { bg: "#FFF1D2", accent: "#F28C28", trim: "#4E1234", shape: "pouch" };
  }
}

export function FloofPackArtwork({
  name,
  plainName,
  categorySlug,
  productSlug,
  packSizeLabel,
  seasonalBadge,
  className = "",
}: {
  name: string;
  plainName: string;
  categorySlug: string;
  productSlug: string;
  packSizeLabel?: string | null;
  seasonalBadge?: string | null;
  className?: string;
}) {
  const palette = getCategoryStyle(categorySlug, productSlug);

  return (
    <div
      className={`relative flex h-full w-full flex-col items-center justify-between overflow-hidden p-4 select-none bg-halftone-cream ${className}`}
      style={{ backgroundColor: palette.bg }}
    >
      {/* Top label strip */}
      <div className="flex w-full items-center justify-between gap-2 z-10">
        <span className="rounded-full border border-floof-brown bg-floof-cream px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-floof-brown">
          FLOOF™
        </span>
        {seasonalBadge ? (
          <span className="rounded-full border border-floof-brown bg-floof-yellow px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase text-floof-brown">
            {seasonalBadge}
          </span>
        ) : (
          <span className="rounded-full border border-floof-brown/40 bg-white/80 px-2 py-0.5 font-mono text-[9px] font-bold uppercase text-floof-brown/80">
            Pack Visual
          </span>
        )}
      </div>

      {/* Retro Packaging Silhouette */}
      <div className="relative my-2 flex flex-1 w-full items-center justify-center">
        <div
          className="relative flex w-40 max-w-[78%] flex-col items-center justify-center rounded-[28px] border-2 border-floof-brown bg-floof-cream px-3 py-4 text-center shadow-retro-sm"
        >
          <div
            className="mb-2 h-2 w-16 rounded-full border border-floof-brown"
            style={{ backgroundColor: palette.accent }}
          />
          <span
            className="font-display text-xl leading-tight tracking-tight"
            style={{ color: palette.trim }}
          >
            {name}
          </span>
          <span className="mt-1 font-sans text-[11px] font-bold leading-snug text-floof-brown/80">
            {plainName}
          </span>
          {packSizeLabel && (
            <span className="mt-2.5 inline-block rounded-lg border border-floof-brown/40 bg-floof-ivory px-2 py-0.5 font-mono text-[9px] font-bold text-floof-brown">
              {packSizeLabel}
            </span>
          )}
        </div>
      </div>

      {/* Bottom notice */}
      <div className="w-full text-center z-10">
        <span className="inline-block rounded-full border border-floof-brown/30 bg-white/85 px-2.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-floof-brown/75">
          Packaging Photo Pending
        </span>
      </div>
    </div>
  );
}

export function FloofProductVisual({
  src,
  alt,
  name,
  plainName,
  categorySlug,
  productSlug,
  packSizeLabel,
  seasonalBadge,
  className = "",
  imgClassName = "h-full w-full object-contain p-3 transition-transform duration-500 group-hover:scale-105",
}: {
  src?: string | null;
  alt: string;
  name: string;
  plainName: string;
  categorySlug: string;
  productSlug: string;
  packSizeLabel?: string | null;
  seasonalBadge?: string | null;
  className?: string;
  imgClassName?: string;
}) {
  const [failed, setFailed] = useState(false);
  const resolved = resolveAssetUrl(src);

  if (!resolved || failed) {
    return (
      <FloofPackArtwork
        name={name}
        plainName={plainName}
        categorySlug={categorySlug}
        productSlug={productSlug}
        packSizeLabel={packSizeLabel}
        seasonalBadge={seasonalBadge}
        className={className}
      />
    );
  }

  return (
    <div
      className={`relative flex h-full w-full items-center justify-center overflow-hidden bg-floof-ivory bg-halftone-cream ${className}`}
    >
      <img
        src={resolved}
        alt={alt}
        loading="lazy"
        onError={() => setFailed(true)}
        className={imgClassName}
      />
    </div>
  );
}
