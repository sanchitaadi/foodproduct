"use client";

import React, { useEffect, useState } from "react";
import { Download, Mail, Trash2 } from "lucide-react";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import { floofApi, getApiBase } from "@/lib/api";
import { formatIndianDate } from "@/lib/formatters";
import { useToast } from "@/hooks/useToast";
import type { NewsletterSubscriber } from "@/types/floof";

export default function AdminNewsletterPage() {
  const { token } = useAdminAuth();
  const { addToast } = useToast();
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    if (!token) return;
    floofApi
      .adminNewsletter(token)
      .then((res) => {
        setSubscribers(res.subscribers);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleExport = async () => {
    if (!token) return;
    try {
      const res = await fetch(`${getApiBase()}/admin/newsletter/export`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Export failed.");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `floof-newsletter-${Date.now()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      addToast("Export failed", err instanceof Error ? err.message : "Error", "warning");
    }
  };

  if (loading) return <div className="py-10 font-mono text-sm">Loading subscribers...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl text-floof-plum">
            Newsletter Subscribers ({subscribers.length})
          </h1>
          <p className="text-xs font-semibold text-floof-brown/75">
            Real email subscribers captured from the storefront newsletter signup.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExport}
          className="floof-btn-secondary py-2 px-4 text-xs"
        >
          <Download className="h-4 w-4" /> Export CSV
        </button>
      </div>

      {subscribers.length === 0 ? (
        <div className="rounded-3xl border-2 border-floof-brown bg-white p-10 text-center text-sm text-floof-brown/75 space-y-2">
          <Mail className="mx-auto h-10 w-10 text-floof-plum" />
          <p className="font-bold">No newsletter subscribers recorded yet.</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {subscribers.map((sub) => (
            <div
              key={sub.id}
              className="rounded-2xl border-2 border-floof-brown bg-white p-4 shadow-retro-sm flex flex-wrap items-center justify-between gap-3 text-xs"
            >
              <div>
                <p className="font-mono text-sm font-black text-floof-plum">{sub.email}</p>
                <p className="text-floof-brown/70">
                  Subscribed {formatIndianDate(sub.subscribed_at)}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <select
                  value={sub.status}
                  onChange={async (e) => {
                    if (!token) return;
                    const st = e.target.value as "subscribed" | "unsubscribed";
                    try {
                      await floofApi.adminUpdateNewsletter(sub.id, st, token);
                      addToast("Subscriber updated", sub.email, "success");
                      load();
                    } catch (err) {
                      addToast("Update failed", err instanceof Error ? err.message : "Error", "warning");
                    }
                  }}
                  className="rounded-xl border border-floof-brown bg-floof-ivory px-3 py-1.5 font-mono font-bold"
                >
                  <option value="subscribed">subscribed</option>
                  <option value="unsubscribed">unsubscribed</option>
                </select>
                <button
                  type="button"
                  onClick={async () => {
                    if (!token) return;
                    try {
                      await floofApi.adminDeleteNewsletter(sub.id, token);
                      addToast("Subscriber removed", sub.email, "info");
                      load();
                    } catch (err) {
                      addToast("Remove failed", err instanceof Error ? err.message : "Error", "warning");
                    }
                  }}
                  aria-label="Remove subscriber"
                  className="text-floof-brown/50 hover:text-floof-red p-1.5"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
