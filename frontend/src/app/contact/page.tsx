"use client";

import React, { useEffect, useState } from "react";
import { Building2, CheckCircle2, Mail, MapPin, Phone, Send, ShieldAlert } from "lucide-react";
import { floofApi } from "@/lib/api";
import { normalizePageSections } from "@/lib/contentNormalizer";
import { RichTextWithBold } from "@/components/floof/FloofBadges";
import { useToast } from "@/hooks/useToast";
import type { ContentPage, SiteSettings } from "@/types/floof";

const ENQUIRY_TYPES = [
  "Order Support",
  "Product Question",
  "Feedback",
  "Retail or Distribution",
  "Café/Restaurant/Bar",
  "Corporate Gifting or Bulk Order",
  "Collaboration or Media",
  "Careers",
  "Other",
] as const;

export default function ContactPage() {
  const { addToast } = useToast();
  const [page, setPage] = useState<ContentPage | null>(null);
  const [settings, setSettings] = useState<SiteSettings>({});

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [enquiryType, setEnquiryType] = useState<string>("Product Question");
  const [orderId, setOrderId] = useState("");
  const [message, setMessage] = useState("");
  const [website, setWebsite] = useState(""); // honeypot
  const [submitting, setSubmitting] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submittedTicket, setSubmittedTicket] = useState<string | null>(null);

  useEffect(() => {
    floofApi
      .page("contact-us")
      .then((res) => {
        setPage(res.page);
        setSettings(res.settings);
      })
      .catch(() => {});
  }, []);

  const supportEmail =
    settings.footer_customer_care_email || settings.support_email || "primovafoods@gmail.com";
  const supportPhone =
    settings.footer_customer_care_phone || settings.support_phone || "+91 70422 37770";
  const address =
    settings.footer_address || settings.registered_address || "7/15 Roop Nagar, Delhi 110007, India";
  const grievanceOfficerLine =
    settings.footer_grievance_officer || "Priyanshi Garg, Founder";
  const normalizedContactSections = normalizePageSections(page?.sections);
  const isOrderSupport = enquiryType === "Order Support";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    setSubmittedTicket(null);

    const localErrors: Record<string, string> = {};
    if (fullName.trim().length < 2) localErrors.fullName = "Full Name is required.";
    if (!email.includes("@")) localErrors.email = "Valid Email Address is required.";
    if (phone.replace(/\D+/g, "").length < 8) localErrors.phone = "Valid Phone Number is required.";
    if (city.trim().length < 2) localErrors.city = "City is required.";
    if (isOrderSupport && !orderId.trim()) {
      localErrors.orderId = "Order ID is required when Enquiry Type is Order Support.";
    }
    if (message.trim().length < 5) localErrors.message = "Please enter your message.";

    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      addToast("Please check form fields", Object.values(localErrors)[0], "warning");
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
      setSubmittedTicket(res.ticketNumber);
      addToast("Enquiry sent!", res.message, "success");
      setFullName("");
      setEmail("");
      setPhone("");
      setCity("");
      setOrderId("");
      setMessage("");
    } catch (err: unknown) {
      const apiErr = err as { message?: string; errors?: Record<string, string> };
      if (apiErr.errors) setFieldErrors(apiErr.errors);
      addToast("Submission failed", apiErr.message || "Could not send enquiry.", "warning");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col">
      {/* Header */}
      <section className="border-b-4 border-floof-brown bg-[#FFE5BC] py-12 bg-halftone-warm">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 space-y-3">
          <span className="inline-block rounded-full border-2 border-floof-brown bg-floof-yellow px-4 py-1 font-mono text-xs font-black uppercase">
            Floof™ • M/s Primova Foods
          </span>
          <h1 className="font-display text-4xl sm:text-5xl text-floof-plum">
            {page?.title || "Contact Us"}
          </h1>
          <p className="max-w-2xl text-sm sm:text-base font-semibold text-floof-brown/90">
            {page?.subtitle ||
              "We're always happy to hear from you — whether you have a question about an order, want to stock Floof™, or just want to say hello."}
          </p>
        </div>
      </section>

      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-8 px-4 py-12 sm:px-6 lg:grid-cols-12">
        {/* Left: Exact Client Contact Details & CMS Sections */}
        <div className="lg:col-span-5 space-y-5">
          <div className="rounded-3xl border-2 border-floof-brown bg-floof-paper p-6 shadow-retro space-y-4">
            <h2 className="font-display text-2xl text-floof-plum">Direct Contact Details</h2>
            <div className="space-y-3 text-sm">
              <div className="flex items-start gap-3">
                <Mail className="h-5 w-5 shrink-0 text-floof-red mt-0.5" />
                <div>
                  <p className="font-mono text-[11px] font-black uppercase text-floof-brown/65">
                    Customer Care &amp; Business Enquiries
                  </p>
                  <a
                    href={`mailto:${supportEmail}`}
                    className="font-bold text-floof-plum underline"
                  >
                    {supportEmail}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="h-5 w-5 shrink-0 text-floof-red mt-0.5" />
                <div>
                  <p className="font-mono text-[11px] font-black uppercase text-floof-brown/65">
                    Phone / Customer Support
                  </p>
                  <a
                    href={`tel:${supportPhone.replace(/\s+/g, "")}`}
                    className="font-bold text-floof-plum underline"
                  >
                    {supportPhone}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <MapPin className="h-5 w-5 shrink-0 text-floof-red mt-0.5" />
                <div>
                  <p className="font-mono text-[11px] font-black uppercase text-floof-brown/65">
                    Registered Business Address
                  </p>
                  <p className="font-semibold text-floof-brown">
                    M/s Primova Foods, {address}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 border-t border-dashed border-floof-brown/20 pt-3">
                <ShieldAlert className="h-5 w-5 shrink-0 text-floof-plum mt-0.5" />
                <div>
                  <p className="font-mono text-[11px] font-black uppercase text-floof-plum">
                    Grievance Officer
                  </p>
                  <p className="text-xs font-semibold text-floof-brown">
                    {grievanceOfficerLine} | {supportEmail} | {supportPhone}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {normalizedContactSections.map((sec, idx) => (
            <div
              key={sec.id || idx}
              className="rounded-3xl border-2 border-floof-brown bg-floof-ivory p-5 shadow-retro-sm"
            >
              <div className="flex items-center gap-2 mb-1.5">
                <Building2 className="h-4 w-4 text-floof-red" />
                <h3 className="font-display text-lg text-floof-plum">{sec.heading}</h3>
              </div>
              <div className="space-y-1.5 text-xs sm:text-sm leading-relaxed text-floof-brown/90">
                {sec.body.split("\n").map((line, lIdx) => (
                  <p key={lIdx}>
                    <RichTextWithBold text={line} />
                  </p>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Right: Validated Contact Form */}
        <div className="lg:col-span-7">
          <form
            onSubmit={handleSubmit}
            className="rounded-4xl border-3 border-floof-brown bg-floof-paper p-6 sm:p-8 shadow-retro space-y-5"
          >
            <div>
              <h2 className="font-display text-3xl text-floof-plum">Send Us a Note</h2>
              <p className="mt-1 text-xs font-semibold text-floof-brown/75">
                All enquiries are stored in our support queue and forwarded to{" "}
                <span className="font-mono font-bold text-floof-plum">{supportEmail}</span>.
              </p>
            </div>

            {submittedTicket && (
              <div className="flex items-start gap-3 rounded-2xl border-2 border-emerald-700 bg-emerald-50 p-4 text-emerald-950">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700 mt-0.5" />
                <div className="text-sm">
                  <p className="font-extrabold">Enquiry recorded: {submittedTicket}</p>
                  <p className="text-xs mt-0.5">
                    Our team at M/s Primova Foods will respond via email or phone shortly.
                  </p>
                </div>
              </div>
            )}

            {/* Honeypot field */}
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

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block font-mono text-[11px] font-black uppercase tracking-wider mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3.5 py-2.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-floof-red"
                />
                {fieldErrors.fullName && (
                  <p className="mt-1 text-xs font-bold text-floof-red">{fieldErrors.fullName}</p>
                )}
              </div>

              <div>
                <label className="block font-mono text-[11px] font-black uppercase tracking-wider mb-1">
                  Email Address *
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3.5 py-2.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-floof-red"
                />
                {fieldErrors.email && (
                  <p className="mt-1 text-xs font-bold text-floof-red">{fieldErrors.email}</p>
                )}
              </div>

              <div>
                <label className="block font-mono text-[11px] font-black uppercase tracking-wider mb-1">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98XXXXXXXX"
                  className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3.5 py-2.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-floof-red"
                />
                {fieldErrors.phone && (
                  <p className="mt-1 text-xs font-bold text-floof-red">{fieldErrors.phone}</p>
                )}
              </div>

              <div>
                <label className="block font-mono text-[11px] font-black uppercase tracking-wider mb-1">
                  City *
                </label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Delhi, Mumbai, Bengaluru"
                  className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3.5 py-2.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-floof-red"
                />
                {fieldErrors.city && (
                  <p className="mt-1 text-xs font-bold text-floof-red">{fieldErrors.city}</p>
                )}
              </div>

              <div>
                <label className="block font-mono text-[11px] font-black uppercase tracking-wider mb-1">
                  Enquiry Type *
                </label>
                <select
                  value={enquiryType}
                  onChange={(e) => setEnquiryType(e.target.value)}
                  className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3.5 py-2.5 text-sm font-bold text-floof-brown focus:outline-none"
                >
                  {ENQUIRY_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
                {fieldErrors.enquiryType && (
                  <p className="mt-1 text-xs font-bold text-floof-red">{fieldErrors.enquiryType}</p>
                )}
              </div>

              <div>
                <label className="block font-mono text-[11px] font-black uppercase tracking-wider mb-1">
                  Order ID {isOrderSupport ? "*" : "(Optional)"}
                </label>
                <input
                  type="text"
                  required={isOrderSupport}
                  value={orderId}
                  onChange={(e) => setOrderId(e.target.value)}
                  placeholder={isOrderSupport ? "Required e.g. FLF-..." : "If applicable"}
                  className={`w-full rounded-xl border-2 bg-floof-ivory px-3.5 py-2.5 text-sm font-semibold focus:outline-none ${
                    isOrderSupport ? "border-floof-red" : "border-floof-brown"
                  }`}
                />
                {fieldErrors.orderId && (
                  <p className="mt-1 text-xs font-bold text-floof-red">{fieldErrors.orderId}</p>
                )}
              </div>
            </div>

            <div>
              <label className="block font-mono text-[11px] font-black uppercase tracking-wider mb-1">
                Your Message *
              </label>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Tell us how we can help..."
                className="w-full rounded-2xl border-2 border-floof-brown bg-floof-ivory p-3.5 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-floof-red"
              />
              {fieldErrors.message && (
                <p className="mt-1 text-xs font-bold text-floof-red">{fieldErrors.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full floof-btn-primary py-3.5 text-sm"
            >
              <Send className="h-4 w-4" />
              {submitting ? "Submitting Enquiry..." : "Submit Enquiry"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
