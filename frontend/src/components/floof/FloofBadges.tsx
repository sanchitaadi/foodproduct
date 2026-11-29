"use client";

import React from "react";
import { renderBoldCopy } from "@/lib/formatters";
import type { ProductBadge } from "@/types/floof";

export function VegSymbol({ size = "sm", label }: { size?: "sm" | "md"; label?: boolean }) {
  const box = size === "md" ? "h-5 w-5" : "h-4 w-4";
  const dot = size === "md" ? "h-2.5 w-2.5" : "h-2 w-2";
  return (
    <span className="inline-flex items-center gap-1.5" title="Vegetarian Product">
      <span
        className={`inline-flex ${box} items-center justify-center border-2 border-emerald-700 bg-white`}
        aria-label="Vegetarian symbol"
      >
        <span className={`${dot} rounded-full bg-emerald-700`} />
      </span>
      {label && (
        <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-emerald-800">
          100% Vegetarian
        </span>
      )}
    </span>
  );
}

export function FloofBadgeList({
  badges,
  nameStatus,
  seasonalEdition,
  compact = false,
}: {
  badges: ProductBadge[];
  nameStatus?: "approved" | "proposed";
  seasonalEdition?: string | null;
  compact?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {badges.map((b) => {
        const isVeg = b.type === "dietary";
        const isSeasonal = b.type === "seasonal";
        return (
          <span
            key={`${b.type}-${b.label}`}
            className={`inline-flex items-center gap-1 rounded-full border border-floof-brown px-2.5 py-0.5 font-mono ${
              compact ? "text-[10px]" : "text-[11px]"
            } font-bold uppercase tracking-wide ${
              isVeg
                ? "bg-emerald-100 text-emerald-900"
                : isSeasonal
                  ? "bg-floof-yellow text-floof-brown"
                  : "bg-floof-pink/70 text-floof-plum"
            }`}
          >
            {b.label}
          </span>
        );
      })}
      {seasonalEdition &&
        !badges.some((b) => b.label.toLowerCase() === seasonalEdition.toLowerCase()) && (
          <span className="inline-flex items-center rounded-full border border-floof-brown bg-floof-yellow px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wide text-floof-brown">
            {seasonalEdition}
          </span>
        )}
      {nameStatus === "proposed" && (
        <span className="inline-flex items-center rounded-full border border-floof-red bg-floof-red/15 px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wide text-floof-red">
          Proposed Name — Draft
        </span>
      )}
    </div>
  );
}

export function RichTextWithBold({
  text,
  className = "",
}: {
  text: string;
  className?: string;
}) {
  const segments = renderBoldCopy(text);
  return (
    <span className={className}>
      {segments.map((seg, i) =>
        seg.bold ? (
          <strong key={i} className="font-extrabold text-floof-plum">
            {seg.value}
          </strong>
        ) : (
          <React.Fragment key={i}>{seg.value}</React.Fragment>
        )
      )}
    </span>
  );
}
