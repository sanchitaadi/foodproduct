"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Archive,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  PackagePlus,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import { floofApi } from "@/lib/api";
import { formatPricePaise } from "@/lib/formatters";
import { FloofProductVisual } from "@/components/floof/FloofPackArtwork";
import { useToast } from "@/hooks/useToast";
import type { Product } from "@/types/floof";

type ReviewTab = "all" | "published" | "draft" | "unpriced" | "compliance_pending" | "archived";

export default function AdminProductsPage() {
  const { token } = useAdminAuth();
  const { addToast } = useToast();

  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Array<{ id: number; name: string; slug: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<ReviewTab>("all");
  const [search, setSearch] = useState("");

  // Active modals
  const [productModal, setProductModal] = useState<{
    mode: "create" | "edit";
    id?: number;
    name: string;
    plainName: string;
    categoryId: number;
    tagline: string;
    descriptionText: string;
    howToMakeTitle: string;
    howStepsText: string;
    howToMakeNote: string;
    adultServingNote: string;
    keyFactsSummary: string;
    pairings: string;
    allergenSummary: string;
    nameStatus: "approved" | "proposed";
    publishStatus: "published" | "draft" | "archived";
    seasonalEdition: string;
    isFeatured: boolean;
    isBestseller: boolean;
    isNewArrival: boolean;
    isProductOfWeek: boolean;
    packSizeLabel: string;
    priceRupees: string;
    mrpRupees: string;
    initialStock: string;
  } | null>(null);

  const [variantsModalProduct, setVariantsModalProduct] = useState<Product | null>(null);
  const [newVariantForm, setNewVariantForm] = useState({
    title: "",
    packSizeLabel: "",
    weightGrams: "150",
    priceRupees: "",
    mrpRupees: "",
    stockOnHand: "0",
    isEditionVariant: false,
    editionBadge: "",
    editionDescription: "",
  });

  const [complianceModalProduct, setComplianceModalProduct] = useState<Product | null>(null);
  const [compState, setCompState] = useState({
    ingredientsText: "",
    allergenDeclaration: "",
    ingStatus: "pending_final_label",
    servingSize: "",
    energyKcal: "",
    proteinG: "",
    carbohydrateG: "",
    totalSugarsG: "",
    addedSugarsG: "",
    totalFatG: "",
    sodiumMg: "",
    nutStatus: "pending_final_label",
    netQuantity: "",
    mrpInclusiveTaxes: "",
    unitSalePrice: "",
    manufacturerName: "",
    manufacturerAddress: "",
    packerDetails: "",
    consumerCareDetails: "",
    countryOfOrigin: "India",
    vegetarianSymbol: true,
    fssaiLicenceNo: "",
    fssaiLogoVerified: false,
    labelStatus: "pending_final_label",
  });

  const load = () => {
    if (!token) return;
    setLoading(true);
    Promise.all([floofApi.adminProducts(token), floofApi.adminCategories(token)])
      .then(([pRes, cRes]) => {
        setProducts(pRes.products);
        setCategories(cRes.categories);
        setLoading(false);
        if (variantsModalProduct) {
          const updated = pRes.products.find((x) => x.id === variantsModalProduct.id) || null;
          setVariantsModalProduct(updated);
        }
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setProductModal(null);
        setVariantsModalProduct(null);
        setComplianceModalProduct(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const counts = useMemo(
    () => ({
      all: products.length,
      published: products.filter((p) => p.publishStatus === "published").length,
      draft: products.filter((p) => p.publishStatus === "draft").length,
      unpriced: products.filter((p) => !p.pricing.isPriced).length,
      compliance_pending: products.filter((p) => p.labelInfo.verificationStatus !== "verified")
        .length,
      archived: products.filter((p) => p.publishStatus === "archived").length,
    }),
    [products]
  );

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (tab === "published" && p.publishStatus !== "published") return false;
      if (tab === "draft" && p.publishStatus !== "draft") return false;
      if (tab === "archived" && p.publishStatus !== "archived") return false;
      if (tab === "unpriced" && p.pricing.isPriced) return false;
      if (tab === "compliance_pending" && p.labelInfo.verificationStatus === "verified") return false;
      if (q) {
        const hay = `${p.name} ${p.plainName} ${p.category.name} ${p.skuPrefix}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [products, tab, search]);

  const openEditModal = (p: Product) => {
    setProductModal({
      mode: "edit",
      id: p.id,
      name: p.name,
      plainName: p.plainName,
      categoryId: p.category.id,
      tagline: p.tagline || "",
      descriptionText: p.descriptionParagraphs.join("\n\n"),
      howToMakeTitle: p.howToMakeTitle || "How to make",
      howStepsText: p.howToMakeSteps.join("\n"),
      howToMakeNote: p.howToMakeNote || "",
      adultServingNote: p.adultServingNote || "",
      keyFactsSummary: p.keyFactsSummary || "",
      pairings: p.pairings || "",
      allergenSummary: p.allergenSummary || "",
      nameStatus: p.nameStatus,
      publishStatus: p.publishStatus,
      seasonalEdition: p.seasonalEdition || "",
      isFeatured: p.isFeatured,
      isBestseller: p.isBestseller,
      isNewArrival: p.isNewArrival,
      isProductOfWeek: p.isProductOfWeek,
      packSizeLabel: p.variants[0]?.packSizeLabel || "",
      priceRupees: "",
      mrpRupees: "",
      initialStock: "0",
    });
  };

  const openComplianceModal = (p: Product) => {
    setComplianceModalProduct(p);
    setCompState({
      ingredientsText: p.ingredients.ingredientsText || "",
      allergenDeclaration: p.ingredients.allergenDeclaration || "",
      ingStatus: p.ingredients.verificationStatus,
      servingSize: p.nutrition.servingSize || "",
      energyKcal: p.nutrition.energyKcal || "",
      proteinG: p.nutrition.proteinG || "",
      carbohydrateG: p.nutrition.carbohydrateG || "",
      totalSugarsG: p.nutrition.totalSugarsG || "",
      addedSugarsG: p.nutrition.addedSugarsG || "",
      totalFatG: p.nutrition.totalFatG || "",
      sodiumMg: p.nutrition.sodiumMg || "",
      nutStatus: p.nutrition.verificationStatus,
      netQuantity: p.labelInfo.netQuantity || "",
      mrpInclusiveTaxes: p.labelInfo.mrpInclusiveTaxes || "",
      unitSalePrice: p.labelInfo.unitSalePrice || "",
      manufacturerName: p.labelInfo.manufacturerName || "",
      manufacturerAddress: p.labelInfo.manufacturerAddress || "",
      packerDetails: p.labelInfo.packerDetails || "",
      consumerCareDetails: p.labelInfo.consumerCareDetails || "",
      countryOfOrigin: p.labelInfo.countryOfOrigin || "India",
      vegetarianSymbol: p.labelInfo.vegetarianSymbol,
      fssaiLicenceNo: p.labelInfo.fssaiLicenceNo || "",
      fssaiLogoVerified: p.labelInfo.fssaiLogoVerified,
      labelStatus: p.labelInfo.verificationStatus,
    });
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !productModal) return;
    const payload: Record<string, unknown> = {
      name: productModal.name,
      plainName: productModal.plainName,
      categoryId: productModal.categoryId,
      tagline: productModal.tagline,
      descriptionParagraphs: productModal.descriptionText
        .split(/\n\s*\n/)
        .map((s) => s.trim())
        .filter(Boolean),
      howToMakeTitle: productModal.howToMakeTitle,
      howToMakeSteps: productModal.howStepsText
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      howToMakeNote: productModal.howToMakeNote || null,
      adultServingNote: productModal.adultServingNote || null,
      keyFactsSummary: productModal.keyFactsSummary || null,
      pairings: productModal.pairings || null,
      allergenSummary: productModal.allergenSummary || null,
      nameStatus: productModal.nameStatus,
      publishStatus: productModal.publishStatus,
      seasonalEdition: productModal.seasonalEdition || null,
      isFeatured: productModal.isFeatured,
      isBestseller: productModal.isBestseller,
      isNewArrival: productModal.isNewArrival,
      isProductOfWeek: productModal.isProductOfWeek,
    };

    try {
      if (productModal.mode === "create") {
        payload.packSizeLabel = productModal.packSizeLabel || "150 g pouch";
        payload.pricePaise = productModal.priceRupees
          ? Math.round(Number(productModal.priceRupees) * 100)
          : null;
        payload.mrpPaise = productModal.mrpRupees
          ? Math.round(Number(productModal.mrpRupees) * 100)
          : null;
        payload.initialStock = Number(productModal.initialStock || 0);
        await floofApi.adminCreateProduct(payload, token);
        addToast("Product created", productModal.name, "success");
      } else if (productModal.id) {
        await floofApi.adminUpdateProduct(productModal.id, payload, token);
        addToast("Product updated", productModal.name, "success");
      }
      setProductModal(null);
      load();
    } catch (err) {
      addToast("Save failed", err instanceof Error ? err.message : "Error", "warning");
    }
  };

  const handleSaveVariantPrice = async (
    variantId: number,
    priceRupees: string,
    mrpRupees: string,
    packSizeLabel: string
  ) => {
    if (!token) return;
    try {
      await floofApi.adminUpdateVariant(
        variantId,
        {
          packSizeLabel,
          pricePaise: priceRupees.trim() === "" ? null : Math.round(Number(priceRupees) * 100),
          mrpPaise: mrpRupees.trim() === "" ? null : Math.round(Number(mrpRupees) * 100),
        },
        token
      );
      addToast("Variant pricing updated", packSizeLabel, "success");
      load();
    } catch (err) {
      addToast("Variant error", err instanceof Error ? err.message : "Error", "warning");
    }
  };

  const handleAddVariant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !variantsModalProduct) return;
    try {
      await floofApi.adminAddVariant(
        variantsModalProduct.id,
        {
          title: newVariantForm.title,
          packSizeLabel: newVariantForm.packSizeLabel || newVariantForm.title,
          weightGrams: Number(newVariantForm.weightGrams || 0),
          pricePaise: newVariantForm.priceRupees
            ? Math.round(Number(newVariantForm.priceRupees) * 100)
            : null,
          mrpPaise: newVariantForm.mrpRupees
            ? Math.round(Number(newVariantForm.mrpRupees) * 100)
            : null,
          stockOnHand: Number(newVariantForm.stockOnHand || 0),
          isEditionVariant: newVariantForm.isEditionVariant,
          editionBadge: newVariantForm.editionBadge || null,
          editionDescription: newVariantForm.editionDescription || null,
        },
        token
      );
      addToast("Variant added", newVariantForm.title, "success");
      setNewVariantForm({
        title: "",
        packSizeLabel: "",
        weightGrams: "150",
        priceRupees: "",
        mrpRupees: "",
        stockOnHand: "0",
        isEditionVariant: false,
        editionBadge: "",
        editionDescription: "",
      });
      load();
    } catch (err) {
      addToast("Error adding variant", err instanceof Error ? err.message : "Error", "warning");
    }
  };

  const handleSaveCompliance = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token || !complianceModalProduct) return;
    try {
      await floofApi.adminUpdateCompliance(
        complianceModalProduct.id,
        {
          ingredients: {
            ingredientsText: compState.ingredientsText,
            allergenDeclaration: compState.allergenDeclaration,
            verificationStatus: compState.ingStatus,
          },
          nutrition: {
            servingSize: compState.servingSize,
            energyKcal: compState.energyKcal,
            proteinG: compState.proteinG,
            carbohydrateG: compState.carbohydrateG,
            totalSugarsG: compState.totalSugarsG,
            addedSugarsG: compState.addedSugarsG,
            totalFatG: compState.totalFatG,
            sodiumMg: compState.sodiumMg,
            verificationStatus: compState.nutStatus,
          },
          labelInfo: {
            netQuantity: compState.netQuantity,
            mrpInclusiveTaxes: compState.mrpInclusiveTaxes,
            unitSalePrice: compState.unitSalePrice,
            manufacturerName: compState.manufacturerName,
            manufacturerAddress: compState.manufacturerAddress,
            packerDetails: compState.packerDetails,
            consumerCareDetails: compState.consumerCareDetails,
            countryOfOrigin: compState.countryOfOrigin,
            vegetarianSymbol: compState.vegetarianSymbol,
            fssaiLicenceNo: compState.fssaiLicenceNo,
            fssaiLogoVerified: compState.fssaiLogoVerified,
            verificationStatus: compState.labelStatus,
          },
        },
        token
      );
      addToast("Legal label & compliance saved", complianceModalProduct.name, "success");
      setComplianceModalProduct(null);
      load();
    } catch (err) {
      addToast("Save failed", err instanceof Error ? err.message : "Error", "warning");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl text-floof-plum">
            Products &amp; Catalogue Import Review
          </h1>
          <p className="text-xs font-semibold text-floof-brown/75">
            All 28 client products reconciled cleanly. Draft proposed names (Smoke Show, Dip Trip,
            Slice Spice) &amp; unverified labels stay gated until approved.
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            setProductModal({
              mode: "create",
              name: "",
              plainName: "",
              categoryId: categories[0]?.id || 1,
              tagline: "",
              descriptionText: "",
              howToMakeTitle: "How to make",
              howStepsText: "",
              howToMakeNote: "",
              adultServingNote: "",
              keyFactsSummary: "",
              pairings: "",
              allergenSummary: "",
              nameStatus: "approved",
              publishStatus: "draft",
              seasonalEdition: "",
              isFeatured: false,
              isBestseller: false,
              isNewArrival: false,
              isProductOfWeek: false,
              packSizeLabel: "150 g pouch",
              priceRupees: "",
              mrpRupees: "",
              initialStock: "25",
            })
          }
          className="floof-btn-primary py-2.5 px-5 text-xs"
        >
          <Plus className="h-4 w-4" /> Add Product
        </button>
      </div>

      {/* Filter Tabs & Search */}
      <div className="rounded-3xl border-2 border-floof-brown bg-white p-4 shadow-retro-sm space-y-3">
        <div className="flex flex-wrap gap-2">
          {[
            { key: "all", label: `All (${counts.all})` },
            { key: "published", label: `Published (${counts.published})` },
            { key: "draft", label: `Draft / Proposed Name (${counts.draft})` },
            { key: "unpriced", label: `MRP Pending (${counts.unpriced})` },
            { key: "compliance_pending", label: `Label Unverified (${counts.compliance_pending})` },
            { key: "archived", label: `Archived (${counts.archived})` },
          ].map((t) => (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key as ReviewTab)}
              className={`rounded-full border-2 border-floof-brown px-3.5 py-1 font-mono text-[11px] font-extrabold ${
                tab === t.key ? "bg-floof-plum text-floof-cream" : "bg-floof-ivory text-floof-brown"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-floof-plum" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter by product name, plain food name, SKU, or category..."
            className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory py-2 pl-9 pr-3 text-xs font-semibold"
          />
        </div>
      </div>

      {/* Product Rows */}
      {loading ? (
        <div className="py-10 font-mono text-sm">Loading PRIMOVA Foods catalogue...</div>
      ) : (
        <div className="space-y-3">
          {visible.map((p) => (
            <div
              key={p.id}
              className="rounded-2xl border-2 border-floof-brown bg-white p-4 shadow-retro-sm flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between"
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-floof-brown/30">
                  <FloofProductVisual
                    src={p.primaryImage}
                    alt={p.name}
                    name={p.name}
                    plainName={p.plainName}
                    categorySlug={p.category.slug}
                    productSlug={p.slug}
                  />
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-display text-lg text-floof-plum">{p.name}</h2>
                    <span className="font-mono text-[10px] font-bold uppercase text-floof-blue">
                      {p.category.name}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-black uppercase ${
                        p.publishStatus === "published"
                          ? "bg-emerald-100 text-emerald-900"
                          : p.publishStatus === "draft"
                            ? "bg-amber-100 text-amber-900"
                            : "bg-slate-200 text-slate-700"
                      }`}
                    >
                      {p.publishStatus}
                    </span>
                    {p.nameStatus === "proposed" && (
                      <span className="rounded-full bg-red-100 px-2 py-0.5 font-mono text-[10px] font-black uppercase text-red-900">
                        Proposed Name
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-bold text-floof-brown/80">{p.plainName}</p>
                  <div className="flex flex-wrap gap-3 font-mono text-[11px] text-floof-brown/75">
                    <span>Variants: {p.variants.length}</span>
                    <span>Stock: {p.availability.totalAvailableStock}</span>
                    <span>
                      Price: {formatPricePaise(p.pricing.minPricePaise)}
                    </span>
                    <span>Label: {p.labelInfo.verificationStatus}</span>
                  </div>
                  {p.reconciliationNotes && (
                    <p className="text-[11px] italic text-floof-red">{p.reconciliationNotes}</p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => openEditModal(p)}
                  className="inline-flex items-center gap-1 rounded-xl border-2 border-floof-brown bg-floof-ivory px-3 py-1.5 font-mono text-[11px] font-bold hover:bg-floof-yellow"
                >
                  <Edit3 className="h-3.5 w-3.5" /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => setVariantsModalProduct(p)}
                  className="inline-flex items-center gap-1 rounded-xl border-2 border-floof-brown bg-floof-ivory px-3 py-1.5 font-mono text-[11px] font-bold hover:bg-floof-yellow"
                >
                  <PackagePlus className="h-3.5 w-3.5" /> Price &amp; Variants ({p.variants.length})
                </button>
                <button
                  type="button"
                  onClick={() => openComplianceModal(p)}
                  className="inline-flex items-center gap-1 rounded-xl border-2 border-floof-brown bg-floof-ivory px-3 py-1.5 font-mono text-[11px] font-bold hover:bg-floof-pink/50"
                >
                  <ClipboardCheck className="h-3.5 w-3.5" /> Label &amp; FSSAI
                </button>
                {p.publishStatus !== "archived" ? (
                  <button
                    type="button"
                    onClick={async () => {
                      if (!token) return;
                      try {
                        await floofApi.adminArchiveProduct(p.id, token);
                        addToast("Archived", p.name, "info");
                        load();
                      } catch (err) {
                        addToast("Archive failed", err instanceof Error ? err.message : "Error", "warning");
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-floof-brown/40 px-2.5 py-1.5 font-mono text-[11px] font-bold text-floof-red hover:bg-red-50"
                  >
                    <Archive className="h-3.5 w-3.5" /> Archive
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={async () => {
                      if (!token) return;
                      try {
                        await floofApi.adminUpdateProduct(p.id, { publishStatus: "draft" }, token);
                        addToast("Restored to draft", p.name, "success");
                        load();
                      } catch (err) {
                        addToast("Restore failed", err instanceof Error ? err.message : "Error", "warning");
                      }
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-floof-brown/40 px-2.5 py-1.5 font-mono text-[11px] font-bold text-floof-blue hover:bg-sky-50"
                  >
                    Restore Draft
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal: Create/Edit Product */}
      {productModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <form
            onSubmit={handleSaveProduct}
            className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl border-3 border-floof-brown bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b pb-3">
              <h2 className="font-display text-2xl text-floof-plum">
                {productModal.mode === "create" ? "Create New Product" : `Edit: ${productModal.name}`}
              </h2>
              <button type="button" onClick={() => setProductModal(null)}>
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block font-mono text-[10px] font-black uppercase mb-1">
                  Creative Title *
                </label>
                <input
                  type="text"
                  required
                  value={productModal.name}
                  onChange={(e) => setProductModal({ ...productModal, name: e.target.value })}
                  className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3 py-2 text-sm font-bold"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] font-black uppercase mb-1">
                  Plain Food Product Name *
                </label>
                <input
                  type="text"
                  required
                  value={productModal.plainName}
                  onChange={(e) => setProductModal({ ...productModal, plainName: e.target.value })}
                  className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3 py-2 text-sm font-bold"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] font-black uppercase mb-1">
                  Category *
                </label>
                <select
                  value={productModal.categoryId}
                  onChange={(e) =>
                    setProductModal({ ...productModal, categoryId: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3 py-2 text-sm font-bold"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-mono text-[10px] font-black uppercase mb-1">
                    Publish Status
                  </label>
                  <select
                    value={productModal.publishStatus}
                    onChange={(e) =>
                      setProductModal({
                        ...productModal,
                        publishStatus: e.target.value as "published" | "draft" | "archived",
                      })
                    }
                    className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-2.5 py-2 text-xs font-bold"
                  >
                    <option value="published">published</option>
                    <option value="draft">draft</option>
                    <option value="archived">archived</option>
                  </select>
                </div>
                <div>
                  <label className="block font-mono text-[10px] font-black uppercase mb-1">
                    Name Status
                  </label>
                  <select
                    value={productModal.nameStatus}
                    onChange={(e) =>
                      setProductModal({
                        ...productModal,
                        nameStatus: e.target.value as "approved" | "proposed",
                      })
                    }
                    className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-2.5 py-2 text-xs font-bold"
                  >
                    <option value="approved">approved</option>
                    <option value="proposed">proposed</option>
                  </select>
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className="block font-mono text-[10px] font-black uppercase mb-1">Tagline</label>
                <input
                  type="text"
                  value={productModal.tagline}
                  onChange={(e) => setProductModal({ ...productModal, tagline: e.target.value })}
                  className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3 py-2 text-sm font-semibold"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-mono text-[10px] font-black uppercase mb-1">
                  Description Paragraphs (blank line between paragraphs, **bold** preserved)
                </label>
                <textarea
                  rows={4}
                  value={productModal.descriptionText}
                  onChange={(e) =>
                    setProductModal({ ...productModal, descriptionText: e.target.value })
                  }
                  className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory p-3 text-xs font-medium"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block font-mono text-[10px] font-black uppercase mb-1">
                  How to Make Steps (one step per line)
                </label>
                <textarea
                  rows={3}
                  value={productModal.howStepsText}
                  onChange={(e) =>
                    setProductModal({ ...productModal, howStepsText: e.target.value })
                  }
                  className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory p-3 text-xs font-medium"
                />
              </div>

              <div>
                <label className="block font-mono text-[10px] font-black uppercase mb-1">
                  Seasonal Edition Badge (optional)
                </label>
                <input
                  type="text"
                  value={productModal.seasonalEdition}
                  onChange={(e) =>
                    setProductModal({ ...productModal, seasonalEdition: e.target.value })
                  }
                  placeholder="e.g. Summer Edition"
                  className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3 py-2 text-xs font-semibold"
                />
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-4 text-xs font-bold">
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={productModal.isFeatured}
                    onChange={(e) =>
                      setProductModal({ ...productModal, isFeatured: e.target.checked })
                    }
                  />
                  Featured
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={productModal.isBestseller}
                    onChange={(e) =>
                      setProductModal({ ...productModal, isBestseller: e.target.checked })
                    }
                  />
                  Bestseller
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={productModal.isNewArrival}
                    onChange={(e) =>
                      setProductModal({ ...productModal, isNewArrival: e.target.checked })
                    }
                  />
                  New Arrival
                </label>
                <label className="inline-flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={productModal.isProductOfWeek}
                    onChange={(e) =>
                      setProductModal({ ...productModal, isProductOfWeek: e.target.checked })
                    }
                  />
                  Product of Week
                </label>
              </div>

              {productModal.mode === "create" && (
                <>
                  <div>
                    <label className="block font-mono text-[10px] font-black uppercase mb-1">
                      Default Pack Size Label
                    </label>
                    <input
                      type="text"
                      value={productModal.packSizeLabel}
                      onChange={(e) =>
                        setProductModal({ ...productModal, packSizeLabel: e.target.value })
                      }
                      className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-3 py-2 text-xs font-bold"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block font-mono text-[10px] font-black uppercase mb-1">
                        Price (₹)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={productModal.priceRupees}
                        onChange={(e) =>
                          setProductModal({ ...productModal, priceRupees: e.target.value })
                        }
                        className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-2.5 py-2 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-mono text-[10px] font-black uppercase mb-1">
                        MRP (₹)
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        value={productModal.mrpRupees}
                        onChange={(e) =>
                          setProductModal({ ...productModal, mrpRupees: e.target.value })
                        }
                        className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-2.5 py-2 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block font-mono text-[10px] font-black uppercase mb-1">
                        Stock
                      </label>
                      <input
                        type="number"
                        value={productModal.initialStock}
                        onChange={(e) =>
                          setProductModal({ ...productModal, initialStock: e.target.value })
                        }
                        className="w-full rounded-xl border-2 border-floof-brown bg-floof-ivory px-2.5 py-2 text-xs font-mono"
                      />
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setProductModal(null)}
                className="floof-btn-secondary py-2 px-4 text-xs"
              >
                Cancel
              </button>
              <button type="submit" className="floof-btn-primary py-2 px-6 text-xs">
                Save Product
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Variants & Pricing Manager */}
      {variantsModalProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-3xl border-3 border-floof-brown bg-white p-6 shadow-2xl space-y-5">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h2 className="font-display text-2xl text-floof-plum">
                  Variants &amp; Pricing: {variantsModalProduct.name}
                </h2>
                <p className="text-xs text-floof-brown/75">{variantsModalProduct.plainName}</p>
              </div>
              <button type="button" onClick={() => setVariantsModalProduct(null)}>
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3">
              {variantsModalProduct.variants.map((v) => (
                <VariantRowEditor
                  key={v.id}
                  variant={v}
                  onSave={handleSaveVariantPrice}
                  onDelete={async () => {
                    if (!token) return;
                    try {
                      await floofApi.adminDeleteVariant(v.id, token);
                      addToast("Variant removed", v.title, "info");
                      load();
                    } catch (err) {
                      addToast("Cannot remove variant", err instanceof Error ? err.message : "Error", "warning");
                    }
                  }}
                />
              ))}
            </div>

            <form
              onSubmit={handleAddVariant}
              className="rounded-2xl border-2 border-dashed border-floof-brown/40 bg-floof-ivory p-4 space-y-3"
            >
              <h3 className="font-mono text-xs font-black uppercase text-floof-plum">
                Add New Pack Size / Edition Variant
              </h3>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <input
                  type="text"
                  required
                  placeholder="Variant Title (e.g. Family Tin)"
                  value={newVariantForm.title}
                  onChange={(e) => setNewVariantForm({ ...newVariantForm, title: e.target.value })}
                  className="rounded-xl border border-floof-brown px-3 py-2 text-xs font-bold bg-white"
                />
                <input
                  type="text"
                  required
                  placeholder="Pack Size Label (e.g. 300 g)"
                  value={newVariantForm.packSizeLabel}
                  onChange={(e) =>
                    setNewVariantForm({ ...newVariantForm, packSizeLabel: e.target.value })
                  }
                  className="rounded-xl border border-floof-brown px-3 py-2 text-xs font-bold bg-white"
                />
                <input
                  type="number"
                  placeholder="Selling Price ₹ (blank = pending)"
                  value={newVariantForm.priceRupees}
                  onChange={(e) =>
                    setNewVariantForm({ ...newVariantForm, priceRupees: e.target.value })
                  }
                  className="rounded-xl border border-floof-brown px-3 py-2 text-xs font-mono bg-white"
                />
                <input
                  type="number"
                  placeholder="MRP ₹ (optional)"
                  value={newVariantForm.mrpRupees}
                  onChange={(e) =>
                    setNewVariantForm({ ...newVariantForm, mrpRupees: e.target.value })
                  }
                  className="rounded-xl border border-floof-brown px-3 py-2 text-xs font-mono bg-white"
                />
                <input
                  type="number"
                  placeholder="Initial Stock Qty"
                  value={newVariantForm.stockOnHand}
                  onChange={(e) =>
                    setNewVariantForm({ ...newVariantForm, stockOnHand: e.target.value })
                  }
                  className="rounded-xl border border-floof-brown px-3 py-2 text-xs font-mono bg-white"
                />
                <button type="submit" className="floof-btn-primary py-2 px-4 text-xs">
                  Add Variant
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Compliance & Legal Label Information */}
      {complianceModalProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <form
            onSubmit={handleSaveCompliance}
            className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl border-3 border-floof-brown bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h2 className="font-display text-2xl text-floof-plum">
                  Printed Label &amp; FSSAI Compliance: {complianceModalProduct.name}
                </h2>
                <p className="text-xs text-floof-brown/75">
                  Only enter fields directly from final printed packaging. Mark Verified once QA
                  signed off.
                </p>
              </div>
              <button type="button" onClick={() => setComplianceModalProduct(null)}>
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
              <div>
                <label className="block font-mono text-[10px] font-black uppercase mb-1">
                  Net Quantity
                </label>
                <input
                  type="text"
                  value={compState.netQuantity}
                  onChange={(e) => setCompState({ ...compState, netQuantity: e.target.value })}
                  className="w-full rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2 font-bold"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] font-black uppercase mb-1">
                  FSSAI Licence Number
                </label>
                <input
                  type="text"
                  value={compState.fssaiLicenceNo}
                  onChange={(e) => setCompState({ ...compState, fssaiLicenceNo: e.target.value })}
                  className="w-full rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2 font-mono font-bold"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] font-black uppercase mb-1">
                  MRP Inclusive of Taxes
                </label>
                <input
                  type="text"
                  value={compState.mrpInclusiveTaxes}
                  onChange={(e) =>
                    setCompState({ ...compState, mrpInclusiveTaxes: e.target.value })
                  }
                  className="w-full rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] font-black uppercase mb-1">
                  Unit Sale Price
                </label>
                <input
                  type="text"
                  value={compState.unitSalePrice}
                  onChange={(e) => setCompState({ ...compState, unitSalePrice: e.target.value })}
                  className="w-full rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] font-black uppercase mb-1">
                  Manufacturer Name
                </label>
                <input
                  type="text"
                  value={compState.manufacturerName}
                  onChange={(e) =>
                    setCompState({ ...compState, manufacturerName: e.target.value })
                  }
                  className="w-full rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] font-black uppercase mb-1">
                  Manufacturer Address
                </label>
                <input
                  type="text"
                  value={compState.manufacturerAddress}
                  onChange={(e) =>
                    setCompState({ ...compState, manufacturerAddress: e.target.value })
                  }
                  className="w-full rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-mono text-[10px] font-black uppercase mb-1">
                  Final Ingredients List
                </label>
                <textarea
                  rows={2}
                  value={compState.ingredientsText}
                  onChange={(e) => setCompState({ ...compState, ingredientsText: e.target.value })}
                  className="w-full rounded-xl border border-floof-brown bg-floof-ivory p-2.5"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block font-mono text-[10px] font-black uppercase mb-1">
                  Allergen Declaration
                </label>
                <input
                  type="text"
                  value={compState.allergenDeclaration}
                  onChange={(e) =>
                    setCompState({ ...compState, allergenDeclaration: e.target.value })
                  }
                  className="w-full rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] font-black uppercase mb-1">
                  Energy (kcal / serving)
                </label>
                <input
                  type="text"
                  value={compState.energyKcal}
                  onChange={(e) => setCompState({ ...compState, energyKcal: e.target.value })}
                  className="w-full rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2"
                />
              </div>
              <div>
                <label className="block font-mono text-[10px] font-black uppercase mb-1">
                  Label Verification Status
                </label>
                <select
                  value={compState.labelStatus}
                  onChange={(e) =>
                    setCompState({
                      ...compState,
                      labelStatus: e.target.value,
                      ingStatus: e.target.value,
                      nutStatus: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-floof-brown bg-floof-ivory px-3 py-2 font-bold"
                >
                  <option value="pending_final_label">pending_final_label</option>
                  <option value="verified">verified</option>
                </select>
              </div>
              <div className="sm:col-span-2 flex gap-5 pt-1 font-bold">
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={compState.vegetarianSymbol}
                    onChange={(e) =>
                      setCompState({ ...compState, vegetarianSymbol: e.target.checked })
                    }
                  />
                  Vegetarian Symbol Verified
                </label>
                <label className="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={compState.fssaiLogoVerified}
                    onChange={(e) =>
                      setCompState({ ...compState, fssaiLogoVerified: e.target.checked })
                    }
                  />
                  FSSAI Logo Verified
                </label>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setComplianceModalProduct(null)}
                className="floof-btn-secondary py-2 px-4 text-xs"
              >
                Cancel
              </button>
              <button type="submit" className="floof-btn-primary py-2 px-5 text-xs">
                <CheckCircle2 className="h-4 w-4" /> Save Compliance Info
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function VariantRowEditor({
  variant,
  onSave,
  onDelete,
}: {
  variant: Product["variants"][number];
  onSave: (id: number, priceRupees: string, mrpRupees: string, packSizeLabel: string) => Promise<void>;
  onDelete: () => Promise<void>;
}) {
  const [pack, setPack] = useState(variant.packSizeLabel);
  const [price, setPrice] = useState(
    variant.pricePaise !== null ? String(variant.pricePaise / 100) : ""
  );
  const [mrp, setMrp] = useState(variant.mrpPaise !== null ? String(variant.mrpPaise / 100) : "");

  return (
    <div className="rounded-2xl border-2 border-floof-brown/30 bg-floof-ivory p-3.5 grid grid-cols-1 gap-2 sm:grid-cols-12 items-center text-xs">
      <div className="sm:col-span-3">
        <p className="font-extrabold text-floof-plum">{variant.title}</p>
        <p className="font-mono text-[10px] text-floof-brown/70">
          SKU: {variant.sku} • Stock: {variant.stockOnHand}
        </p>
      </div>
      <div className="sm:col-span-3">
        <input
          type="text"
          value={pack}
          onChange={(e) => setPack(e.target.value)}
          placeholder="Pack size"
          className="w-full rounded-lg border border-floof-brown/50 bg-white px-2.5 py-1.5 font-bold"
        />
      </div>
      <div className="sm:col-span-2">
        <input
          type="number"
          step="0.01"
          value={price}
          onChange={(e) => setPrice(e.target.value)}
          placeholder="Price ₹"
          className="w-full rounded-lg border border-floof-brown/50 bg-white px-2.5 py-1.5 font-mono font-bold"
        />
      </div>
      <div className="sm:col-span-2">
        <input
          type="number"
          step="0.01"
          value={mrp}
          onChange={(e) => setMrp(e.target.value)}
          placeholder="MRP ₹"
          className="w-full rounded-lg border border-floof-brown/50 bg-white px-2.5 py-1.5 font-mono font-bold"
        />
      </div>
      <div className="sm:col-span-2 flex items-center justify-end gap-1.5">
        <button
          type="button"
          onClick={() => onSave(variant.id, price, mrp, pack)}
          className="rounded-lg bg-floof-plum px-3 py-1.5 font-mono text-[10px] font-bold text-floof-cream hover:bg-floof-red"
        >
          Save
        </button>
        <button
          type="button"
          onClick={onDelete}
          aria-label="Remove variant"
          className="p-1.5 text-floof-brown/50 hover:text-floof-red"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
