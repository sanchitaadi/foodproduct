import React from "react";
import { STATIC_CATEGORY_SLUGS } from "@/data/staticCatalogParams";
import { CategoryClientView } from "@/components/floof/CategoryClientView";

export function generateStaticParams() {
  return STATIC_CATEGORY_SLUGS.map((slug) => ({ slug }));
}

export default async function CategorySlugPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <CategoryClientView slugFromRoute={slug} />;
}
