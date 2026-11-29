import React from "react";
import { STATIC_PRODUCT_SLUGS } from "@/data/staticCatalogParams";
import { ProductDetailClientView } from "@/components/floof/ProductDetailClientView";

export function generateStaticParams() {
  return STATIC_PRODUCT_SLUGS.map((slug) => ({ slug }));
}

export default async function ProductSlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <ProductDetailClientView slugFromRoute={slug} />;
}
