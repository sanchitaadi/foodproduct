"use client";

import React, { useEffect, useState } from "react";
import { FolderTree, Plus, Save } from "lucide-react";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import { floofApi, resolveAssetUrl } from "@/lib/api";
import { useToast } from "@/hooks/useToast";

type CatRow = Awaited<ReturnType<typeof floofApi.adminCategories>>["categories"][number];

export default function AdminCategoriesPage() {
  const { token } = useAdminAuth();
  const { addToast } = useToast();
  const [categories, setCategories] = useState<CatRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Partial<CatRow> | null>(null);

  const load = () => {
    if (!token) return;
    floofApi
      .adminCategories(token)
      .then((res) => {
        setCategories(res.categories);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !editing) return;
    try {
      await floofApi.adminSaveCategory(editing.id ?? null, editing, token);
      addToast("Category saved", editing.name || "", "success");
      setEditing(null);
      load();
    } catch (err) {
      addToast("Save failed", err instanceof Error ? err.message : "Error", "warning");
    }
  };

  if (loading) return <div className="py-10 font-mono text-sm">Loading categories...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl text-floof-plum">Product Categories</h1>
          <p className="text-xs font-semibold text-floof-brown/75">
            Four official Primova Foods lines across all 28 products.
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            setEditing({
              name: "",
              slug: "",
              tagline: "",
              description: "",
              hero_image: "",
              promo_title: "",
              promo_copy: "",
              display_order: categories.length + 1,
              is_active: 1,
            })
          }
          className="floof-btn-primary py-2.5 px-5 text-xs"
        >
          <Plus className="h-4 w-4" /> Add Category
        </button>
      </div>

      {editing && (
        <form
          onSubmit={handleSave}
          className="rounded-3xl border-2 border-floof-brown bg-white p-6 shadow-retro space-y-4"
        >
          <h2 className="font-display text-xl text-floof-plum">
            {editing.id ? `Edit Category: ${editing.name}` : "Create Category"}
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block font-mono text-[11px] font-black uppercase mb-1">Name *</label>
              <input
                type="text"
                required
                value={editing.name || ""}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3 py-2 text-sm font-bold"
              />
            </div>
            <div>
              <label className="block font-mono text-[11px] font-black uppercase mb-1">Slug *</label>
              <input
                type="text"
                required
                value={editing.slug || ""}
                onChange={(e) => setEditing({ ...editing, slug: e.target.value })}
                className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3 py-2 font-mono text-sm font-bold"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-mono text-[11px] font-black uppercase mb-1">Tagline</label>
              <input
                type="text"
                value={editing.tagline || ""}
                onChange={(e) => setEditing({ ...editing, tagline: e.target.value })}
                className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3 py-2 text-sm font-semibold"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-mono text-[11px] font-black uppercase mb-1">
                Category Description
              </label>
              <textarea
                rows={3}
                value={editing.description || ""}
                onChange={(e) => setEditing({ ...editing, description: e.target.value })}
                className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory p-3 text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block font-mono text-[11px] font-black uppercase mb-1">
                Hero Image URL
              </label>
              <input
                type="text"
                value={editing.hero_image || ""}
                onChange={(e) => setEditing({ ...editing, hero_image: e.target.value })}
                className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3 py-2 font-mono text-xs"
              />
            </div>
            <div>
              <label className="block font-mono text-[11px] font-black uppercase mb-1">
                Promo Strip Title
              </label>
              <input
                type="text"
                value={editing.promo_title || ""}
                onChange={(e) => setEditing({ ...editing, promo_title: e.target.value })}
                className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3 py-2 text-sm font-semibold"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-mono text-[11px] font-black uppercase mb-1">
                Promo Strip Copy
              </label>
              <input
                type="text"
                value={editing.promo_copy || ""}
                onChange={(e) => setEditing({ ...editing, promo_copy: e.target.value })}
                className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3 py-2 text-sm font-semibold"
              />
            </div>
            <div>
              <label className="block font-mono text-[11px] font-black uppercase mb-1">
                Display Order
              </label>
              <input
                type="number"
                value={editing.display_order ?? 1}
                onChange={(e) => setEditing({ ...editing, display_order: Number(e.target.value) })}
                className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3 py-2 font-mono text-sm font-bold"
              />
            </div>
            <div className="flex items-center pt-5">
              <label className="inline-flex items-center gap-2 text-xs font-bold">
                <input
                  type="checkbox"
                  checked={Boolean(editing.is_active ?? 1)}
                  onChange={(e) => setEditing({ ...editing, is_active: e.target.checked ? 1 : 0 })}
                />
                Active on Storefront
              </label>
            </div>
          </div>

          <div className="flex gap-2 justify-end">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="floof-btn-secondary py-2 px-4 text-xs"
            >
              Cancel
            </button>
            <button type="submit" className="floof-btn-primary py-2 px-5 text-xs">
              <Save className="h-4 w-4" /> Save Category
            </button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {categories.map((cat) => (
          <div
            key={cat.id}
            className="rounded-3xl border-2 border-floof-brown bg-white p-5 shadow-retro-sm flex gap-4 justify-between"
          >
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2">
                <FolderTree className="h-4 w-4 text-floof-red shrink-0" />
                <h2 className="font-display text-xl text-floof-plum truncate">{cat.name}</h2>
              </div>
              <p className="font-mono text-xs text-floof-blue">/category/{cat.slug}</p>
              <p className="text-xs font-semibold text-floof-brown/80 line-clamp-2">
                {cat.tagline || cat.description}
              </p>
              <p className="font-mono text-[11px] font-bold text-floof-brown/65">
                {cat.product_count} products • Order #{cat.display_order}
              </p>
              <button
                type="button"
                onClick={() => setEditing(cat)}
                className="mt-2 inline-block font-mono text-xs font-black text-floof-red hover:underline"
              >
                Edit Category →
              </button>
            </div>
            {cat.hero_image && (
              <img
                src={resolveAssetUrl(cat.hero_image)}
                alt={cat.name}
                className="h-20 w-20 shrink-0 rounded-xl border border-floof-brown/20 object-contain bg-floof-ivory p-1"
              />
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
