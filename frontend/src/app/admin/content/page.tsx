"use client";

import React, { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Eye, EyeOff, Plus, Save, Trash2 } from "lucide-react";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import { floofApi, resolveAssetUrl } from "@/lib/api";
import { normalizePageSections } from "@/lib/contentNormalizer";
import { useToast } from "@/hooks/useToast";
import type { BrandBenefitItem, ContentSection, StorefrontBanner, TimelineStage } from "@/types/floof";

type CmsBundle = Awaited<ReturnType<typeof floofApi.adminCms>>;

export default function AdminContentPage() {
  const { token } = useAdminAuth();
  const { addToast } = useToast();
  const [cms, setCms] = useState<CmsBundle | null>(null);
  const [activeTab, setActiveTab] = useState<"sections" | "banners" | "ticker" | "pages">("sections");
  const [loading, setLoading] = useState(true);

  const [newBanner, setNewBanner] = useState({
    placement: "hero",
    title: "",
    subtitle: "",
    cta_label: "Shop Now",
    cta_link: "/shop",
    image_url: "",
  });

  // Ticker state loaded from site_settings
  const [tickerEnabled, setTickerEnabled] = useState(true);
  const [tickerMessages, setTickerMessages] = useState<string[]>([]);
  const [newTickerLine, setNewTickerLine] = useState("");

  const load = () => {
    if (!token) return;
    floofApi
      .adminCms(token)
      .then((res) => {
        setCms(res);
        const activeRow = res.settings.find((s) => s.setting_key === "announcement_active");
        setTickerEnabled(activeRow ? activeRow.setting_value !== "0" : true);

        const msgRow = res.settings.find((s) => s.setting_key === "announcement_messages_json");
        if (msgRow?.setting_value) {
          try {
            const parsed = JSON.parse(msgRow.setting_value);
            if (Array.isArray(parsed)) setTickerMessages(parsed.map(String));
          } catch {
            setTickerMessages(["FLOOF™ BY M/S PRIMOVA FOODS", "BIG FLAVOUR. ZERO FUSS."]);
          }
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  if (loading || !cms) return <div className="py-10 font-mono text-sm">Loading CMS...</div>;

  const sortedSections = [...cms.sections].sort(
    (a, b) => Number(a.display_order || 0) - Number(b.display_order || 0)
  );

  const moveSection = async (idx: number, dir: -1 | 1) => {
    if (!token) return;
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= sortedSections.length) return;
    try {
      const copy = [...sortedSections];
      const [item] = copy.splice(idx, 1);
      copy.splice(targetIdx, 0, item);
      await floofApi.adminReorderSections(
        copy.map((s) => String(s.section_key)),
        token
      );
      addToast("Homepage section order updated", undefined, "success");
      load();
    } catch (err) {
      addToast("Reorder failed", err instanceof Error ? err.message : "Error", "warning");
    }
  };

  const saveTicker = async () => {
    if (!token) return;
    try {
      await floofApi.adminUpdateSettings(
        {
          settings: {
            announcement_active: tickerEnabled ? "1" : "0",
            announcement_messages_json: JSON.stringify(tickerMessages.filter((m) => m.trim() !== "")),
          },
        },
        token
      );
      addToast("Announcement ticker updated", undefined, "success");
      load();
    } catch (err) {
      addToast("Save failed", err instanceof Error ? err.message : "Error", "warning");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-floof-plum">
          CMS: Homepage Ordering, Timeline, Benefits, Banners &amp; Pages
        </h1>
        <p className="text-xs font-semibold text-floof-brown/75">
          Control every dynamic homepage section, visibility &amp; order, Timeline stages, Benefit
          cards, Hero banner, Announcement Ticker, About Us, Contact Us, and Draft Policy pages.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { key: "sections", label: `Sections, Timeline & Benefits (${sortedSections.length})` },
          { key: "banners", label: `Hero & Banners (${cms.banners.length})` },
          { key: "ticker", label: `Announcement Ticker (${tickerMessages.length})` },
          { key: "pages", label: `About / Contact / Policies (${cms.pages.length})` },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setActiveTab(t.key as typeof activeTab)}
            className={`rounded-full border-2 border-floof-brown px-4 py-1.5 font-mono text-xs font-extrabold ${
              activeTab === t.key ? "bg-floof-plum text-floof-cream" : "bg-white text-floof-brown"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: HOMEPAGE SECTIONS + ORDERING + VISUAL TIMELINE/BENEFITS EDITORS */}
      {activeTab === "sections" && (
        <div className="space-y-4">
          {sortedSections.map((sec, idx) => {
            const key = String(sec.section_key || "");
            return (
              <HomepageSectionEditorRow
                key={key}
                section={sec}
                canMoveUp={idx > 0}
                canMoveDown={idx < sortedSections.length - 1}
                onMoveUp={() => moveSection(idx, -1)}
                onMoveDown={() => moveSection(idx, 1)}
                onSave={async (patch) => {
                  if (!token) return;
                  try {
                    await floofApi.adminUpdateSection(key, patch, token);
                    addToast("Homepage section saved", key, "success");
                    load();
                  } catch (err) {
                    addToast("Save failed", err instanceof Error ? err.message : "Error", "warning");
                  }
                }}
              />
            );
          })}
        </div>
      )}

      {/* TAB 2: BANNERS & HERO VISUALS */}
      {activeTab === "banners" && (
        <div className="space-y-5">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!token) return;
              await floofApi.adminSaveBanner(null, newBanner, token);
              addToast("Banner added", newBanner.title, "success");
              setNewBanner({
                placement: "hero",
                title: "",
                subtitle: "",
                cta_label: "Shop Now",
                cta_link: "/shop",
                image_url: "",
              });
              load();
            }}
            className="rounded-3xl border-2 border-floof-brown bg-white p-5 shadow-retro-sm grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs"
          >
            <select
              value={newBanner.placement}
              onChange={(e) => setNewBanner({ ...newBanner, placement: e.target.value })}
              className="rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2 font-bold"
            >
              <option value="hero">hero</option>
              <option value="promo_strip">promo_strip</option>
              <option value="category_feature">category_feature</option>
              <option value="announcement_bar">announcement_bar</option>
            </select>
            <input
              type="text"
              required
              placeholder="Headline *"
              value={newBanner.title}
              onChange={(e) => setNewBanner({ ...newBanner, title: e.target.value })}
              className="rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2 font-bold"
            />
            <input
              type="text"
              placeholder="Subtitle"
              value={newBanner.subtitle}
              onChange={(e) => setNewBanner({ ...newBanner, subtitle: e.target.value })}
              className="rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2"
            />
            <input
              type="text"
              placeholder="CTA Label"
              value={newBanner.cta_label}
              onChange={(e) => setNewBanner({ ...newBanner, cta_label: e.target.value })}
              className="rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2"
            />
            <input
              type="text"
              placeholder="CTA Link (/shop)"
              value={newBanner.cta_link}
              onChange={(e) => setNewBanner({ ...newBanner, cta_link: e.target.value })}
              className="rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2 font-mono"
            />
            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Image URL"
                value={newBanner.image_url}
                onChange={(e) => setNewBanner({ ...newBanner, image_url: e.target.value })}
                className="flex-1 rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2 font-mono"
              />
              <button type="submit" className="floof-btn-primary py-2 px-4 text-xs">
                <Plus className="h-3.5 w-3.5" /> Add
              </button>
            </div>
          </form>

          {cms.banners.map((b) => (
            <BannerEditorRow
              key={b.id}
              banner={b}
              onSave={async (patch) => {
                if (!token) return;
                try {
                  await floofApi.adminSaveBanner(b.id, patch, token);
                  addToast("Banner saved", b.title, "success");
                  load();
                } catch (err) {
                  addToast("Save failed", err instanceof Error ? err.message : "Error", "warning");
                }
              }}
              onDelete={async () => {
                if (!token) return;
                try {
                  await floofApi.adminDeleteBanner(b.id, token);
                  addToast("Banner deleted", undefined, "info");
                  load();
                } catch (err) {
                  addToast("Delete failed", err instanceof Error ? err.message : "Error", "warning");
                }
              }}
            />
          ))}
        </div>
      )}

      {/* TAB 3: ANNOUNCEMENT TICKER MARQUEE EDITOR */}
      {activeTab === "ticker" && (
        <div className="rounded-3xl border-2 border-floof-brown bg-white p-6 shadow-retro-sm space-y-5 max-w-3xl text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl text-floof-plum">Top Announcement Ticker Messages</h2>
              <p className="text-floof-brown/75">
                Loops continuously above the header with pause-on-hover.
              </p>
            </div>
            <label className="inline-flex items-center gap-2 font-mono font-bold">
              <input
                type="checkbox"
                checked={tickerEnabled}
                onChange={(e) => setTickerEnabled(e.target.checked)}
              />
              Ticker Visible
            </label>
          </div>

          <div className="space-y-2">
            {tickerMessages.map((msg, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <span className="font-mono font-bold text-floof-plum w-6">#{idx + 1}</span>
                <input
                  type="text"
                  value={msg}
                  onChange={(e) =>
                    setTickerMessages((prev) =>
                      prev.map((x, i) => (i === idx ? e.target.value : x))
                    )
                  }
                  className="flex-1 rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2 font-mono font-bold"
                />
                <button
                  type="button"
                  onClick={() =>
                    setTickerMessages((prev) => prev.filter((_, i) => i !== idx))
                  }
                  className="rounded-xl border border-floof-brown/30 p-2 text-floof-red hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex gap-2 pt-2 border-t">
            <input
              type="text"
              value={newTickerLine}
              onChange={(e) => setNewTickerLine(e.target.value)}
              placeholder="Add new ticker announcement..."
              className="flex-1 rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2 font-mono"
            />
            <button
              type="button"
              onClick={() => {
                if (!newTickerLine.trim()) return;
                setTickerMessages((prev) => [...prev, newTickerLine.trim()]);
                setNewTickerLine("");
              }}
              className="floof-btn-secondary py-2 px-4 text-xs"
            >
              <Plus className="h-3.5 w-3.5" /> Add Message
            </button>
            <button type="button" onClick={saveTicker} className="floof-btn-primary py-2 px-5 text-xs">
              <Save className="h-3.5 w-3.5" /> Save Ticker
            </button>
          </div>
        </div>
      )}

      {/* TAB 4: ABOUT US / CONTACT US / DRAFT LEGAL POLICY PAGES */}
      {activeTab === "pages" && (
        <div className="space-y-5">
          {cms.pages.map((pg) => (
            <ContentPageEditor
              key={pg.slug}
              page={pg}
              onSave={async (payload) => {
                if (!token) return;
                try {
                  await floofApi.adminUpdatePage(pg.slug, payload, token);
                  addToast("Page updated", pg.title, "success");
                  load();
                } catch (err) {
                  addToast("Save failed", err instanceof Error ? err.message : "Error", "warning");
                }
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function ContentPageEditor({
  page,
  onSave,
}: {
  page: CmsBundle["pages"][number];
  onSave: (payload: Record<string, unknown>) => Promise<void>;
}) {
  const [title, setTitle] = useState(page.title);
  const [subtitle, setSubtitle] = useState(page.subtitle || "");
  const [status, setStatus] = useState<"published" | "draft">(page.status);
  const [note, setNote] = useState(page.client_approval_note || "");
  const [sections, setSections] = useState<ContentSection[]>(() => {
    try {
      const parsed = JSON.parse(page.sections_json);
      return normalizePageSections(parsed);
    } catch {
      return [];
    }
  });

  return (
    <div className="rounded-3xl border-2 border-floof-brown bg-white p-5 shadow-retro-sm space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b pb-3">
        <div>
          <span className="font-mono text-[10px] font-black uppercase text-floof-blue">
            /{page.slug}
          </span>
          <h2 className="font-display text-xl text-floof-plum">{page.title}</h2>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as "published" | "draft")}
            className="rounded-xl border-2 border-floof-brown bg-floof-ivory px-3 py-1.5 font-mono font-bold"
          >
            <option value="published">published</option>
            <option value="draft">draft</option>
          </select>
          <button
            type="button"
            onClick={() =>
              onSave({ title, subtitle, status, client_approval_note: note, sections })
            }
            className="floof-btn-primary py-1.5 px-4 text-xs"
          >
            <Save className="h-3.5 w-3.5" /> Save Page
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Page Title"
          className="rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2 font-bold"
        />
        <input
          type="text"
          value={subtitle}
          onChange={(e) => setSubtitle(e.target.value)}
          placeholder="Page Subtitle"
          className="rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2"
        />
      </div>

      <input
        type="text"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Client approval note (displayed while draft)"
        className="w-full rounded-xl border border-floof-brown/40 bg-floof-ivory px-3 py-2"
      />

      <div className="space-y-3">
        {sections.map((sec, idx) => (
          <div
            key={idx}
            className="rounded-2xl border border-floof-brown/25 bg-floof-ivory p-3 space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <input
                type="text"
                value={sec.heading}
                onChange={(e) =>
                  setSections((prev) =>
                    prev.map((x, i) => (i === idx ? { ...x, heading: e.target.value } : x))
                  )
                }
                className="flex-1 rounded-lg border border-floof-brown/40 bg-white px-2.5 py-1.5 font-bold"
              />
              <button
                type="button"
                onClick={() => setSections((prev) => prev.filter((_, i) => i !== idx))}
                className="text-floof-red p-1"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
            <textarea
              rows={3}
              value={sec.body}
              onChange={(e) =>
                setSections((prev) =>
                  prev.map((x, i) => (i === idx ? { ...x, body: e.target.value } : x))
                )
              }
              className="w-full rounded-lg border border-floof-brown/40 bg-white p-2.5"
            />
          </div>
        ))}
        <button
          type="button"
          onClick={() =>
            setSections((prev) => [...prev, { heading: "New Section", body: "" }])
          }
          className="floof-btn-secondary py-1.5 px-3 text-xs"
        >
          <Plus className="h-3.5 w-3.5" /> Add Section Block
        </button>
      </div>
    </div>
  );
}

function BannerEditorRow({
  banner,
  onSave,
  onDelete,
}: {
  banner: StorefrontBanner;
  onSave: (patch: Record<string, unknown>) => Promise<void>;
  onDelete: () => Promise<void>;
}) {
  const [title, setTitle] = useState(banner.title);
  const [subtitle, setSubtitle] = useState(banner.subtitle || "");
  const [ctaLabel, setCtaLabel] = useState(banner.cta_label || "");
  const [ctaLink, setCtaLink] = useState(banner.cta_link || "");
  const [imageUrl, setImageUrl] = useState(banner.image_url || "");
  const [isActive, setIsActive] = useState(Boolean(banner.is_active));

  return (
    <div className="rounded-2xl border-2 border-floof-brown bg-white p-4 shadow-retro-sm grid grid-cols-1 gap-3 sm:grid-cols-12 text-xs items-center">
      <div className="sm:col-span-2">
        {imageUrl ? (
          <img
            src={resolveAssetUrl(imageUrl)}
            alt={title}
            className="h-20 w-full rounded-xl border border-floof-brown/25 object-contain bg-floof-ivory p-1"
          />
        ) : (
          <div className="h-20 w-full rounded-xl border border-dashed border-floof-brown/30 bg-floof-ivory flex items-center justify-center font-mono text-[10px] text-floof-brown/60">
            No Photo
          </div>
        )}
      </div>

      <div className="sm:col-span-3 space-y-1.5">
        <span className="font-mono text-[10px] font-black uppercase text-floof-blue">
          {banner.placement}
        </span>
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="w-full rounded-lg border border-floof-brown px-2.5 py-1.5 font-bold bg-floof-ivory"
        />
        <input
          type="text"
          value={imageUrl}
          onChange={(e) => setImageUrl(e.target.value)}
          placeholder="Image URL (/images/floof/...)"
          className="w-full rounded border border-floof-brown/30 px-2 py-1 font-mono text-[10px]"
        />
      </div>

      <textarea
        rows={3}
        value={subtitle}
        onChange={(e) => setSubtitle(e.target.value)}
        placeholder="Subtitle"
        className="sm:col-span-3 rounded-lg border border-floof-brown px-2.5 py-1.5 bg-floof-ivory"
      />

      <div className="sm:col-span-2 space-y-1.5">
        <input
          type="text"
          value={ctaLabel}
          onChange={(e) => setCtaLabel(e.target.value)}
          placeholder="CTA Label"
          className="w-full rounded-lg border border-floof-brown px-2 py-1.5 bg-floof-ivory"
        />
        <input
          type="text"
          value={ctaLink}
          onChange={(e) => setCtaLink(e.target.value)}
          placeholder="CTA Link"
          className="w-full rounded-lg border border-floof-brown px-2 py-1.5 font-mono bg-floof-ivory"
        />
      </div>

      <div className="sm:col-span-2 flex flex-col gap-2 items-end">
        <label className="inline-flex items-center gap-1.5 font-bold">
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
          />
          Active
        </label>
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() =>
              onSave({
                placement: banner.placement,
                title,
                subtitle,
                cta_label: ctaLabel,
                cta_link: ctaLink,
                image_url: imageUrl,
                is_active: isActive,
              })
            }
            className="rounded-lg bg-floof-plum px-3 py-1.5 font-mono text-[10px] font-bold text-floof-cream hover:bg-floof-red"
          >
            Save
          </button>
          <button
            type="button"
            onClick={onDelete}
            className="p-1.5 text-floof-brown/50 hover:text-floof-red"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

function HomepageSectionEditorRow({
  section,
  canMoveUp,
  canMoveDown,
  onMoveUp,
  onMoveDown,
  onSave,
}: {
  section: Record<string, unknown>;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onSave: (patch: Record<string, unknown>) => Promise<void>;
}) {
  const key = String(section.section_key || "");
  const [heading, setHeading] = useState(String(section.heading || ""));
  const [subheading, setSubheading] = useState(String(section.subheading || ""));
  const [bodyText, setBodyText] = useState(String(section.body_text || ""));
  const [isActive, setIsActive] = useState(Boolean(Number(section.is_active ?? 1)));

  // Structured visual config state for Timeline and Benefits
  const parsedConfig = (() => {
    try {
      return section.config_json ? JSON.parse(String(section.config_json)) : null;
    } catch {
      return null;
    }
  })();

  const [stages, setStages] = useState<TimelineStage[]>(() =>
    key === "brand_story_timeline" && Array.isArray(parsedConfig) ? parsedConfig : []
  );
  const [benefits, setBenefits] = useState<BrandBenefitItem[]>(() =>
    key === "brand_benefits" && Array.isArray(parsedConfig) ? parsedConfig : []
  );

  return (
    <div className="rounded-3xl border-2 border-floof-brown bg-white p-5 shadow-retro-sm space-y-3 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="rounded-lg bg-floof-plum px-2.5 py-1 font-mono text-[10px] font-black uppercase text-floof-cream">
            #{String(section.display_order || 0)} • {key}
          </span>
          <button
            type="button"
            disabled={!canMoveUp}
            onClick={onMoveUp}
            title="Move section up"
            className="rounded-lg border border-floof-brown/40 p-1.5 disabled:opacity-30 hover:bg-floof-yellow"
          >
            <ArrowUp className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={!canMoveDown}
            onClick={onMoveDown}
            title="Move section down"
            className="rounded-lg border border-floof-brown/40 p-1.5 disabled:opacity-30 hover:bg-floof-yellow"
          >
            <ArrowDown className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              const next = !isActive;
              setIsActive(next);
              onSave({
                heading,
                subheading,
                body_text: bodyText,
                is_active: next,
                ...(key === "brand_story_timeline" ? { config: stages } : {}),
                ...(key === "brand_benefits" ? { config: benefits } : {}),
              });
            }}
            className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-mono text-[10px] font-bold ${
              isActive ? "bg-emerald-100 text-emerald-900" : "bg-slate-200 text-slate-700"
            }`}
          >
            {isActive ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
            {isActive ? "Visible" : "Hidden"}
          </button>
        </div>

        <button
          type="button"
          onClick={() =>
            onSave({
              heading,
              subheading,
              body_text: bodyText,
              is_active: isActive,
              ...(key === "brand_story_timeline" ? { config: stages } : {}),
              ...(key === "brand_benefits" ? { config: benefits } : {}),
            })
          }
          className="floof-btn-primary py-1.5 px-4 text-xs"
        >
          <Save className="h-3.5 w-3.5" /> Save Section
        </button>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <input
          type="text"
          value={heading}
          onChange={(e) => setHeading(e.target.value)}
          placeholder="Heading"
          className="rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2 font-bold"
        />
        <input
          type="text"
          value={subheading}
          onChange={(e) => setSubheading(e.target.value)}
          placeholder="Subheading / Badge"
          className="rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2"
        />
      </div>
      <textarea
        rows={2}
        value={bodyText}
        onChange={(e) => setBodyText(e.target.value)}
        placeholder="Body text (supports **bold**)"
        className="w-full rounded-xl border border-floof-brown bg-floof-ivory p-2.5"
      />

      {/* Interactive Timeline Visual Editor */}
      {key === "brand_story_timeline" && (
        <div className="mt-3 space-y-2.5 border-t border-dashed border-floof-brown/25 pt-3">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] font-black uppercase text-floof-red">
              Timeline Acts / Stages ({stages.length})
            </span>
            <button
              type="button"
              onClick={() =>
                setStages((prev) => [
                  ...prev,
                  {
                    id: `act-${prev.length + 1}`,
                    stepNumber: `ACT 0${prev.length + 1}`,
                    label: "NEW STAGE",
                    title: "Stage Title",
                    subtitle: "Subtitle",
                    description: "",
                    imageUrl: "/images/floof/lifestyle/vanilla-cloud-pancake-delight-10.png",
                    highlights: [],
                  },
                ])
              }
              className="floof-btn-secondary py-1 px-3 text-[11px]"
            >
              <Plus className="h-3 w-3" /> Add Stage
            </button>
          </div>
          {stages.map((st, sIdx) => (
            <div key={sIdx} className="rounded-2xl border border-floof-brown/30 bg-floof-ivory p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-black uppercase text-floof-plum">
                  Stage {sIdx + 1}
                </span>
                <button
                  type="button"
                  aria-label={`Remove timeline stage ${sIdx + 1}`}
                  onClick={() => setStages((prev) => prev.filter((_, i) => i !== sIdx))}
                  className="text-floof-red hover:opacity-75 p-1"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <input
                  type="text"
                  value={st.stepNumber}
                  onChange={(e) =>
                    setStages((prev) =>
                      prev.map((x, i) => (i === sIdx ? { ...x, stepNumber: e.target.value } : x))
                    )
                  }
                  placeholder="ACT 01"
                  className="rounded-lg border border-floof-brown/40 bg-white px-2.5 py-1.5 font-mono font-bold"
                />
                <input
                  type="text"
                  value={st.title}
                  onChange={(e) =>
                    setStages((prev) =>
                      prev.map((x, i) => (i === sIdx ? { ...x, title: e.target.value } : x))
                    )
                  }
                  placeholder="Stage Title"
                  className="rounded-lg border border-floof-brown/40 bg-white px-2.5 py-1.5 font-bold"
                />
                <input
                  type="text"
                  value={st.label}
                  onChange={(e) =>
                    setStages((prev) =>
                      prev.map((x, i) => (i === sIdx ? { ...x, label: e.target.value } : x))
                    )
                  }
                  placeholder="Label"
                  className="rounded-lg border border-floof-brown/40 bg-white px-2.5 py-1.5"
                />
                <input
                  type="text"
                  value={st.imageUrl || ""}
                  onChange={(e) =>
                    setStages((prev) =>
                      prev.map((x, i) => (i === sIdx ? { ...x, imageUrl: e.target.value } : x))
                    )
                  }
                  placeholder="Image URL"
                  className="rounded-lg border border-floof-brown/40 bg-white px-2.5 py-1.5 font-mono"
                />
                <textarea
                  rows={2}
                  value={st.description}
                  onChange={(e) =>
                    setStages((prev) =>
                      prev.map((x, i) => (i === sIdx ? { ...x, description: e.target.value } : x))
                    )
                  }
                  placeholder="Stage Description"
                  className="sm:col-span-2 rounded-lg border border-floof-brown/40 bg-white p-2"
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Brand Benefits Cards Editor */}
      {key === "brand_benefits" && (
        <div className="mt-3 space-y-2.5 border-t border-dashed border-floof-brown/25 pt-3">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[11px] font-black uppercase text-floof-red">
              Numbered Benefit Cards ({benefits.length})
            </span>
            <button
              type="button"
              onClick={() =>
                setBenefits((prev) => [
                  ...prev,
                  {
                    number: `0${prev.length + 1}`,
                    title: "NEW BENEFIT",
                    description: "",
                    accentColor: "#F8C324",
                  },
                ])
              }
              className="floof-btn-secondary py-1 px-3 text-[11px]"
            >
              <Plus className="h-3 w-3" /> Add Card
            </button>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {benefits.map((b, bIdx) => (
              <div key={bIdx} className="rounded-2xl border border-floof-brown/30 bg-floof-ivory p-3 space-y-1.5">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={b.number}
                    onChange={(e) =>
                      setBenefits((prev) =>
                        prev.map((x, i) => (i === bIdx ? { ...x, number: e.target.value } : x))
                      )
                    }
                    className="w-16 rounded-lg border border-floof-brown/40 bg-white px-2 py-1 font-mono font-black"
                  />
                  <input
                    type="text"
                    value={b.title}
                    onChange={(e) =>
                      setBenefits((prev) =>
                        prev.map((x, i) => (i === bIdx ? { ...x, title: e.target.value } : x))
                      )
                    }
                    className="flex-1 rounded-lg border border-floof-brown/40 bg-white px-2 py-1 font-bold"
                  />
                  <button
                    type="button"
                    aria-label={`Remove benefit card ${bIdx + 1}`}
                    onClick={() => setBenefits((prev) => prev.filter((_, i) => i !== bIdx))}
                    className="text-floof-red hover:opacity-75 p-1"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={b.description}
                  onChange={(e) =>
                    setBenefits((prev) =>
                      prev.map((x, i) => (i === bIdx ? { ...x, description: e.target.value } : x))
                    )
                  }
                  className="w-full rounded-lg border border-floof-brown/40 bg-white p-2"
                />
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
