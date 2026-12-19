"use client";

import React, { useState } from "react";
import { Building2, CheckCircle2, Send } from "lucide-react";
import { floofApi } from "@/lib/api";
import { useToast } from "@/hooks/useToast";
import type { HomepageSectionConfig } from "@/types/floof";

const WHOLESALE_ENQUIRY_TYPES = [
  "Retail or Distribution",
  "Café/Restaurant/Bar",
  "Corporate Gifting or Bulk Order",
  "Collaboration or Media",
  "Product Question",
  "Order Support",
  "Feedback",
  "Careers",
  "Other",
] as const;

export function FloofWholesaleSection({ section }: { section?: HomepageSectionConfig }) {
  const { addToast } = useToast();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [enquiryType, setEnquiryType] = useState<string>("Retail or Distribution");
  const [orderId, setOrderId] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [submitting, setSubmitting] = useState(false);
  const [ticket, setTicket] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isOrderSupport = enquiryType === "Order Support";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setTicket(null);

    if (isOrderSupport && !orderId.trim()) {
      setErrorMsg("Order ID is required when Enquiry Type is Order Support.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await floofApi.submitContact({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        city: city.trim(),
        enquiryType,
        orderId: orderId.trim() || undefined,
        message: message.trim(),
        website,
      });
      setTicket(res.ticketNumber);
      addToast("Enquiry saved!", `Ticket ${res.ticketNumber}`, "success");
      setFullName("");
      setEmail("");
      setPhone("");
      setCity("");
      setOrderId("");
      setMessage("");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not send wholesale enquiry.";
      setErrorMsg(msg);
      addToast("Submission failed", msg, "warning");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="wholesale"
      className="border-y-4 border-floof-brown bg-floof-pink py-14 sm:py-16 bg-halftone-warm"
    >
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <div className="rounded-4xl border-4 border-floof-brown bg-floof-yellow p-6 sm:p-10 shadow-retro-lg space-y-6">
          <div className="text-center space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-floof-brown bg-floof-plum px-4 py-1 font-mono text-[11px] font-black uppercase tracking-widest text-floof-cream">
              <Building2 className="h-3.5 w-3.5 text-floof-yellow" />
              {section?.subheading || "WHOLESALE & BUSINESS ENQUIRIES"}
            </span>
            <h2 className="font-display text-3xl sm:text-5xl text-floof-plum">
              {section?.heading || "STOCK PRIMOVA FOODS IN YOUR STORE, CAFÉ OR BAR"}
            </h2>
            <p className="mx-auto max-w-2xl text-sm font-semibold text-floof-brown/90">
              {section?.bodyText ||
                "Starting in Delhi and expanding across India—partner with M/s Primova Foods for retail shelves, café beverage programs, mocktail mixers, or corporate gifting."}
            </p>
          </div>

          {ticket && (
            <div className="flex items-start gap-3 rounded-2xl border-2 border-emerald-700 bg-emerald-50 p-4 text-emerald-950">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700 mt-0.5" />
              <div className="text-xs sm:text-sm font-bold">
                Wholesale/business enquiry recorded under ticket {ticket} and forwarded to{" "}
                primovafoods@gmail.com.
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="rounded-2xl border-2 border-floof-red bg-red-50 p-3.5 text-xs font-bold text-floof-red">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="text"
              name="website"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              className="hidden"
              aria-hidden="true"
            />

            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Full Name / Business Contact *"
                aria-label="Full Name"
                className="rounded-2xl border-2 border-floof-brown bg-white px-4 py-3 text-sm font-semibold placeholder:text-floof-brown/50"
              />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email Address *"
                aria-label="Email Address"
                className="rounded-2xl border-2 border-floof-brown bg-white px-4 py-3 text-sm font-semibold placeholder:text-floof-brown/50"
              />
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone Number *"
                aria-label="Phone Number"
                className="rounded-2xl border-2 border-floof-brown bg-white px-4 py-3 text-sm font-semibold placeholder:text-floof-brown/50"
              />
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="City *"
                aria-label="City"
                className="rounded-2xl border-2 border-floof-brown bg-white px-4 py-3 text-sm font-semibold placeholder:text-floof-brown/50"
              />
              <select
                aria-label="Enquiry Type"
                value={enquiryType}
                onChange={(e) => setEnquiryType(e.target.value)}
                className="rounded-2xl border-2 border-floof-brown bg-white px-4 py-3 text-sm font-bold text-floof-brown"
              >
                {WHOLESALE_ENQUIRY_TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
              <input
                type="text"
                required={isOrderSupport}
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                placeholder={isOrderSupport ? "Order ID (Required) *" : "Order ID (if applicable)"}
                aria-label="Order ID"
                className="rounded-2xl border-2 border-floof-brown bg-white px-4 py-3 text-sm font-semibold placeholder:text-floof-brown/50"
              />
            </div>

            <textarea
              rows={3}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tell us about your store, café, bulk requirement, or question *"
              aria-label="Your Message"
              className="w-full rounded-2xl border-2 border-floof-brown bg-white p-4 text-sm font-semibold placeholder:text-floof-brown/50"
            />

            <div className="flex flex-wrap items-center justify-between gap-4">
              <span className="font-mono text-xs font-bold text-floof-brown">
                Direct desk: primovafoods@gmail.com | +91 70422 37770
              </span>
              <button
                type="submit"
                disabled={submitting}
                className="floof-btn-primary px-8 py-3.5 text-xs"
              >
                <Send className="h-4 w-4" />
                {submitting ? "Sending..." : "Submit Business Enquiry"}
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
