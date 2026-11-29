"use client";

import React, { useEffect, useState } from "react";
import { Check, MessageSquare, Star, X } from "lucide-react";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import { floofApi } from "@/lib/api";
import { formatIndianDate } from "@/lib/formatters";
import { useToast } from "@/hooks/useToast";
import type { ProductReview } from "@/types/floof";

export default function AdminReviewsPage() {
  const { token } = useAdminAuth();
  const { addToast } = useToast();
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    if (!token) return;
    floofApi
      .adminReviews(token)
      .then((res) => {
        setReviews(res.reviews);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const moderate = async (id: number, status: "approved" | "rejected") => {
    if (!token) return;
    try {
      await floofApi.adminUpdateReview(id, status, token);
      addToast(`Review ${status}`, undefined, "success");
      load();
    } catch (err) {
      addToast("Moderation failed", err instanceof Error ? err.message : "Error", "warning");
    }
  };

  if (loading) return <div className="py-10 font-mono text-sm">Loading review moderation queue...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-floof-plum">
          Customer Reviews Moderation ({reviews.length})
        </h1>
        <p className="text-xs font-semibold text-floof-brown/75">
          Only genuine customer-submitted reviews appear here. No fake reviews are seeded.
        </p>
      </div>

      {reviews.length === 0 ? (
        <div className="rounded-3xl border-2 border-floof-brown bg-white p-10 text-center text-sm text-floof-brown/75 space-y-2">
          <MessageSquare className="mx-auto h-10 w-10 text-floof-plum" />
          <p className="font-bold">No customer reviews submitted yet.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {reviews.map((r) => (
            <div
              key={r.id}
              className="rounded-2xl border-2 border-floof-brown bg-white p-4 shadow-retro-sm space-y-2 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-bold text-floof-plum">{r.author_name}</span> on{" "}
                  <strong>{r.product_name}</strong>
                  <div className="mt-0.5 flex items-center gap-0.5 text-floof-orange">
                    {Array.from({ length: r.rating }).map((_, idx) => (
                      <Star key={idx} className="h-3.5 w-3.5 fill-current" />
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] text-floof-brown/65">
                    {formatIndianDate(r.created_at)}
                  </span>
                  <span className="rounded-full bg-floof-ivory border px-2 py-0.5 font-mono text-[10px] font-bold uppercase">
                    {r.status}
                  </span>
                </div>
              </div>
              {r.title && <p className="font-bold">{r.title}</p>}
              <p className="text-sm text-floof-brown">{r.comment}</p>
              <div className="flex gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => moderate(r.id, "approved")}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-3 py-1 font-mono text-[10px] font-bold text-emerald-900"
                >
                  <Check className="h-3 w-3" /> Approve
                </button>
                <button
                  type="button"
                  onClick={() => moderate(r.id, "rejected")}
                  className="inline-flex items-center gap-1 rounded-lg bg-red-100 px-3 py-1 font-mono text-[10px] font-bold text-red-900"
                >
                  <X className="h-3 w-3" /> Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
