"use client";

import { SlidersHorizontal } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import type { PriceRange } from "@/config/catalog";
import type { BrandFacet } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";
import { useCatalogNav } from "./catalog-transition";
import { usePriceRangeLabel } from "./price-label";

type FiltersProps = {
  brands: BrandFacet[];
  presets: PriceRange[];
};

const BRANDS_COLLAPSED = 8;

export function CatalogFilters({ brands, presets }: FiltersProps) {
  const t = useTranslations("filters");
  const { query, update } = useCatalogNav();
  const priceLabel = usePriceRangeLabel();
  const id = useId();
  const [showAllBrands, setShowAllBrands] = useState(false);

  const visibleBrands =
    showAllBrands || brands.length <= BRANDS_COLLAPSED
      ? brands
      : brands.filter((b, i) => i < BRANDS_COLLAPSED || query.brands.includes(b.slug));

  function toggleBrand(slug: string) {
    const next = query.brands.includes(slug)
      ? query.brands.filter((b) => b !== slug)
      : [...query.brands, slug];
    update({ brands: next });
  }

  function applyPrice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const parse = (v: FormDataEntryValue | null) => {
      const n = Number(String(v ?? "").replace(/\D/g, ""));
      return n > 0 ? n : undefined;
    };
    update({ minPrice: parse(data.get("min")), maxPrice: parse(data.get("max")) });
  }

  const presetActive = (p: PriceRange) => p.min === query.minPrice && p.max === query.maxPrice;

  return (
    <div className="flex flex-col gap-6">
      {brands.length > 0 && (
        <fieldset>
          <legend className="mb-3 text-sm font-semibold">{t("brand")}</legend>
          <ul className="flex flex-col gap-1">
            {visibleBrands.map((brand) => {
              const checked = query.brands.includes(brand.slug);
              return (
                <li key={brand.slug}>
                  <label
                    className={cn(
                      "flex cursor-pointer items-center gap-2.5 rounded-md px-1.5 py-1.5 text-sm hover:bg-accent",
                      brand.count === 0 && !checked && "opacity-50",
                    )}
                  >
                    <input
                      type="checkbox"
                      className="size-4 accent-brand"
                      checked={checked}
                      onChange={() => toggleBrand(brand.slug)}
                    />
                    <span className="flex-1">{brand.name}</span>
                    <span className="tabular text-xs text-muted-foreground">{brand.count}</span>
                  </label>
                </li>
              );
            })}
          </ul>
          {brands.length > BRANDS_COLLAPSED && (
            <Button
              variant="link"
              size="sm"
              className="mt-1 h-auto px-1.5"
              onClick={() => setShowAllBrands((v) => !v)}
              aria-expanded={showAllBrands}
            >
              {showAllBrands ? t("showLess") : t("showMore", { count: brands.length - BRANDS_COLLAPSED })}
            </Button>
          )}
        </fieldset>
      )}

      <Separator />

      <fieldset>
        <legend className="mb-3 text-sm font-semibold">{t("price")}</legend>
        <div className="flex flex-wrap gap-1.5">
          {presets.map((preset) => {
            const active = presetActive(preset);
            return (
              <button
                key={`${preset.min}-${preset.max}`}
                type="button"
                aria-pressed={active}
                onClick={() =>
                  update(active ? { minPrice: undefined, maxPrice: undefined } : { minPrice: preset.min, maxPrice: preset.max })
                }
                className={cn(
                  "rounded-md border px-2.5 py-1.5 text-xs font-medium transition-colors",
                  active ? "border-foreground bg-foreground text-background" : "hover:border-foreground/40",
                )}
              >
                {priceLabel(preset)}
              </button>
            );
          })}
        </div>
        <form
          // Re-mount when the URL changes so the inputs show the applied values.
          key={`${query.minPrice}-${query.maxPrice}`}
          onSubmit={applyPrice}
          className="mt-3 flex items-end gap-2"
        >
          <div className="flex-1">
            <label htmlFor={`${id}-min`} className="mb-1 block text-xs text-muted-foreground">
              {t("min")}
            </label>
            <input
              id={`${id}-min`}
              name="min"
              inputMode="numeric"
              defaultValue={query.minPrice ?? ""}
              placeholder="0"
              aria-describedby={`${id}-hint`}
              className="tabular h-9 w-full rounded-md border border-input bg-background px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40"
            />
          </div>
          <div className="flex-1">
            <label htmlFor={`${id}-max`} className="mb-1 block text-xs text-muted-foreground">
              {t("max")}
            </label>
            <input
              id={`${id}-max`}
              name="max"
              inputMode="numeric"
              defaultValue={query.maxPrice ?? ""}
              placeholder="∞"
              aria-describedby={`${id}-hint`}
              className="tabular h-9 w-full rounded-md border border-input bg-background px-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40"
            />
          </div>
          <Button type="submit" variant="outline" size="sm" className="h-9">
            {t("apply")}
          </Button>
        </form>
        <p id={`${id}-hint`} className="mt-1.5 text-xs text-muted-foreground">
          {t("priceHint")}
        </p>
      </fieldset>

      <Separator />

      <fieldset>
        <legend className="mb-3 text-sm font-semibold">{t("availability")}</legend>
        <label className="flex cursor-pointer items-center gap-2.5 rounded-md px-1.5 py-1.5 text-sm hover:bg-accent">
          <input
            type="checkbox"
            className="size-4 accent-brand"
            checked={query.inStock}
            onChange={(e) => update({ inStock: e.target.checked })}
          />
          {t("inStockOnly")}
        </label>
      </fieldset>
    </div>
  );
}

/** Below `lg`, the same filters open in a side sheet. */
export function MobileFilters(props: FiltersProps & { activeCount: number }) {
  const t = useTranslations("filters");

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="outline" size="sm" className="lg:hidden">
          <SlidersHorizontal aria-hidden />
          {t("open")}
          {props.activeCount > 0 && (
            <span className="tabular rounded-sm bg-foreground px-1.5 text-xs text-background">{props.activeCount}</span>
          )}
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-[min(22rem,90vw)] gap-0">
        <SheetHeader className="border-b">
          <SheetTitle>{t("title")}</SheetTitle>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto p-4">
          <CatalogFilters brands={props.brands} presets={props.presets} />
        </div>
        <SheetFooter className="border-t">
          <SheetClose asChild>
            <Button>{t("showResults")}</Button>
          </SheetClose>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
