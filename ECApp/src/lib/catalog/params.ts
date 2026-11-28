import { z } from "zod";
import type { CategoryKey } from "@/config/categories";
import { sortOptions, type CatalogQuery, type SortOption } from "./types";

/**
 * Catalogue state lives in the URL so filtered views are shareable and work
 * without JavaScript:  ?brand=asus,msi&min=5000000&max=20000000&stock=1&sort=priceAsc&page=2
 * This module has no server-only imports; client filters use it too.
 */
export const PARAM = {
  q: "q",
  brand: "brand",
  min: "min",
  max: "max",
  stock: "stock",
  sort: "sort",
  page: "page",
} as const;

export type RawSearchParams = Record<string, string | string[] | undefined>;

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

const price = z.coerce.number().int().min(0).max(10_000_000_000).optional().catch(undefined);
const page = z.coerce.number().int().min(1).max(10_000).catch(1);
const brandSlug = /^[a-z0-9-]{1,40}$/;

export function defaultSort(hasQuery: boolean): SortOption {
  return hasQuery ? "relevance" : "featured";
}

export function parseCatalogParams(
  raw: RawSearchParams,
  context: { category?: CategoryKey } = {},
): CatalogQuery {
  const q = first(raw[PARAM.q])?.trim().slice(0, 100) || undefined;

  const brands = [
    ...new Set(
      [raw[PARAM.brand]]
        .flat()
        .flatMap((v) => (v ? v.split(",") : []))
        .map((s) => s.trim().toLowerCase())
        .filter((s) => brandSlug.test(s)),
    ),
  ].sort(); // canonical order, so equivalent URLs produce identical queries

  let minPrice = price.parse(first(raw[PARAM.min]) || undefined);
  let maxPrice = price.parse(first(raw[PARAM.max]) || undefined);
  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    [minPrice, maxPrice] = [maxPrice, minPrice];
  }

  const sortRaw = first(raw[PARAM.sort]);
  const sort: SortOption =
    sortRaw && (sortOptions as readonly string[]).includes(sortRaw) && !(sortRaw === "relevance" && !q)
      ? (sortRaw as SortOption)
      : defaultSort(Boolean(q));

  return {
    category: context.category,
    q,
    brands,
    minPrice,
    maxPrice,
    inStock: first(raw[PARAM.stock]) === "1",
    sort,
    page: page.parse(first(raw[PARAM.page]) ?? 1),
  };
}

/** Serialises a query back to URL params, omitting defaults to keep URLs short. */
export function toSearchParams(query: Partial<CatalogQuery>): URLSearchParams {
  const params = new URLSearchParams();
  if (query.q) params.set(PARAM.q, query.q);
  if (query.brands?.length) params.set(PARAM.brand, [...query.brands].sort().join(","));
  if (query.minPrice !== undefined) params.set(PARAM.min, String(query.minPrice));
  if (query.maxPrice !== undefined) params.set(PARAM.max, String(query.maxPrice));
  if (query.inStock) params.set(PARAM.stock, "1");
  if (query.sort && query.sort !== defaultSort(Boolean(query.q))) params.set(PARAM.sort, query.sort);
  if (query.page && query.page > 1) params.set(PARAM.page, String(query.page));
  return params;
}

/** Plain object form for next-intl `<Link href={{ pathname, query }}>`. */
export function toQueryObject(query: Partial<CatalogQuery>): Record<string, string> {
  return Object.fromEntries(toSearchParams(query));
}

export function hasActiveFilters(query: CatalogQuery): boolean {
  return (
    query.brands.length > 0 ||
    query.minPrice !== undefined ||
    query.maxPrice !== undefined ||
    query.inStock
  );
}
