import type { BrandFacet, CatalogQuery, CatalogResult, ProductView, SortOption } from "./types";

/**
 * Pure filtering, faceting, sorting and pagination over an in-memory list.
 * When the catalogue moves to PostgreSQL these become SQL clauses; the
 * contract (CatalogQuery in → CatalogResult out) stays the same.
 */

type Scored = { product: ProductView; score: number };

export function matchesPrice(p: ProductView, min?: number, max?: number) {
  return (min === undefined || p.price >= min) && (max === undefined || p.price <= max);
}

const byNumber = (pick: (p: ProductView) => number, dir: 1 | -1) => (a: Scored, b: Scored) =>
  dir * (pick(a.product) - pick(b.product));

const comparators: Record<SortOption, (a: Scored, b: Scored) => number> = {
  // In-stock first, then hand-picked, then best sellers.
  featured: (a, b) =>
    Number(b.product.stock > 0) - Number(a.product.stock > 0) ||
    Number(Boolean(b.product.featured)) - Number(Boolean(a.product.featured)) ||
    b.product.sold - a.product.sold,
  relevance: (a, b) => b.score - a.score || b.product.sold - a.product.sold,
  newest: (a, b) => b.product.listedAt.localeCompare(a.product.listedAt),
  priceAsc: byNumber((p) => p.price, 1),
  priceDesc: byNumber((p) => p.price, -1),
  bestSelling: byNumber((p) => p.sold, -1),
  rating: (a, b) => b.product.rating - a.product.rating || b.product.reviewCount - a.product.reviewCount,
};

export function runCatalogQuery(
  candidates: Scored[],
  query: CatalogQuery,
  pageSize: number,
): CatalogResult {
  const priceFacet =
    candidates.length > 0
      ? {
          min: Math.min(...candidates.map((c) => c.product.price)),
          max: Math.max(...candidates.map((c) => c.product.price)),
        }
      : null;

  // Brand counts ignore the brand filter itself, so shoppers can widen their selection.
  const brandCounts = new Map<string, BrandFacet>();
  for (const { product } of candidates) {
    if (!matchesPrice(product, query.minPrice, query.maxPrice)) continue;
    if (query.inStock && product.stock <= 0) continue;
    const facet = brandCounts.get(product.brand) ?? { slug: product.brand, name: product.brandName, count: 0 };
    facet.count += 1;
    brandCounts.set(product.brand, facet);
  }
  // Keep selected brands visible even when other filters leave them with zero results.
  for (const slug of query.brands) {
    if (!brandCounts.has(slug)) {
      const product = candidates.find((c) => c.product.brand === slug)?.product;
      if (product) brandCounts.set(slug, { slug, name: product.brandName, count: 0 });
    }
  }
  const brands = [...brandCounts.values()].sort(
    (a, b) => b.count - a.count || a.name.localeCompare(b.name),
  );

  const filtered = candidates.filter(
    ({ product }) =>
      (query.brands.length === 0 || query.brands.includes(product.brand)) &&
      matchesPrice(product, query.minPrice, query.maxPrice) &&
      (!query.inStock || product.stock > 0),
  );

  const sorted = [...filtered].sort(comparators[query.sort]);
  const total = sorted.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(query.page, pageCount);
  const items = sorted.slice((page - 1) * pageSize, page * pageSize).map((s) => s.product);

  return { items, total, page, pageCount, pageSize, facets: { brands, price: priceFacet } };
}

/** Percentage saved, rounded; 0 when not discounted. */
export function discountPercent(p: Pick<ProductView, "price" | "compareAtPrice">): number {
  if (!p.compareAtPrice || p.compareAtPrice <= p.price) return 0;
  return Math.round(((p.compareAtPrice - p.price) / p.compareAtPrice) * 100);
}

/** Page numbers with ellipses: 1 … 4 5 6 … 12 */
export function pageWindow(page: number, pageCount: number): (number | "gap")[] {
  const pages = new Set([1, pageCount, page - 1, page, page + 1].filter((p) => p >= 1 && p <= pageCount));
  const sorted = [...pages].sort((a, b) => a - b);
  return sorted.flatMap((p, i) => (i > 0 && p - sorted[i - 1] > 1 ? (["gap", p] as const) : [p]));
}
