"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Camera, ChevronLeft, ChevronRight, Maximize2, X } from "lucide-react";
import { resolveAssetUrl } from "@/lib/api";
import type { GalleryItem, HomepageSectionConfig } from "@/types/floof";

export function FloofHorizontalGallery({
  gallery,
  section,
}: {
  gallery: GalleryItem[];
  section?: HomepageSectionConfig;
}) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxIdx(null);
      if (e.key === "ArrowRight") setLightboxIdx((i) => (i === null ? null : (i + 1) % gallery.length));
      if (e.key === "ArrowLeft")
        setLightboxIdx((i) => (i === null ? null : (i - 1 + gallery.length) % gallery.length));
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxIdx, gallery.length]);

  if (!gallery || gallery.length === 0) return null;

  const scrollBy = (dir: number) => {
    if (!scrollerRef.current) return;
    scrollerRef.current.scrollBy({ left: dir * 360, behavior: "smooth" });
  };

  const activeItem = lightboxIdx !== null ? gallery[lightboxIdx] : null;

  return (
    <section
      id="gallery"
      className="relative border-y-4 border-floof-brown bg-[#240919] text-floof-cream overflow-hidden"
    >
      {/* Top Cinema Film Sprockets */}
      <div aria-hidden="true" className="h-3.5 w-full bg-floof-film-perfs border-b border-floof-cream/15" />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-14 space-y-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-floof-brown bg-floof-yellow px-3.5 py-1 font-mono text-[11px] font-black uppercase tracking-widest text-floof-brown shadow-retro-sm">
              <Camera className="h-3.5 w-3.5 text-floof-red" />
              {section?.subheading || "FROM THE PRIMOVA FOODS KITCHEN"}
            </span>
            <h2 className="font-display text-3xl sm:text-5xl text-floof-yellow">
              {section?.heading || "PRODUCT & LIFESTYLE FILMSTRIP"}
            </h2>
            {section?.bodyText && (
              <p className="max-w-xl text-sm text-floof-cream/80 font-medium">
                {section.bodyText}
              </p>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden sm:inline rounded-full border border-floof-cream/30 px-3.5 py-1.5 font-mono text-[11px] font-bold uppercase text-floof-pink">
              Click any photo for Cinema Lightbox
            </span>
            <button
              type="button"
              onClick={() => scrollBy(-1)}
              aria-label="Scroll gallery left"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border-2 border-floof-brown bg-floof-cream text-floof-brown shadow-retro-sm hover:bg-floof-yellow"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => scrollBy(1)}
              aria-label="Scroll gallery right"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border-2 border-floof-brown bg-floof-cream text-floof-brown shadow-retro-sm hover:bg-floof-yellow"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Horizontal Touch-Friendly Swipe Feed */}
        <div
          ref={scrollerRef}
          className="flex gap-5 overflow-x-auto pb-4 snap-x snap-mandatory touch-pan-x scroll-smooth"
        >
          {gallery.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setLightboxIdx(idx)}
              className="group relative w-[76vw] sm:w-80 shrink-0 snap-start rounded-3xl border-4 border-white bg-white p-2.5 text-left text-floof-brown shadow-retro-lg transition-all duration-300 hover:-translate-y-2 hover:-rotate-1"
            >
              <div className="floof-sheen-target relative aspect-[4/3.6] overflow-hidden rounded-2xl bg-floof-cream border border-floof-brown/20">
                <img
                  src={resolveAssetUrl(item.image_url)}
                  alt={item.caption || item.title || "Primova Foods kitchen photography"}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-108"
                />
                <span className="absolute right-2.5 top-2.5 inline-flex h-8 w-8 items-center justify-center rounded-full border-2 border-floof-brown bg-floof-yellow/95 text-floof-brown opacity-0 transition-opacity group-hover:opacity-100">
                  <Maximize2 className="h-4 w-4" />
                </span>
                {item.category_tag && (
                  <span className="absolute left-2.5 bottom-2.5 rounded-full border border-floof-brown bg-floof-yellow px-2.5 py-0.5 font-mono text-[10px] font-black uppercase text-floof-brown">
                    {item.category_tag}
                  </span>
                )}
              </div>
              <div className="px-1.5 pt-2.5 pb-1">
                <p className="font-display text-base text-floof-plum truncate">
                  {item.title || "Primova Foods Moment"}
                </p>
                {item.caption && (
                  <p className="mt-0.5 text-xs font-semibold text-floof-brown/75 line-clamp-1">
                    {item.caption}
                  </p>
                )}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Animated Cinema Lightbox */}
      <AnimatePresence>
        {activeItem && (
          <motion.div
            role="dialog"
            aria-label="Image lightbox"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={(e) => {
              if (e.target === e.currentTarget) setLightboxIdx(null);
            }}
            className="fixed inset-0 z-[95] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
          >
            <motion.div
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              className="relative grid w-full max-w-4xl grid-cols-1 overflow-hidden rounded-4xl border-4 border-floof-yellow bg-floof-cream text-floof-brown shadow-2xl md:grid-cols-12"
            >
              <button
                type="button"
                onClick={() => setLightboxIdx(null)}
                aria-label="Close lightbox"
                className="absolute right-4 top-4 z-20 inline-flex h-10 w-10 items-center justify-center rounded-full border-2 border-floof-brown bg-floof-red text-floof-cream shadow-retro-sm hover:bg-floof-orange hover:text-floof-brown"
              >
                <X className="h-5 w-5" />
              </button>

              <div className="md:col-span-7 bg-floof-ivory flex items-center justify-center border-b-2 md:border-b-0 md:border-r-2 border-floof-brown max-h-[65vh] overflow-hidden">
                <AnimatePresence mode="wait">
                  <motion.img
                    key={activeItem.id}
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96 }}
                    transition={{ duration: 0.22 }}
                    src={resolveAssetUrl(activeItem.image_url)}
                    alt={activeItem.caption || activeItem.title || "Lightbox photo"}
                    className="max-h-[65vh] w-full object-contain p-3"
                  />
                </AnimatePresence>
              </div>

              <div className="md:col-span-5 flex flex-col justify-between p-6 space-y-4">
                <div className="space-y-3 pr-8">
                  {activeItem.category_tag && (
                    <span className="inline-block rounded-full border border-floof-brown bg-floof-yellow px-3 py-0.5 font-mono text-[10px] font-black uppercase">
                      {activeItem.category_tag}
                    </span>
                  )}
                  <h3 className="font-display text-2xl sm:text-3xl text-floof-plum">
                    {activeItem.title || "Primova Foods Gallery"}
                  </h3>
                  {activeItem.caption && (
                    <p className="text-sm font-medium leading-relaxed text-floof-brown/85">
                      {activeItem.caption}
                    </p>
                  )}
                  {activeItem.product_slug && (
                    <Link
                      href={`/product/${activeItem.product_slug}`}
                      onClick={() => setLightboxIdx(null)}
                      className="inline-block mt-2 floof-btn-primary py-2 px-5 text-xs"
                    >
                      View {activeItem.product_name || "Product"} →
                    </Link>
                  )}
                </div>

                <div className="flex items-center justify-between border-t border-floof-brown/20 pt-4 font-mono text-xs font-bold">
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIdx((i) => (i === null ? 0 : (i - 1 + gallery.length) % gallery.length))
                    }
                    className="rounded-xl border-2 border-floof-brown bg-white px-3.5 py-2 hover:bg-floof-yellow"
                  >
                    ← Prev
                  </button>
                  <span>
                    {(lightboxIdx ?? 0) + 1} / {gallery.length}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIdx((i) => (i === null ? 0 : (i + 1) % gallery.length))
                    }
                    className="rounded-xl border-2 border-floof-brown bg-white px-3.5 py-2 hover:bg-floof-yellow"
                  >
                    Next →
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Cinema Film Sprockets */}
      <div aria-hidden="true" className="h-3.5 w-full bg-floof-film-perfs border-t border-floof-cream/15" />
    </section>
  );
}
