import { useFormatter, useTranslations } from "next-intl";
import { cn } from "@/lib/utils";
import { discountPercent } from "@/lib/catalog/query";

type PriceProps = {
  price: number;
  compareAtPrice?: number;
  size?: "sm" | "md" | "lg";
  className?: string;
};

/** Selling price, struck-through original and discount. Works in server and client components. */
export function Price({ price, compareAtPrice, size = "md", className }: PriceProps) {
  const format = useFormatter();
  const t = useTranslations("product");
  const percent = discountPercent({ price, compareAtPrice });

  return (
    <div className={cn("flex flex-wrap items-baseline gap-x-2 gap-y-0.5", className)}>
      <span
        data-price={price}
        className={cn(
          "tabular font-bold tracking-tight",
          percent > 0 ? "text-sale" : "text-foreground",
          size === "sm" && "text-base",
          size === "md" && "text-lg",
          size === "lg" && "text-3xl",
        )}
      >
        {format.number(price, "vnd")}
      </span>
      {percent > 0 && compareAtPrice && (
        <>
          <span className="sr-only">{t("originalPrice")}:</span>
          <s className={cn("tabular text-muted-foreground", size === "lg" ? "text-base" : "text-xs")}>
            {format.number(compareAtPrice, "vnd")}
          </s>
          {size === "lg" && (
            <span className="tabular rounded-sm bg-sale px-1.5 py-0.5 text-xs font-semibold text-white dark:text-background">
              −{percent}%
            </span>
          )}
        </>
      )}
    </div>
  );
}
