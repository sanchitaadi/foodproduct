"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2, FileText } from "lucide-react";
import { floofApi } from "@/lib/api";
import { normalizePageSections } from "@/lib/contentNormalizer";
import { RichTextWithBold } from "./FloofBadges";
import type { ContentPage } from "@/types/floof";

export function PolicyDraftView({ slug }: { slug: string }) {
  const [page, setPage] = useState<ContentPage | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    floofApi
      .page(slug)
      .then((res) => {
        setPage(res.page);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <div className="h-64 animate-pulse rounded-4xl border-2 border-floof-brown/20 bg-floof-paper" />
      </div>
    );
  }

  const isDraft = !page || page.status === "draft";
  const sections = normalizePageSections(page?.sections);

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 space-y-6">
      <div className="rounded-4xl border-3 border-floof-brown bg-floof-paper p-6 sm:p-9 shadow-retro">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-floof-brown bg-floof-cream px-3 py-1 font-mono text-[11px] font-black uppercase text-floof-plum">
            <FileText className="h-3.5 w-3.5" /> M/s Primova Foods Legal &amp; Policy CMS
          </span>

          {isDraft ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-floof-red bg-floof-yellow px-3.5 py-1 font-mono text-xs font-black uppercase text-floof-brown">
              <AlertTriangle className="h-3.5 w-3.5 text-floof-red" />
              Draft Template — Pending Client Approval
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-700 bg-emerald-100 px-3.5 py-1 font-mono text-xs font-bold text-emerald-900">
              <CheckCircle2 className="h-3.5 w-3.5" /> Client Approved Policy
            </span>
          )}
        </div>

        <h1 className="font-display text-3xl sm:text-5xl text-floof-plum">
          {page?.title || "Policy Template"}
        </h1>
        {page?.subtitle && (
          <p className="mt-2 text-sm sm:text-base font-semibold text-floof-brown/85">
            {page.subtitle}
          </p>
        )}

        {isDraft && (
          <div className="mt-5 rounded-2xl border-2 border-floof-brown bg-floof-yellow/40 p-4 text-xs sm:text-sm font-semibold text-floof-brown">
            {page?.clientApprovalNote ||
              "Final legal policy wording has not yet been supplied by M/s Primova Foods. This editable CMS draft template can be completed and published in the Admin Panel."}
          </div>
        )}
      </div>

      <div className="space-y-4">
        {sections.map((sec, idx) => (
          <section
            key={sec.id || idx}
            className="rounded-3xl border-2 border-floof-brown bg-floof-paper p-6 shadow-retro-sm space-y-2"
          >
            <h2 className="font-display text-2xl text-floof-plum">{sec.heading}</h2>
            <p className="text-sm sm:text-base leading-relaxed text-floof-brown/90">
              <RichTextWithBold text={sec.body} />
            </p>
          </section>
        ))}
      </div>

      <div className="rounded-2xl border-2 border-floof-brown bg-floof-ivory p-5 flex flex-wrap items-center justify-between gap-4">
        <p className="text-xs font-bold text-floof-brown">
          Need assistance right away? Contact Customer Care or Grievance Officer Priyanshi Garg.
        </p>
        <Link href="/contact" className="floof-btn-secondary py-2 px-4 text-xs">
          Contact Us
        </Link>
      </div>
    </div>
  );
}
