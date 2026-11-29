import type { ContentSection } from "@/types/floof";

/**
 * Normalizes both the rich structured object JSON seeded in 001_floof_seed.sql
 * (`intro`, `ourStory`, `ourProducts.ranges`, `whatWeBelieveIn`, etc.)
 * and Admin-edited `{ sections: [...] }` / array payloads into uniform ContentSection blocks.
 */
export function normalizePageSections(raw: unknown): ContentSection[] {
  if (!raw) return [];
  if (Array.isArray(raw)) {
    return raw as ContentSection[];
  }
  if (typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    if (Array.isArray(obj.sections)) {
      return obj.sections as ContentSection[];
    }

    const out: ContentSection[] = [];

    const intro = obj.intro as Record<string, unknown> | undefined;
    if (intro && typeof intro === "object") {
      out.push({
        id: "intro",
        heading: String(intro.heading || "About Primova Foods"),
        body: [intro.lead, intro.body].filter(Boolean).join("\n\n"),
        highlightedLead: true,
      });
    }

    const ourStory = obj.ourStory as Record<string, unknown> | undefined;
    if (ourStory && typeof ourStory === "object") {
      const paras = Array.isArray(ourStory.paragraphs) ? ourStory.paragraphs.map(String) : [];
      out.push({
        id: "our-story",
        heading: String(ourStory.heading || "Our Story"),
        body: paras.join("\n\n"),
      });
    }

    const ourProducts = obj.ourProducts as Record<string, unknown> | undefined;
    if (ourProducts && typeof ourProducts === "object") {
      const bullets: Array<{ title: string; text: string }> = [];
      if (Array.isArray(ourProducts.ranges)) {
        for (const r of ourProducts.ranges as Array<Record<string, unknown>>) {
          const paras = Array.isArray(r.paragraphs) ? r.paragraphs.map(String).join("\n\n") : "";
          bullets.push({ title: String(r.heading || ""), text: paras });
        }
      }
      out.push({
        id: "our-products",
        heading: String(ourProducts.heading || "Our Products"),
        body: String(ourProducts.intro || ""),
        bullets,
      });
    }

    const parseBulletItem = (item: string) => {
      const m = item.match(/^\*\*([^*]+)\*\*\s*(.*)$/);
      if (m) return { title: m[1].replace(/\.$/, ""), text: m[2] };
      return { title: "Value", text: item };
    };

    const believe = obj.whatWeBelieveIn as Record<string, unknown> | undefined;
    if (believe && typeof believe === "object") {
      const items = Array.isArray(believe.items) ? believe.items.map((x) => parseBulletItem(String(x))) : [];
      out.push({
        id: "what-we-believe-in",
        heading: String(believe.heading || "What We Believe In"),
        body: "",
        bullets: items,
      });
    }

    const setsApart = obj.whatSetsUsApart as Record<string, unknown> | undefined;
    if (setsApart && typeof setsApart === "object") {
      const items = Array.isArray(setsApart.items) ? setsApart.items.map((x) => parseBulletItem(String(x))) : [];
      out.push({
        id: "what-sets-us-apart",
        heading: String(setsApart.heading || "What Sets Us Apart"),
        body: "",
        bullets: items,
      });
    }

    for (const key of ["whereWeDeliver", "vision", "mission"] as const) {
      const block = obj[key] as Record<string, unknown> | undefined;
      if (block && typeof block === "object") {
        out.push({
          id: key,
          heading: String(block.heading || key),
          body: String(block.body || ""),
        });
      }
    }

    if (typeof obj.ctaText === "string" && obj.ctaText.trim() !== "") {
      out.push({
        id: "cta",
        heading: "Get in touch with us",
        body: obj.ctaText,
      });
    }

    // Contact Us object normalization
    const cc = obj.customerCare as Record<string, unknown> | undefined;
    if (cc && typeof cc === "object") {
      const paras = Array.isArray(cc.paragraphs) ? cc.paragraphs.map(String) : [];
      out.push({
        id: "customer-care",
        heading: String(cc.heading || "Customer Care"),
        body: paras.join("\n\n"),
      });
    }

    const pq = obj.productQuestions as Record<string, unknown> | undefined;
    if (pq && typeof pq === "object") {
      out.push({
        id: "product-questions",
        heading: String(pq.heading || "Product Questions & Feedback"),
        body: String(pq.body || ""),
      });
    }

    const be = obj.businessEnquiries as Record<string, unknown> | undefined;
    if (be && typeof be === "object") {
      const cards = Array.isArray(be.cards)
        ? (be.cards as Array<Record<string, unknown>>).map((c) => ({
            title: String(c.heading || ""),
            text: String(c.body || ""),
          }))
        : [];
      out.push({
        id: "business-enquiries",
        heading: String(be.heading || "Business Enquiries"),
        body: [be.intro, be.footerNote].filter(Boolean).join("\n\n"),
        bullets: cards,
      });
    }

    const go = obj.grievanceOfficer as Record<string, unknown> | undefined;
    if (go && typeof go === "object") {
      out.push({
        id: "grievance-officer",
        heading: String(go.heading || "Grievance Officer"),
        body: [
          go.intro,
          `**${go.name || "Priyanshi Garg"}**, ${go.designation || "Founder and Grievance Officer"} • Email: **${go.email || "primovafoods@gmail.com"}** • Phone: **${go.phone || "+91 70422 37770"}**`,
          go.sla,
        ]
          .filter(Boolean)
          .join("\n\n"),
      });
    }

    // Policy draft object normalization
    if (typeof obj.draftNotice === "string" && out.length === 0) {
      out.push({
        id: "draft-notice",
        heading: "Document Status",
        body: obj.draftNotice,
      });
    }
    if (Array.isArray(obj.blocks)) {
      for (const b of obj.blocks as Array<Record<string, unknown>>) {
        out.push({
          heading: String(b.heading || "Section"),
          body: String(b.body || ""),
        });
      }
    }

    return out;
  }

  return [];
}
