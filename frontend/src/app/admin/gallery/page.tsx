"use client";

import React, { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Edit3, Plus, Save, Trash2, X } from "lucide-react";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import { floofApi, resolveAssetUrl } from "@/lib/api";
import { useToast } from "@/hooks/useToast";
import type { GalleryItem, Product } from "@/types/floof";

export default function AdminGalleryPage() {
  const { token } = useAdminAuth();
  const { addToast } = useToast();
  const [gallery, setGallery] = useState<GalleryItem[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState("");
  const [categoryTag, setCategoryTag] = useState("lifestyle");
  const [imageUrl, setImageUrl] = useState("");
  const [caption, setCaption] = useState("");
  const [productId, setProductId] = useState("");
  const [editing, setEditing] = useState<GalleryItem | null>(null);

  const load = () => {
    if (!token) return;
    Promise.all([floofApi.adminCms(token), floofApi.adminProducts(token)])
      .then(([cmsRes, prodRes]) => {
        setGallery(cmsRes.gallery);
        setProducts(prodRes.products);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    await floofApi.adminAddGalleryItem(
      {
        title,
        category_tag: categoryTag,
        image_url: imageUrl,
        caption,
        product_id: productId ? Number(productId) : null,
      },
      token
    );
    addToast("Gallery item added", title, "success");
    setTitle("");
    setImageUrl("");
    setCaption("");
    setProductId("");
    load();
  };

  const moveItem = async (idx: number, dir: -1 | 1) => {
    if (!token) return;
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= gallery.length) return;
    const copy = [...gallery];
    const [item] = copy.splice(idx, 1);
    copy.splice(targetIdx, 0, item);
    await floofApi.adminReorderGallery(
      copy.map((g) => g.id),
      token
    );
    addToast("Gallery order updated", undefined, "success");
    load();
  };

  if (loading) return <div className="py-10 font-mono text-sm">Loading lifestyle gallery...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-floof-plum">
          Horizontal Lifestyle Gallery ({gallery.length})
        </h1>
        <p className="text-xs font-semibold text-floof-brown/75">
          Add, edit, replace, link to products, or reorder frames displayed inside the dark
          filmstrip gallery &amp; fullscreen lightbox.
        </p>
      </div>

      {/* Add Form */}
      <form
        onSubmit={handleAdd}
        className="rounded-3xl border-2 border-floof-brown bg-white p-5 shadow-retro-sm grid grid-cols-1 gap-3 sm:grid-cols-12 items-end text-xs"
      >
        <div className="sm:col-span-3">
          <label className="block font-mono text-[10px] font-black uppercase mb-1">Title *</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2 font-bold"
          />
        </div>
        <div className="sm:col-span-3">
          <label className="block font-mono text-[10px] font-black uppercase mb-1">
            Image Path / URL *
          </label>
          <input
            type="text"
            required
            placeholder="/images/floof/lifestyle/..."
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            className="w-full rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2 font-mono"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block font-mono text-[10px] font-black uppercase mb-1">Caption</label>
          <input
            type="text"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            className="w-full rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2"
          />
        </div>
        <div className="sm:col-span-2">
          <label className="block font-mono text-[10px] font-black uppercase mb-1">Product Link</label>
          <select
            value={productId}
            onChange={(e) => setProductId(e.target.value)}
            className="w-full rounded-xl border border-floof-brown bg-floof-ivory px-2 py-2 font-bold"
          >
            <option value="">None</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2 flex gap-2">
          <select
            value={categoryTag}
            onChange={(e) => setCategoryTag(e.target.value)}
            className="rounded-xl border border-floof-brown bg-floof-ivory px-2 py-2 font-bold"
          >
            <option value="lifestyle">lifestyle</option>
            <option value="campaign">campaign</option>
            <option value="packaging">packaging</option>
          </select>
          <button type="submit" className="floof-btn-primary py-2 px-4 text-xs shrink-0">
            <Plus className="h-4 w-4 shrink-0" /> Add
          </button>
        </div>
      </form>

      {/* Edit Modal */}
      {editing && (
        <div className="rounded-3xl border-2 border-floof-plum bg-white p-5 shadow-retro space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl text-floof-plum">Edit Frame: {editing.title}</h2>
            <button type="button" onClick={() => setEditing(null)}>
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={editing.title || ""}
              onChange={(e) => setEditing({ ...editing, title: e.target.value })}
              placeholder="Title"
              className="rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2 font-bold"
            />
            <input
              type="text"
              value={editing.image_url}
              onChange={(e) => setEditing({ ...editing, image_url: e.target.value })}
              placeholder="Image URL"
              className="rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2 font-mono"
            />
            <input
              type="text"
              value={editing.caption || ""}
              onChange={(e) => setEditing({ ...editing, caption: e.target.value })}
              placeholder="Caption"
              className="rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2"
            />
            <select
              value={editing.product_id ?? ""}
              onChange={(e) =>
                setEditing({
                  ...editing,
                  product_id: e.target.value ? Number(e.target.value) : null,
                })
              }
              className="rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2 font-bold"
            >
              <option value="">No product link</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <select
              value={editing.category_tag || "lifestyle"}
              onChange={(e) => setEditing({ ...editing, category_tag: e.target.value })}
              className="rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2 font-bold"
            >
              <option value="lifestyle">lifestyle</option>
              <option value="campaign">campaign</option>
              <option value="packaging">packaging</option>
            </select>
            <label className="inline-flex items-center gap-2 font-bold px-2">
              <input
                type="checkbox"
                checked={Boolean(editing.is_active ?? 1)}
                onChange={(e) => setEditing({ ...editing, is_active: e.target.checked ? 1 : 0 })}
              />
              Visible on Storefront
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={async () => {
                if (!token) return;
                try {
                  await floofApi.adminUpdateGalleryItem(
                    editing.id,
                    {
                      title: editing.title,
                      image_url: editing.image_url,
                      caption: editing.caption,
                      product_id: editing.product_id,
                      category_tag: editing.category_tag,
                      is_active: editing.is_active,
                    },
                    token
                  );
                  addToast("Gallery item updated", editing.title || "", "success");
                  setEditing(null);
                  load();
                } catch (err) {
                  addToast("Save failed", err instanceof Error ? err.message : "Error", "warning");
                }
              }}
              className="floof-btn-primary py-2 px-5 text-xs"
            >
              <Save className="h-3.5 w-3.5" /> Save Frame
            </button>
          </div>
        </div>
      )}

      {/* Gallery Grid */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {gallery.map((g, idx) => (
          <div
            key={g.id}
            className="rounded-2xl border-2 border-floof-brown bg-white p-3 shadow-retro-sm flex flex-col gap-2 text-xs"
          >
            <img
              src={resolveAssetUrl(g.image_url)}
              alt={g.caption || g.title || "Gallery shot"}
              className="aspect-square w-full rounded-xl object-cover border border-floof-brown/20"
            />
            <p className="font-bold text-floof-plum truncate">{g.title || g.caption}</p>
            <div className="mt-auto flex items-center justify-between pt-1">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveItem(idx, -1)}
                  className="p-1 border rounded disabled:opacity-30"
                >
                  <ArrowUp className="h-3 w-3" />
                </button>
                <button
                  type="button"
                  disabled={idx === gallery.length - 1}
                  onClick={() => moveItem(idx, 1)}
                  className="p-1 border rounded disabled:opacity-30"
                >
                  <ArrowDown className="h-3 w-3" />
                </button>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setEditing(g)}
                  className="text-floof-blue hover:text-floof-plum p-1"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    if (!token) return;
                    try {
                      await floofApi.adminDeleteGalleryItem(g.id, token);
                      addToast("Gallery image removed", undefined, "info");
                      load();
                    } catch (err) {
                      addToast("Remove failed", err instanceof Error ? err.message : "Error", "warning");
                    }
                  }}
                  className="text-floof-brown/50 hover:text-floof-red p-1"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
