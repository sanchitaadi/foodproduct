export function formatPricePaise(paise?: number | null): string {
  if (paise === null || paise === undefined) {
    return "MRP Pending Final Label";
  }
  const rupees = paise / 100;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: rupees % 1 === 0 ? 0 : 2,
  }).format(rupees);
}

export function calculateDiscountPercent(mrpPaise?: number | null, pricePaise?: number | null): number | null {
  if (!mrpPaise || !pricePaise || mrpPaise <= pricePaise) return null;
  return Math.round(((mrpPaise - pricePaise) / mrpPaise) * 100);
}

export function formatWeight(grams?: number | null): string {
  if (!grams || grams <= 0) return "";
  if (grams >= 1000) {
    return `${(grams / 1000).toFixed(1).replace(/\.0$/, "")} kg`;
  }
  return `${Math.round(grams)} g`;
}

export function formatIndianDate(dateStr?: string | null): string {
  if (!dateStr) return "—";
  const d = new Date(dateStr.replace(" ", "T"));
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function renderBoldCopy(text: string): Array<{ bold: boolean; value: string }> {
  if (!text) return [];
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts
    .filter((p) => p.length > 0)
    .map((part) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return { bold: true, value: part.slice(2, -2) };
      }
      return { bold: false, value: part };
    });
}
