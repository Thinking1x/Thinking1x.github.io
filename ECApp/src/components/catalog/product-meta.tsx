import { Star } from "lucide-react";
import { useFormatter, useTranslations } from "next-intl";
import { LOW_STOCK_THRESHOLD } from "@/config/catalog";
import { cn } from "@/lib/utils";

export function StockStatus({ stock, compact = false, className }: { stock: number; compact?: boolean; className?: string }) {
  const t = useTranslations("product");
  const state = stock <= 0 ? "out" : stock <= LOW_STOCK_THRESHOLD ? "low" : "in";

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 text-xs font-medium",
        state === "in" && "text-success",
        state === "low" && "text-brand",
        state === "out" && "text-muted-foreground",
        className,
      )}
    >
      <span
        className={cn(
          "size-1.5 rounded-full",
          state === "in" && "bg-success",
          state === "low" && "bg-brand",
          state === "out" && "bg-muted-foreground",
        )}
        aria-hidden
      />
      {state === "out"
        ? t("outOfStock")
        : state === "low"
          ? t(compact ? "lowStockShort" : "lowStock", { count: stock })
          : t("inStock")}
    </span>
  );
}

/** "1.2k" style counts; Intl's compact notation reads oddly in Vietnamese ("1,2 N"). */
export function useCompactCount() {
  const format = useFormatter();
  return (n: number) =>
    n >= 1000 ? `${format.number(n / 1000, { maximumFractionDigits: 1 })}k` : format.number(n);
}

export function RatingSummary({
  rating,
  reviewCount,
  sold,
  className,
}: {
  rating: number;
  reviewCount?: number;
  sold?: number;
  className?: string;
}) {
  const t = useTranslations("product");
  const format = useFormatter();
  const compact = useCompactCount();
  const value = format.number(rating, { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  return (
    <div className={cn("flex items-center gap-1.5 text-xs text-muted-foreground", className)}>
      <span className="inline-flex items-center gap-0.5 font-medium text-foreground">
        <Star className="size-3.5 fill-amber-400 text-amber-400" aria-hidden />
        <span aria-hidden>{value}</span>
        <span className="sr-only">{t("ratingLabel", { rating: value })}</span>
      </span>
      {reviewCount !== undefined && (
        <span className="tabular">({t("reviews", { count: compact(reviewCount) })})</span>
      )}
      {sold !== undefined && (
        <>
          <span aria-hidden>·</span>
          <span className="tabular">{t("sold", { count: compact(sold) })}</span>
        </>
      )}
    </div>
  );
}
