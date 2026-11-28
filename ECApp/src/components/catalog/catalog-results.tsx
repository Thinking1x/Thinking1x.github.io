import { ChevronLeft, ChevronRight, SearchX, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import type { PriceRange } from "@/config/catalog";
import { Link } from "@/i18n/navigation";
import { hasActiveFilters, toQueryObject } from "@/lib/catalog/params";
import { pageWindow } from "@/lib/catalog/query";
import type { CatalogQuery, CatalogResult } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";
import { CatalogFilters, MobileFilters } from "./catalog-filters";
import { CatalogTransition, PendingRegion } from "./catalog-transition";
import { usePriceRangeLabel } from "./price-label";
import { ProductGrid } from "./product-card";
import { SortSelect } from "./sort-select";

type CatalogResultsProps = {
  /** Locale-less path of the listing, e.g. "/c/gpu" or "/search". */
  pathname: string;
  query: CatalogQuery;
  result: CatalogResult;
  presets: PriceRange[];
};

/** Filters sidebar + toolbar + grid + pagination. Shared by category and search pages. */
export function CatalogResults({ pathname, query, result, presets }: CatalogResultsProps) {
  const t = useTranslations();
  const activeCount =
    query.brands.length + (query.minPrice !== undefined || query.maxPrice !== undefined ? 1 : 0) + (query.inStock ? 1 : 0);
  const from = result.total === 0 ? 0 : (result.page - 1) * result.pageSize + 1;
  const to = Math.min(result.page * result.pageSize, result.total);

  return (
    <CatalogTransition query={query}>
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <aside aria-label={t("filters.title")} className="hidden lg:block">
          <div className="sticky top-32">
            <CatalogFilters brands={result.facets.brands} presets={presets} />
          </div>
        </aside>

        <div className="min-w-0">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <MobileFilters brands={result.facets.brands} presets={presets} activeCount={activeCount} />
              <p className="tabular text-sm text-muted-foreground" aria-live="polite">
                {result.total > 0
                  ? t("catalog.showing", { from: String(from), to: String(to), total: String(result.total) })
                  : t("catalog.productCount", { count: 0 })}
              </p>
            </div>
            <SortSelect />
          </div>

          <ActiveFilters pathname={pathname} query={query} brands={result.facets.brands} />

          <PendingRegion>
            {result.items.length > 0 ? (
              <ProductGrid products={result.items} />
            ) : (
              <EmptyResults pathname={pathname} query={query} />
            )}
          </PendingRegion>

          <Pagination pathname={pathname} query={query} page={result.page} pageCount={result.pageCount} />
        </div>
      </div>
    </CatalogTransition>
  );
}

function ActiveFilters({
  pathname,
  query,
  brands,
}: {
  pathname: string;
  query: CatalogQuery;
  brands: CatalogResult["facets"]["brands"];
}) {
  const t = useTranslations("filters");
  const priceLabel = usePriceRangeLabel();
  if (!hasActiveFilters(query)) return null;

  const chips: { label: string; query: CatalogQuery }[] = [
    ...query.brands.map((slug) => ({
      label: brands.find((b) => b.slug === slug)?.name ?? slug,
      query: { ...query, brands: query.brands.filter((b) => b !== slug), page: 1 },
    })),
    ...(query.minPrice !== undefined || query.maxPrice !== undefined
      ? [{
          label: priceLabel({ min: query.minPrice, max: query.maxPrice }),
          query: { ...query, minPrice: undefined, maxPrice: undefined, page: 1 },
        }]
      : []),
    ...(query.inStock ? [{ label: t("inStockChip"), query: { ...query, inStock: false, page: 1 } }] : []),
  ];

  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      <span className="text-xs font-medium text-muted-foreground">{t("active")}:</span>
      {chips.map((chip) => (
        <Link
          key={chip.label}
          href={{ pathname, query: toQueryObject(chip.query) }}
          scroll={false}
          aria-label={t("remove", { label: chip.label })}
          className="inline-flex items-center gap-1 rounded-md border bg-secondary px-2 py-1 text-xs font-medium hover:border-foreground/40"
        >
          {chip.label}
          <X className="size-3" aria-hidden />
        </Link>
      ))}
      <Link
        href={{ pathname, query: toQueryObject({ q: query.q, sort: query.sort }) }}
        scroll={false}
        className="text-xs font-medium text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
      >
        {t("clearAll")}
      </Link>
    </div>
  );
}

function EmptyResults({ pathname, query }: { pathname: string; query: CatalogQuery }) {
  const t = useTranslations("catalog.empty");
  return (
    <div className="flex flex-col items-center rounded-lg border border-dashed px-6 py-16 text-center">
      <SearchX className="size-10 text-muted-foreground" strokeWidth={1.5} aria-hidden />
      <p className="mt-4 font-semibold">{t("title")}</p>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{t("body")}</p>
      {hasActiveFilters(query) && (
        <Button asChild variant="outline" className="mt-6">
          <Link href={{ pathname, query: toQueryObject({ q: query.q }) }}>{t("reset")}</Link>
        </Button>
      )}
    </div>
  );
}

function Pagination({
  pathname,
  query,
  page,
  pageCount,
}: {
  pathname: string;
  query: CatalogQuery;
  page: number;
  pageCount: number;
}) {
  const t = useTranslations("pagination");
  if (pageCount <= 1) return null;
  const href = (p: number) => ({ pathname, query: toQueryObject({ ...query, page: p }) });
  const item = "inline-flex size-9 items-center justify-center rounded-md text-sm tabular";

  return (
    <nav aria-label={t("label")} className="mt-10 flex justify-center">
      <ul className="flex items-center gap-1">
        <li>
          {page > 1 ? (
            <Link href={href(page - 1)} className={cn(item, "hover:bg-accent")} aria-label={t("previous")}>
              <ChevronLeft className="size-4" aria-hidden />
            </Link>
          ) : (
            <span className={cn(item, "opacity-40")} aria-hidden>
              <ChevronLeft className="size-4" />
            </span>
          )}
        </li>
        {pageWindow(page, pageCount).map((p, i) =>
          p === "gap" ? (
            <li key={`gap-${i}`} className={cn(item, "text-muted-foreground")} aria-hidden>
              …
            </li>
          ) : (
            <li key={p}>
              <Link
                href={href(p)}
                aria-label={t("page", { page: String(p) })}
                aria-current={p === page ? "page" : undefined}
                className={cn(item, p === page ? "bg-foreground font-semibold text-background" : "hover:bg-accent")}
              >
                {p}
              </Link>
            </li>
          ),
        )}
        <li>
          {page < pageCount ? (
            <Link href={href(page + 1)} className={cn(item, "hover:bg-accent")} aria-label={t("next")}>
              <ChevronRight className="size-4" aria-hidden />
            </Link>
          ) : (
            <span className={cn(item, "opacity-40")} aria-hidden>
              <ChevronRight className="size-4" />
            </span>
          )}
        </li>
      </ul>
    </nav>
  );
}

export function CatalogSkeleton() {
  return (
    <div className="grid gap-8 lg:grid-cols-[15rem_1fr]" aria-hidden>
      <div className="hidden flex-col gap-3 lg:flex">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="h-6 animate-pulse rounded-md bg-muted" />
        ))}
      </div>
      <div>
        <div className="mb-4 flex justify-between">
          <div className="h-9 w-48 animate-pulse rounded-md bg-muted" />
          <div className="h-9 w-40 animate-pulse rounded-md bg-muted" />
        </div>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="overflow-hidden rounded-lg border">
              <div className="aspect-square animate-pulse bg-muted" />
              <div className="flex flex-col gap-2 p-3.5">
                <div className="h-3 w-1/3 animate-pulse rounded bg-muted" />
                <div className="h-4 w-full animate-pulse rounded bg-muted" />
                <div className="h-5 w-1/2 animate-pulse rounded bg-muted" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
