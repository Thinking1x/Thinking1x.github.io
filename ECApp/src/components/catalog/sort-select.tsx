"use client";

import { ChevronDown } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId } from "react";
import { sortOptions, type SortOption } from "@/lib/catalog/types";
import { useCatalogNav } from "./catalog-transition";

export function SortSelect() {
  const t = useTranslations("sort");
  const { query, update } = useCatalogNav();
  const id = useId();
  // "Relevance" only makes sense when there is a search query.
  const options = sortOptions.filter((o) => o !== "relevance" || query.q);

  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className="hidden text-sm text-muted-foreground sm:block">
        {t("label")}
      </label>
      <div className="relative">
        <select
          id={id}
          value={query.sort}
          onChange={(e) => update({ sort: e.target.value as SortOption })}
          aria-label={t("label")}
          className="h-9 appearance-none rounded-md border border-input bg-background py-0 pr-8 pl-3 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40"
        >
          {options.map((option) => (
            <option key={option} value={option}>
              {t(option)}
            </option>
          ))}
        </select>
        <ChevronDown
          className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
      </div>
    </div>
  );
}
