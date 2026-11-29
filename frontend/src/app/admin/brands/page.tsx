"use client";

import React, { useEffect, useState } from "react";
import { Building2, Save } from "lucide-react";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import { floofApi } from "@/lib/api";
import { useToast } from "@/hooks/useToast";

interface BrandRow {
  id: number;
  name: string;
  legal_entity: string;
  tagline: string | null;
  description: string | null;
  is_active: number;
}

export default function AdminBrandsPage() {
  const { token } = useAdminAuth();
  const { addToast } = useToast();
  const [brands, setBrands] = useState<BrandRow[]>([]);
  const [loading, setLoading] = useState(true);

  const load = () => {
    if (!token) return;
    floofApi
      .adminBrands(token)
      .then((res) => {
        setBrands(res.brands as unknown as BrandRow[]);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleSave = async (b: BrandRow) => {
    if (!token) return;
    try {
      await floofApi.adminUpdateBrand(b.id, { ...b }, token);
      addToast("Brand record updated", `${b.name} (${b.legal_entity})`, "success");
      load();
    } catch (err) {
      addToast("Save failed", err instanceof Error ? err.message : "Error", "warning");
    }
  };

  if (loading) return <div className="py-10 font-mono text-sm">Loading brands...</div>;

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display text-3xl text-floof-plum">Brand Architecture</h1>
        <p className="text-xs font-semibold text-floof-brown/75">
          Single unified consumer brand: FLOOF™ by M/s Primova Foods.
        </p>
      </div>

      {brands.map((b, idx) => (
        <div
          key={b.id}
          className="rounded-3xl border-2 border-floof-brown bg-white p-6 shadow-retro-sm space-y-4"
        >
          <div className="flex items-center gap-2 text-floof-plum">
            <Building2 className="h-5 w-5 text-floof-red" />
            <h2 className="font-display text-2xl">{b.name}</h2>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block font-mono text-[11px] font-black uppercase mb-1">
                Consumer Brand Name (use ™)
              </label>
              <input
                type="text"
                value={b.name}
                onChange={(e) =>
                  setBrands((prev) =>
                    prev.map((x, i) => (i === idx ? { ...x, name: e.target.value } : x))
                  )
                }
                className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3 py-2 text-sm font-bold"
              />
            </div>

            <div>
              <label className="block font-mono text-[11px] font-black uppercase mb-1">
                Legal Entity
              </label>
              <input
                type="text"
                value={b.legal_entity}
                onChange={(e) =>
                  setBrands((prev) =>
                    prev.map((x, i) => (i === idx ? { ...x, legal_entity: e.target.value } : x))
                  )
                }
                className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3 py-2 text-sm font-bold"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-mono text-[11px] font-black uppercase mb-1">
                Tagline
              </label>
              <input
                type="text"
                value={b.tagline || ""}
                onChange={(e) =>
                  setBrands((prev) =>
                    prev.map((x, i) => (i === idx ? { ...x, tagline: e.target.value } : x))
                  )
                }
                className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3 py-2 text-sm font-semibold"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-mono text-[11px] font-black uppercase mb-1">
                Brand Description
              </label>
              <textarea
                rows={3}
                value={b.description || ""}
                onChange={(e) =>
                  setBrands((prev) =>
                    prev.map((x, i) => (i === idx ? { ...x, description: e.target.value } : x))
                  )
                }
                className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory p-3 text-sm font-semibold"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => handleSave(b)}
            className="floof-btn-primary py-2.5 px-5 text-xs"
          >
            <Save className="h-4 w-4" /> Save Brand Record
          </button>
        </div>
      ))}
    </div>
  );
}
