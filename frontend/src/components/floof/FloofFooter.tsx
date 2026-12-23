"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Instagram, Lock, Mail, MapPin, Phone, ShieldAlert, Youtube } from "lucide-react";
import { FloofLogo } from "./FloofLogo";
import { useStorefrontData } from "@/hooks/useStorefrontData";
import { resolveAssetUrl } from "@/lib/api";

export function FloofFooter() {
  const { data } = useStorefrontData();
  const s = data?.settings;

  const line1 = s?.footer_line_1 || "PRIMOVA Foods — M/s PRIMOVA Foods, New Delhi.";
  const email = s?.footer_customer_care_email || s?.support_email || "primovafoods@gmail.com";
  const phone = s?.footer_customer_care_phone || s?.support_phone || "+91 70422 37770";
  const phoneHref = `tel:${phone.replace(/\s+/g, "")}`;
  const address = s?.footer_address || s?.registered_address || "7/15 Roop Nagar, Delhi 110007, India";
  const grievanceFull =
    s?.footer_grievance_officer ||
    `${s?.grievance_officer_name || "Priyanshi Garg"}, ${s?.grievance_officer_title || "Founder"}`;
  const START_YEAR = 2017;
  const [currentYear, setCurrentYear] = useState<number>(() =>
    Math.max(START_YEAR, new Date().getFullYear())
  );

  useEffect(() => {
    const yr = new Date().getFullYear();
    if (yr >= START_YEAR) {
      setCurrentYear(yr);
    }
  }, []);

  const yearDisplay = `${START_YEAR} - ${currentYear}`;
  const customLogo = s?.brand_logo_url ? resolveAssetUrl(s.brand_logo_url) : "";
  const instagram = (s?.social_instagram || "").trim();
  const youtube = (s?.social_youtube || "").trim();
  const facebook = (s?.social_facebook || "").trim();

  return (
    <footer className="relative mt-auto border-t-4 border-floof-brown bg-floof-plum text-floof-cream bg-halftone-plum">
      <div className="h-3.5 w-full bg-floof-diner-checker border-b-2 border-floof-brown" />

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-14">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-12">
          {/* Brand Column + Retro Speech Card */}
          <div className="lg:col-span-5 space-y-4">
            {customLogo ? (
              <div className="inline-flex rounded-2xl border-2 border-floof-brown bg-floof-cream px-3 py-2 shadow-retro-sm">
                <img src={customLogo} alt="PRIMOVA Foods" className="h-10 w-auto object-contain" />
              </div>
            ) : (
              <FloofLogo variant="sticker" size="md" />
            )}

            <div className="rounded-2xl border-2 border-floof-brown bg-floof-cream p-4 text-floof-brown shadow-retro-sm max-w-md">
              <p className="font-mono text-[10px] font-black uppercase tracking-widest text-floof-red">
                M/s PRIMOVA Foods
              </p>
              <p className="mt-0.5 font-editorial text-lg font-extrabold text-floof-plum">{line1}</p>
              <p className="mt-1.5 text-xs font-semibold leading-relaxed text-floof-brown/85">
                Big flavour, zero fuss. Kitchen-crafted instant pancake mixes, milkshake mixes,
                zero-proof mocktail &amp; summer mixes, and snack seasonings made in India for real,
                everyday home kitchens.
              </p>
              {/* Retro Barcode Strip */}
              <div className="mt-3 flex items-center justify-between border-t border-dashed border-floof-brown/30 pt-2 font-mono text-[10px] font-bold tracking-widest text-floof-brown/75">
                <span>||||| || |||| | ||| ||| ||||</span>
                <span>DELHI-110007-IN</span>
              </div>
            </div>

            <div className="inline-flex items-start gap-2.5 rounded-2xl border border-floof-cream/25 bg-floof-plumDeep/70 px-4 py-2.5 text-xs text-floof-cream/90">
              <MapPin className="h-4 w-4 shrink-0 text-floof-yellow mt-0.5" />
              <span>{address}</span>
            </div>

            {(instagram || youtube || facebook) && (
              <div className="flex flex-wrap items-center gap-2.5 pt-1">
                {instagram && (
                  <a
                    href={instagram}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-floof-cream/30 bg-floof-plumDeep px-3.5 py-1.5 font-mono text-[11px] font-bold hover:border-floof-yellow hover:text-floof-yellow"
                  >
                    <Instagram className="h-3.5 w-3.5" /> Instagram
                  </a>
                )}
                {youtube && (
                  <a
                    href={youtube}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-floof-cream/30 bg-floof-plumDeep px-3.5 py-1.5 font-mono text-[11px] font-bold hover:border-floof-yellow hover:text-floof-yellow"
                  >
                    <Youtube className="h-3.5 w-3.5" /> YouTube
                  </a>
                )}
                {facebook && (
                  <a
                    href={facebook}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-floof-cream/30 bg-floof-plumDeep px-3.5 py-1.5 font-mono text-[11px] font-bold hover:border-floof-yellow hover:text-floof-yellow"
                  >
                    Facebook
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Shop & Explore Links */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="inline-block rounded-full border border-floof-brown bg-floof-yellow px-3 py-0.5 font-mono text-[11px] font-black uppercase tracking-widest text-floof-brown">
              Quick Hits
            </h3>
            <ul className="space-y-2 text-sm font-semibold pt-1">
              <li>
                <Link href="/shop" className="hover:text-floof-yellow transition-colors">
                  → Shop All Products
                </Link>
              </li>
              <li>
                <Link
                  href="/category/pancakes-bakes"
                  className="hover:text-floof-yellow transition-colors"
                >
                  → Pancakes &amp; Bakes
                </Link>
              </li>
              <li>
                <Link
                  href="/category/milkshake-mixes"
                  className="hover:text-floof-yellow transition-colors"
                >
                  → Milkshake Mixes
                </Link>
              </li>
              <li>
                <Link
                  href="/category/mocktail-mixes"
                  className="hover:text-floof-yellow transition-colors"
                >
                  → Mocktail Mixes
                </Link>
              </li>
              <li>
                <Link
                  href="/category/snack-seasonings"
                  className="hover:text-floof-yellow transition-colors"
                >
                  → Snack Seasonings
                </Link>
              </li>
              <li>
                <Link href="/track-order" className="hover:text-floof-yellow transition-colors">
                  → Track Order
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-floof-yellow transition-colors">
                  → Retail / Café Wholesale
                </Link>
              </li>
            </ul>
          </div>

          {/* Customer Care, Grievance & Legal */}
          <div className="lg:col-span-4 space-y-4">
            <h3 className="inline-block rounded-full border border-floof-brown bg-floof-pink px-3 py-0.5 font-mono text-[11px] font-black uppercase tracking-widest text-floof-plum">
              Customer Care &amp; Legal
            </h3>

            <div className="space-y-2.5 rounded-2xl border-2 border-floof-brown bg-floof-plumDeep/80 p-4 text-xs leading-relaxed">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-floof-yellow">Customer care:</span>
                <a
                  href={`mailto:${email}`}
                  className="inline-flex items-center gap-1 underline decoration-floof-yellow/60 hover:text-floof-yellow"
                >
                  <Mail className="h-3.5 w-3.5" />
                  {email}
                </a>
                <span aria-hidden="true">|</span>
                <a
                  href={phoneHref}
                  className="inline-flex items-center gap-1 underline decoration-floof-yellow/60 hover:text-floof-yellow"
                >
                  <Phone className="h-3.5 w-3.5" />
                  {phone}
                </a>
              </div>

              <div className="flex flex-wrap items-start gap-1.5 border-t border-floof-cream/15 pt-2.5">
                <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-floof-yellow mt-0.5" />
                <div>
                  <span className="font-bold text-floof-yellow">Grievance Officer:</span>{" "}
                  <span>{grievanceFull}</span> |{" "}
                  <a href={`mailto:${email}`} className="underline hover:text-floof-yellow">
                    {email}
                  </a>{" "}
                  |{" "}
                  <a href={phoneHref} className="underline hover:text-floof-yellow">
                    {phone}
                  </a>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs font-bold text-floof-cream/90">
              <Link href="/about" className="hover:text-floof-yellow underline-offset-4 hover:underline">
                About Us
              </Link>
              <Link href="/contact" className="hover:text-floof-yellow underline-offset-4 hover:underline">
                Contact Us
              </Link>
              <Link
                href="/shipping-policy"
                className="hover:text-floof-yellow underline-offset-4 hover:underline"
              >
                Shipping Policy
              </Link>
              <Link
                href="/returns-refunds"
                className="hover:text-floof-yellow underline-offset-4 hover:underline"
              >
                Returns &amp; Refunds
              </Link>
              <Link
                href="/privacy-policy"
                className="hover:text-floof-yellow underline-offset-4 hover:underline"
              >
                Privacy Policy
              </Link>
              <Link
                href="/terms-of-use"
                className="hover:text-floof-yellow underline-offset-4 hover:underline"
              >
                Terms of Use
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-floof-cream/20 pt-6 text-center text-xs sm:flex-row sm:text-left">
          <p className="font-semibold text-floof-cream/90 leading-relaxed">
            Copyright © <span suppressHydrationWarning>{yearDisplay}</span> PRIMOVA Foods | Developed By{" "}
            <a
              href="https://bashank.com"
              target="_blank"
              rel="noopener noreferrer"
              className="font-extrabold text-floof-yellow underline decoration-floof-yellow/70 underline-offset-4 hover:text-white transition-colors"
            >
              Bashank InfoTech
            </a>{" "}
            | All rights reserved.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 sm:justify-end">
            <p className="font-mono text-[11px] uppercase tracking-wider text-floof-yellow">
              Online Payments Coming Soon • Pan-India D2C
            </p>
            <Link
              href="/admin"
              className="inline-flex items-center gap-1.5 rounded-full border-2 border-floof-brown bg-floof-cream px-3.5 py-1 font-mono text-[11px] font-black uppercase tracking-wider text-floof-plum shadow-retro-sm transition-transform hover:-translate-y-0.5 hover:bg-floof-yellow"
            >
              <Lock className="h-3.5 w-3.5" />
              <span>Admin Panel</span>
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
