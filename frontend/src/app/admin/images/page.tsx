"use client";

import React, { useEffect, useState } from "react";
import { Check, Image as ImageIcon, Trash2, Upload, X } from "lucide-react";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import { floofApi, resolveAssetUrl } from "@/lib/api";
import { useToast } from "@/hooks/useToast";
import type { Product } from "@/types/floof";

type ImgRow = Awaited<ReturnType<typeof floofApi.adminImages>>["images"][number];

export default function AdminImagesPage() {
  const { token } = useAdminAuth();
  const { addToast } = useToast();

  const [images, setImages] = useState<ImgRow[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [filterStatus, setFilterStatus] = useState<"all" | "pending_review" | "approved" | "rejected">("all");
  const [loading, setLoading] = useState(true);

  // Upload state
  const [file, setFile] = useState<File | null>(null);
  const [productId, setProductId] = useState<string>("");
  const [imageRole, setImageRole] = useState<string>("main");
  const [altText, setAltText] = useState("");
  const [uploading, setUploading] = useState(false);

  const load = () => {
    if (!token) return;
    setLoading(true);
    Promise.all([floofApi.adminImages(token), floofApi.adminProducts(token)])
      .then(([imgRes, prodRes]) => {
        setImages(imgRes.images);
        setProducts(prodRes.products);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("image", file);
      if (productId) fd.append("product_id", productId);
      fd.append("image_role", imageRole);
      fd.append("alt_text", altText || file.name);
      await floofApi.adminUploadImage(fd, token);
      addToast("Image uploaded", file.name, "success");
      setFile(null);
      setAltText("");
      load();
    } catch (err) {
      addToast("Upload failed", err instanceof Error ? err.message : "Error", "warning");
    } finally {
      setUploading(false);
    }
  };

  const handleUpdate = async (
    id: number,
    patch: { productId?: number | null; imageRole?: string; reviewStatus?: string; reviewNote?: string }
  ) => {
    if (!token) return;
    try {
      await floofApi.adminUpdateImage(id, patch, token);
      addToast("Image mapping updated", undefined, "success");
      load();
    } catch (err) {
      addToast("Update failed", err instanceof Error ? err.message : "Error", "warning");
    }
  };

  const handleDelete = async (id: number) => {
    if (!token) return;
    try {
      await floofApi.adminDeleteImage(id, token);
      addToast("Image removed", undefined, "info");
      load();
    } catch (err) {
      addToast("Delete failed", err instanceof Error ? err.message : "Error", "warning");
    }
  };

  const visible = images.filter((im) => filterStatus === "all" || im.review_status === filterStatus);
  const pendingCount = images.filter((i) => i.review_status === "pending_review").length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl text-floof-plum">
          Product Images &amp; Review Queue ({images.length})
        </h1>
        <p className="text-xs font-semibold text-floof-brown/75">
          All client-supplied PNGs are indexed. Earlier alternate packaging renders start in Pending
          Review until reassigned or approved.
        </p>
      </div>

      {/* Upload Form */}
      <form
        onSubmit={handleUpload}
        className="rounded-3xl border-2 border-floof-brown bg-white p-5 shadow-retro-sm grid grid-cols-1 gap-3 md:grid-cols-12 items-end"
      >
        <div className="md:col-span-4">
          <label className="block font-mono text-[10px] font-black uppercase mb-1">
            Upload Product Image (PNG/JPG/WEBP) *
          </label>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            required
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="w-full rounded-xl border border-floof-brown/40 bg-floof-ivory p-2 text-xs"
          />
        </div>
        <div className="md:col-span-3">
          <label className="block font-mono text-[10px] font-black uppercase mb-1">
            Assign to Product
          </label>
          <select
            value={productId}
            onChange={(e) => setProductId(e.target.value)}
            className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3 py-2 text-xs font-bold"
          >
            <option value="">Unassigned</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} ({p.plainName})
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <label className="block font-mono text-[10px] font-black uppercase mb-1">Role</label>
          <select
            value={imageRole}
            onChange={(e) => setImageRole(e.target.value)}
            className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3 py-2 text-xs font-bold"
          >
            <option value="main">main</option>
            <option value="gallery">gallery</option>
            <option value="lifestyle">lifestyle</option>
            <option value="packaging">packaging</option>
            <option value="label">label</option>
            <option value="campaign">campaign</option>
          </select>
        </div>
        <div className="md:col-span-3 flex gap-2">
          <input
            type="text"
            value={altText}
            onChange={(e) => setAltText(e.target.value)}
            placeholder="Alt description"
            className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3 py-2 text-xs font-semibold"
          />
          <button
            type="submit"
            disabled={uploading || !file}
            className="floof-btn-primary py-2 px-4 text-xs shrink-0"
          >
            <Upload className="h-3.5 w-3.5" /> {uploading ? "..." : "Upload"}
          </button>
        </div>
      </form>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {[
          { key: "all", label: `All (${images.length})` },
          { key: "pending_review", label: `Pending Review (${pendingCount})` },
          {
            key: "approved",
            label: `Approved (${images.filter((i) => i.review_status === "approved").length})`,
          },
          {
            key: "rejected",
            label: `Rejected (${images.filter((i) => i.review_status === "rejected").length})`,
          },
        ].map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilterStatus(f.key as typeof filterStatus)}
            className={`rounded-full border-2 border-floof-brown px-4 py-1.5 font-mono text-xs font-extrabold ${
              filterStatus === f.key ? "bg-floof-plum text-floof-cream" : "bg-white text-floof-brown"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-8 font-mono text-sm">Loading image archive...</div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visible.map((img) => (
            <div
              key={img.id}
              className="rounded-2xl border-2 border-floof-brown bg-white p-3.5 shadow-retro-sm flex flex-col gap-3"
            >
              <div className="aspect-square overflow-hidden rounded-xl border border-floof-brown/20 bg-floof-ivory p-2 flex items-center justify-center">
                <img
                  src={resolveAssetUrl(img.image_url)}
                  alt={img.alt_text || "Primova Foods asset"}
                  loading="lazy"
                  className="max-h-full max-w-full object-contain"
                />
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] font-black uppercase text-floof-blue">
                    <ImageIcon className="h-3 w-3" /> {img.image_role}
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                      img.review_status === "approved"
                        ? "bg-emerald-100 text-emerald-900"
                        : img.review_status === "rejected"
                          ? "bg-red-100 text-red-900"
                          : "bg-amber-100 text-amber-900"
                    }`}
                  >
                    {img.review_status}
                  </span>
                </div>

                <select
                  aria-label="Assign product"
                  value={img.product_id ?? ""}
                  onChange={(e) =>
                    handleUpdate(img.id, {
                      productId: e.target.value ? Number(e.target.value) : null,
                    })
                  }
                  className="w-full rounded-lg border border-floof-brown/40 bg-floof-ivory px-2 py-1 text-[11px] font-bold"
                >
                  <option value="">Unassigned / General</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.plainName})
                    </option>
                  ))}
                </select>

                {img.review_note && (
                  <p className="text-[11px] text-floof-brown/75 line-clamp-2">{img.review_note}</p>
                )}
              </div>

              <div className="mt-auto flex items-center justify-between gap-1.5 border-t border-floof-brown/10 pt-2">
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleUpdate(img.id, { reviewStatus: "approved" })}
                    title="Approve for storefront"
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-2.5 py-1 font-mono text-[10px] font-bold text-emerald-900 hover:bg-emerald-200"
                  >
                    <Check className="h-3 w-3" /> Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUpdate(img.id, { reviewStatus: "rejected" })}
                    title="Reject asset"
                    className="inline-flex items-center gap-1 rounded-lg bg-amber-100 px-2 py-1 font-mono text-[10px] font-bold text-amber-900 hover:bg-amber-200"
                  >
                    <X className="h-3 w-3" /> Hold
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => handleDelete(img.id)}
                  aria-label="Delete image record"
                  className="text-floof-brown/50 hover:text-floof-red p-1"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
