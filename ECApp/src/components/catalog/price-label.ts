import { useFormatter, useTranslations } from "next-intl";
import type { PriceRange } from "@/config/catalog";

/** "Dưới 3 triệu" / "Under 3M", "3 – 8 triệu"… Usable in server and client components. */
export function usePriceRangeLabel() {
  const t = useTranslations("filters");
  const format = useFormatter();

  const amount = (vnd: number) =>
    vnd % 1_000_000 === 0
      ? t("millions", { value: format.number(vnd / 1_000_000) })
      : format.number(vnd, "vnd");

  return ({ min, max }: PriceRange) => {
    if (min !== undefined && max !== undefined) return t("between", { min: amount(min), max: amount(max) });
    if (max !== undefined) return t("under", { max: amount(max) });
    if (min !== undefined) return t("over", { min: amount(min) });
    return "";
  };
}
