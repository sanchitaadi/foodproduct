"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, MessageSquareQuote, Star } from "lucide-react";
import { formatIndianDate } from "@/lib/formatters";
import type { HomepageSectionConfig, ProductReview } from "@/types/floof";

export function FloofReviewsSection({
  reviews,
  section,
}: {
  reviews: ProductReview[];
  section?: HomepageSectionConfig;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);

  const scroll = (dir: number) => {
    if (!scrollerRef.current) return;
    scrollerRef.current.scrollBy({ left: dir * 340, behavior: "smooth" });
  };

  return (
    <section id="reviews" className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 space-y-7">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-floof-brown bg-floof-mint px-3.5 py-1 font-mono text-[11px] font-black uppercase tracking-widest text-floof-brown shadow-retro-sm">
            <MessageSquareQuote className="h-3.5 w-3.5" />
            {section?.subheading || "VERIFIED CUSTOMER REVIEWS"}
          </span>
          <h2 className="font-display text-3xl sm:text-5xl text-floof-plum">
            {section?.heading || "PATRON WORD ON THE PANTRY"}
          </h2>
        </div>

        {reviews.length > 1 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => scroll(-1)}
              aria-label="Previous review"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border-2 border-floof-brown bg-floof-paper shadow-retro-sm hover:bg-floof-yellow"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => scroll(1)}
              aria-label="Next review"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border-2 border-floof-brown bg-floof-paper shadow-retro-sm hover:bg-floof-yellow"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        )}
      </div>

      {reviews.length === 0 ? (
        <div className="rounded-3xl border-2 border-floof-brown bg-floof-paper p-6 sm:p-8 shadow-retro-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="font-display text-xl text-floof-plum">
              Zero fabricated reviews — ever.
            </p>
            <p className="text-sm font-medium text-floof-brown/85 max-w-2xl">
              {section?.bodyText ||
                "Freshly launched from our New Delhi kitchen. Real admin-moderated reviews appear automatically here once patrons rate their Primova Foods orders."}
            </p>
          </div>
          <Link href="/shop" className="floof-btn-secondary py-2.5 px-5 text-xs shrink-0">
            Explore Products →
          </Link>
        </div>
      ) : (
        <div
          ref={scrollerRef}
          className="flex gap-5 overflow-x-auto pb-3 snap-x snap-mandatory touch-pan-x"
        >
          {reviews.map((rev) => (
            <article
              key={rev.id}
              className="w-[82vw] sm:w-88 shrink-0 snap-start rounded-3xl border-2 border-floof-brown bg-floof-paper p-5 shadow-retro flex flex-col justify-between gap-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-0.5 text-floof-orange">
                    {Array.from({ length: rev.rating }).map((_, idx) => (
                      <Star key={idx} className="h-4 w-4 fill-current" />
                    ))}
                  </div>
                  {(rev.is_verified_buyer || rev.verified_purchase) ? (
                    <span className="rounded-full border border-emerald-700 bg-emerald-100 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-900">
                      Verified Buyer
                    </span>
                  ) : null}
                </div>
                {rev.title && (
                  <h3 className="font-display text-lg text-floof-plum leading-snug">{rev.title}</h3>
                )}
                <p className="text-sm font-medium leading-relaxed text-floof-brown/90">
                  &ldquo;{rev.comment}&rdquo;
                </p>
              </div>

              <div className="border-t border-dashed border-floof-brown/25 pt-3 text-xs flex items-center justify-between gap-2">
                <div>
                  <p className="font-extrabold text-floof-plum">{rev.author_name}</p>
                  <p className="font-mono text-[10px] text-floof-brown/65">
                    {rev.author_city ? `${rev.author_city} • ` : ""}
                    {formatIndianDate(rev.created_at)}
                  </p>
                </div>
                {rev.product_slug && (
                  <Link
                    href={`/product/${rev.product_slug}`}
                    className="font-mono text-[10px] font-black uppercase text-floof-blue hover:underline"
                  >
                    {rev.product_name}
                  </Link>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
