"use client";

import React, { useEffect, useState } from "react";
import { ClipboardList, Download, Save } from "lucide-react";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import { floofApi, getApiBase } from "@/lib/api";
import { formatIndianDate } from "@/lib/formatters";
import { useToast } from "@/hooks/useToast";
import type { ContactEnquiry } from "@/types/floof";

export default function AdminEnquiriesPage() {
  const { token } = useAdminAuth();
  const { addToast } = useToast();
  const [enquiries, setEnquiries] = useState<ContactEnquiry[]>([]);
  const [filterType, setFilterType] = useState("all");
  const [filterStatus, setFilterStatus] = useState("all");
  const [loading, setLoading] = useState(true);

  const load = () => {
    if (!token) return;
    floofApi
      .adminEnquiries(token)
      .then((res) => {
        setEnquiries(res.enquiries);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleExportCsv = async () => {
    if (!token) return;
    try {
      const res = await fetch(`${getApiBase()}/admin/enquiries/export`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error("Export failed.");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `floof-enquiries-${Date.now()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      addToast("Export failed", err instanceof Error ? err.message : "Could not export CSV.", "warning");
    }
  };

  const visible = enquiries.filter(
    (e) =>
      (filterType === "all" || e.enquiry_type === filterType) &&
      (filterStatus === "all" || e.status === filterStatus)
  );

  if (loading) return <div className="py-10 font-mono text-sm">Loading contact enquiries...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl text-floof-plum">
            Contact Enquiries ({enquiries.length})
          </h1>
          <p className="text-xs font-semibold text-floof-brown/75">
            Submitted via Contact Us form (forwarded to primovafoods@gmail.com).
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="floof-btn-secondary py-2 px-4 text-xs"
        >
          <Download className="h-4 w-4" /> Export CSV
        </button>
      </div>

      <div className="flex flex-wrap gap-3">
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="rounded-xl border-2 border-floof-brown bg-white px-3 py-2 text-xs font-bold"
        >
          <option value="all">All Enquiry Types</option>
          {[
            "Order Support",
            "Product Question",
            "Feedback",
            "Retail or Distribution",
            "Café/Restaurant/Bar",
            "Corporate Gifting or Bulk Order",
            "Collaboration or Media",
            "Careers",
            "Other",
          ].map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>

        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="rounded-xl border-2 border-floof-brown bg-white px-3 py-2 text-xs font-bold"
        >
          <option value="all">All Statuses</option>
          <option value="new">new</option>
          <option value="in_progress">in_progress</option>
          <option value="resolved">resolved</option>
          <option value="closed">closed</option>
        </select>
      </div>

      <div className="space-y-3">
        {visible.length === 0 ? (
          <div className="rounded-2xl border-2 border-floof-brown bg-white p-8 text-center text-sm">
            No matching enquiries found.
          </div>
        ) : (
          visible.map((eq) => (
            <EnquiryRow
              key={eq.id}
              enquiry={eq}
              onSave={async (status, internalNotes) => {
                if (!token) return;
                try {
                  await floofApi.adminUpdateEnquiry(eq.id, { status, internalNotes }, token);
                  addToast("Enquiry updated", eq.ticket_number, "success");
                  load();
                } catch (err) {
                  addToast("Update failed", err instanceof Error ? err.message : "Error", "warning");
                }
              }}
            />
          ))
        )}
      </div>
    </div>
  );
}

function EnquiryRow({
  enquiry,
  onSave,
}: {
  enquiry: ContactEnquiry;
  onSave: (status: string, internalNotes: string) => Promise<void>;
}) {
  const [status, setStatus] = useState<string>(enquiry.status);
  const [notes, setNotes] = useState(enquiry.internal_notes || "");

  return (
    <div className="rounded-3xl border-2 border-floof-brown bg-white p-5 shadow-retro-sm space-y-3 text-xs">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <span className="inline-flex items-center gap-1.5 font-mono text-sm font-black text-floof-plum">
            <ClipboardList className="h-4 w-4 text-floof-red" />
            {enquiry.ticket_number} — {enquiry.enquiry_type}
          </span>
          <p className="mt-1 font-bold text-floof-brown">
            {enquiry.full_name} ({enquiry.city}) • {enquiry.email} • {enquiry.phone}
          </p>
          {enquiry.order_id_ref && (
            <p className="font-mono font-bold text-floof-blue">
              Order Ref: {enquiry.order_id_ref}
            </p>
          )}
        </div>
        <span className="font-mono text-[11px] text-floof-brown/65">
          {formatIndianDate(enquiry.created_at)}
        </span>
      </div>

      <p className="rounded-xl border border-floof-brown/20 bg-floof-ivory p-3 text-sm text-floof-brown">
        {enquiry.message}
      </p>

      <div className="flex flex-col gap-2 sm:flex-row">
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2 font-bold"
        >
          <option value="new">new</option>
          <option value="in_progress">in_progress</option>
          <option value="resolved">resolved</option>
          <option value="closed">closed</option>
        </select>
        <input
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Internal handling notes..."
          className="flex-1 rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2"
        />
        <button
          type="button"
          onClick={() => onSave(status, notes)}
          className="floof-btn-primary py-2 px-4 text-xs"
        >
          <Save className="h-3.5 w-3.5" /> Save
        </button>
      </div>
    </div>
  );
}
