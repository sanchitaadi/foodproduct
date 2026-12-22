"use client";

import React, { useEffect, useState } from "react";
import { Save, Settings, Upload } from "lucide-react";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import { floofApi, resolveAssetUrl } from "@/lib/api";
import { useToast } from "@/hooks/useToast";

type CmsBundle = Awaited<ReturnType<typeof floofApi.adminCms>>;

export default function AdminSettingsPage() {
  const { token } = useAdminAuth();
  const { addToast } = useToast();
  const [settingsMap, setSettingsMap] = useState<Record<string, string>>({});
  const [rows, setRows] = useState<CmsBundle["settings"]>([]);
  const [zones, setZones] = useState<CmsBundle["shippingZones"]>([]);
  const [loading, setLoading] = useState(true);
  const [uploadingLogo, setUploadingLogo] = useState(false);

  useEffect(() => {
    if (!token) return;
    floofApi
      .adminCms(token)
      .then((res) => {
        setRows(res.settings);
        setZones(res.shippingZones);
        const map: Record<string, string> = {};
        res.settings.forEach((r) => {
          map[r.setting_key] = r.setting_value || "";
        });
        setSettingsMap(map);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [token]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    try {
      await floofApi.adminUpdateSettings({ settings: settingsMap, shippingZones: zones }, token);
      addToast("Store settings saved", undefined, "success");
    } catch (err) {
      addToast("Save failed", err instanceof Error ? err.message : "Could not save settings.", "warning");
    }
  };

  const handleLogoUpload = async (file: File) => {
    if (!token) return;
    setUploadingLogo(true);
    try {
      const fd = new FormData();
      fd.append("image", file);
      fd.append("image_role", "campaign");
      fd.append("alt_text", "PRIMOVA FOODS Custom Logo");
      const res = await floofApi.adminUploadImage(fd, token);
      const url = String(res.image?.image_url || "");
      if (url) {
        setSettingsMap((prev) => ({ ...prev, brand_logo_url: url }));
        addToast("Logo uploaded", "Click Save All Settings to activate.", "success");
      }
    } catch (err) {
      addToast("Upload failed", err instanceof Error ? err.message : "Error", "warning");
    } finally {
      setUploadingLogo(false);
    }
  };

  if (loading) return <div className="py-10 font-mono text-sm">Loading settings...</div>;

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="inline-flex items-center gap-2 font-display text-3xl text-floof-plum">
            <Settings className="h-6 w-6 text-floof-red" /> Branding, Footer, Social &amp; Shipping
          </h1>
          <p className="text-xs font-semibold text-floof-brown/75">
            Controls Brand Logo override, Preloader splash, Footer Legal Details, Social Links,
            Newsletter Copy, Coming Soon Payments, and Shipping Zones.
          </p>
        </div>
        <button type="submit" className="floof-btn-primary py-2.5 px-6 text-xs">
          <Save className="h-4 w-4" /> Save All Settings
        </button>
      </div>

      {/* Logo & Preloader Quick Controls */}
      <section className="rounded-3xl border-2 border-floof-brown bg-white p-6 shadow-retro-sm space-y-4 text-xs">
        <h2 className="font-display text-xl text-floof-plum">Brand Logo &amp; Loading Intro</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 items-center">
          <div>
            <label className="block font-mono text-[10px] font-black uppercase text-floof-brown/75 mb-1">
              Custom Logo Image URL (leave empty to use vector PRIMOVA Foods emblem)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={settingsMap.brand_logo_url ?? ""}
                onChange={(e) =>
                  setSettingsMap((prev) => ({ ...prev, brand_logo_url: e.target.value }))
                }
                className="flex-1 rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2 font-mono"
              />
              <label className="floof-btn-secondary py-2 px-3 text-xs cursor-pointer shrink-0">
                <Upload className="h-3.5 w-3.5" /> {uploadingLogo ? "..." : "Upload"}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleLogoUpload(f);
                  }}
                />
              </label>
            </div>
          </div>
          {settingsMap.brand_logo_url && (
            <div className="rounded-xl border border-floof-brown/30 bg-floof-ivory p-2 inline-flex justify-center">
              <img
                src={resolveAssetUrl(settingsMap.brand_logo_url)}
                alt="Custom logo preview"
                className="h-12 w-auto object-contain"
              />
            </div>
          )}
        </div>
      </section>

      <section className="rounded-3xl border-2 border-floof-brown bg-white p-6 shadow-retro-sm space-y-4">
        <h2 className="font-display text-xl text-floof-plum">
          Footer Legal Details, Social Media &amp; Store Copy
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
          {rows.map((r) => (
            <div key={r.setting_key}>
              <label className="block font-mono text-[10px] font-black uppercase text-floof-brown/75 mb-1">
                {(r.setting_label || r.setting_key).replace(/_/g, " ")} ({r.setting_group})
              </label>
              <input
                type="text"
                value={settingsMap[r.setting_key] ?? ""}
                onChange={(e) =>
                  setSettingsMap((prev) => ({ ...prev, [r.setting_key]: e.target.value }))
                }
                className="w-full rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2 font-semibold"
              />
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-3xl border-2 border-floof-brown bg-white p-6 shadow-retro-sm space-y-4">
        <h2 className="font-display text-xl text-floof-plum">Shipping Zones (INR Paise)</h2>
        <div className="space-y-3 text-xs">
          {zones.map((z, idx) => (
            <div
              key={z.id}
              className="grid grid-cols-1 gap-3 sm:grid-cols-4 rounded-xl border border-floof-brown/25 bg-floof-ivory p-3 items-center"
            >
              <div>
                <p className="font-bold text-floof-plum">{z.zone_name}</p>
                <p className="font-mono text-[10px] text-floof-brown/70">{z.state_name}</p>
              </div>
              <div>
                <label className="block font-mono text-[9px] uppercase">Fee (paise)</label>
                <input
                  type="number"
                  value={z.standard_shipping_paise}
                  onChange={(e) =>
                    setZones((prev) =>
                      prev.map((x, i) =>
                        i === idx ? { ...x, standard_shipping_paise: Number(e.target.value) } : x
                      )
                    )
                  }
                  className="w-full rounded-lg border border-floof-brown/40 bg-white px-2 py-1 font-mono"
                />
              </div>
              <div>
                <label className="block font-mono text-[9px] uppercase">Free Over (paise)</label>
                <input
                  type="number"
                  value={z.free_shipping_threshold_paise}
                  onChange={(e) =>
                    setZones((prev) =>
                      prev.map((x, i) =>
                        i === idx
                          ? { ...x, free_shipping_threshold_paise: Number(e.target.value) }
                          : x
                      )
                    )
                  }
                  className="w-full rounded-lg border border-floof-brown/40 bg-white px-2 py-1 font-mono"
                />
              </div>
              <div>
                <label className="block font-mono text-[9px] uppercase">ETA Label</label>
                <input
                  type="text"
                  value={z.estimated_days_label}
                  onChange={(e) =>
                    setZones((prev) =>
                      prev.map((x, i) =>
                        i === idx ? { ...x, estimated_days_label: e.target.value } : x
                      )
                    )
                  }
                  className="w-full rounded-lg border border-floof-brown/40 bg-white px-2 py-1"
                />
              </div>
            </div>
          ))}
        </div>
      </section>
    </form>
  );
}
