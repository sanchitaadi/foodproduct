"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Mail, MapPin, Phone, Sparkles } from "lucide-react";
import { floofApi } from "@/lib/api";
import { normalizePageSections } from "@/lib/contentNormalizer";
import { RichTextWithBold } from "@/components/floof/FloofBadges";
import type { ContentPage, SiteSettings } from "@/types/floof";

export default function AboutPage() {
  const [page, setPage] = useState<ContentPage | null>(null);
  const [settings, setSettings] = useState<SiteSettings>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    floofApi
      .page("about-us")
      .then((res) => {
        setPage(res.page);
        setSettings(res.settings);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 space-y-6">
        <div className="h-44 animate-pulse rounded-4xl bg-floof-paper border-2 border-floof-brown/20" />
        <div className="h-96 animate-pulse rounded-4xl bg-floof-paper border-2 border-floof-brown/20" />
      </div>
    );
  }

  const email =
    settings.footer_customer_care_email || settings.support_email || "primovafoods@gmail.com";
  const phone =
    settings.footer_customer_care_phone || settings.support_phone || "+91 70422 37770";
  const address =
    settings.footer_address || settings.registered_address || "7/15 Roop Nagar, Delhi 110007, India";
  const normalizedSections = normalizePageSections(page?.sections);

  return (
    <div className="flex flex-col">
      {/* Hero */}
      <section className="border-b-4 border-floof-brown bg-floof-plum py-12 text-floof-cream bg-halftone-plum sm:py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 space-y-4">
          <span className="inline-flex items-center gap-2 rounded-full border-2 border-floof-brown bg-floof-yellow px-4 py-1 font-mono text-xs font-black uppercase text-floof-brown shadow-retro-sm">
            <Sparkles className="h-3.5 w-3.5 text-floof-red" />
            Floof™ is a consumer brand of M/s Primova Foods
          </span>
          <h1 className="font-display text-4xl sm:text-6xl text-floof-cream">
            {page?.title || "About Primova Foods"}
          </h1>
          {page?.subtitle && (
            <p className="max-w-3xl text-base sm:text-lg font-medium text-floof-cream/90">
              {page.subtitle}
            </p>
          )}
        </div>
      </section>

      {/* Main Content Sections loaded from DB preserving exact wording & bold text */}
      <div className="mx-auto w-full max-w-5xl px-4 py-12 sm:px-6 space-y-8">
        {normalizedSections.length === 0 ? (
          <div className="rounded-3xl border-2 border-floof-brown bg-floof-paper p-8 text-center">
            <p className="font-display text-2xl text-floof-plum">Content loading...</p>
          </div>
        ) : (
          normalizedSections.map((sec, idx) => (
            <section
              key={sec.id || idx}
              className="rounded-4xl border-2 border-floof-brown bg-floof-paper p-6 sm:p-8 shadow-retro"
            >
              <h2 className="font-display text-2xl sm:text-3xl text-floof-plum mb-4">
                {sec.heading}
              </h2>

              {sec.body && (
                <div className="space-y-3 text-sm sm:text-base leading-relaxed text-floof-brown">
                  {sec.body.split("\n\n").map((paragraph, pIdx) => (
                    <p key={pIdx}>
                      <RichTextWithBold text={paragraph} />
                    </p>
                  ))}
                </div>
              )}

              {sec.bullets && sec.bullets.length > 0 && (
                <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {sec.bullets.map((b, bIdx) => (
                    <div
                      key={bIdx}
                      className="rounded-2xl border-2 border-floof-brown/40 bg-floof-ivory p-4"
                    >
                      <div className="flex items-center gap-2 font-display text-lg text-floof-plum">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-floof-red" />
                        <span>{b.title}</span>
                      </div>
                      <p className="mt-1.5 text-sm leading-relaxed text-floof-brown/90">
                        <RichTextWithBold text={b.text} />
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          ))
        )}

        {/* Quick Contact Card & CTA */}
        <section className="rounded-4xl border-3 border-floof-brown bg-floof-yellow/55 p-6 sm:p-8 shadow-retro">
          <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
            <div className="space-y-2">
              <h2 className="font-display text-3xl text-floof-plum">Get in touch with us</h2>
              <p className="text-sm font-semibold text-floof-brown/90 flex flex-wrap items-center gap-3">
                <a
                  href={`mailto:${email}`}
                  className="inline-flex items-center gap-1.5 underline font-bold text-floof-plum"
                >
                  <Mail className="h-4 w-4" />
                  {email}
                </a>
                <span>•</span>
                <a
                  href={`tel:${phone.replace(/\s+/g, "")}`}
                  className="inline-flex items-center gap-1.5 underline font-bold text-floof-plum"
                >
                  <Phone className="h-4 w-4" />
                  {phone}
                </a>
              </p>
              <p className="inline-flex items-center gap-1.5 text-xs font-bold text-floof-brown/80">
                <MapPin className="h-4 w-4 text-floof-red" />
                M/s Primova Foods, {address}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/contact" className="floof-btn-primary text-xs">
                Send an Enquiry <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/shop" className="floof-btn-secondary text-xs">
                Shop Floof™
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
