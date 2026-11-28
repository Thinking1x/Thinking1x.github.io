import "server-only";
import { categories, type CategoryKey } from "@/config/categories";
import { cardSpecs, PAGE_SIZE } from "@/config/catalog";
import { siteConfig } from "@/config/site";
import { brands, HOUSE_BRAND } from "@/data/brands";
import { buildSpecs } from "@/data/build-specs";
import { slotCategory, slotKeys, type BuilderCatalog, type BuilderPart, type SlotKey } from "@/lib/builder/types";
import { sampleProducts } from "@/data/sample-products";
import en from "../../../messages/en.json";
import vi from "../../../messages/vi.json";
import { applyMarketData, hasPhotoRecord } from "./market-data";
import { runCatalogQuery } from "./query";
import { indexDocument, RELEVANCE_CUTOFF, scoreDocument, tokenize, type SearchDocument } from "./search";
import type { CatalogQuery, CatalogResult, ProductView, Suggestions } from "./types";

/**
 * The only module that knows where catalogue data comes from. Today: the
 * in-repo sample data, overlaid with crawled reference prices and photos
 * (src/lib/catalog/market-data.ts). Phase 1 swaps these bodies for Prisma queries wrapped in
 * "use cache" with cache tags — the exported signatures stay the same.
 */

const brandNames = new Map(
  brands.map((b) => [b.slug, b.slug === HOUSE_BRAND ? siteConfig.name : b.name]),
);

const products: ProductView[] = sampleProducts
  .filter((p) => hasPhotoRecord(p.slug))
  .map((p) => ({
    ...applyMarketData(p),
    brandName: brandNames.get(p.brand) ?? p.brand,
  }));

const activeCategoryKeys = new Set<CategoryKey>(products.map((p) => p.category));

const bySlug = new Map(products.map((p) => [p.slug, p]));

const searchIndex = new Map<string, SearchDocument>(
  products.map((p) => [
    p.id,
    indexDocument(p.name, [
      { text: p.name, weight: 10 },
      { text: p.brandName, weight: 8 },
      { text: `${vi.categories[p.category]} ${en.categories[p.category]}`, weight: 6 },
      { text: p.sku, weight: 5 },
      { text: Object.values(p.specs).join(" "), weight: 3 },
      { text: `${p.summary.vi} ${p.summary.en}`, weight: 1 },
    ]),
  ]),
);

function candidatesFor(query: Pick<CatalogQuery, "category" | "q">) {
  const pool = query.category ? products.filter((p) => p.category === query.category) : products;
  const tokens = query.q ? tokenize(query.q) : [];
  if (tokens.length === 0) return pool.map((product) => ({ product, score: 0 }));
  const scored = pool
    .map((product) => ({ product, score: scoreDocument(searchIndex.get(product.id)!, tokens) }))
    .filter((c) => c.score > 0);
  const best = Math.max(0, ...scored.map((c) => c.score));
  return scored.filter((c) => c.score >= best * RELEVANCE_CUTOFF);
}

export async function listProducts(query: CatalogQuery): Promise<CatalogResult> {
  return runCatalogQuery(candidatesFor(query), query, PAGE_SIZE);
}

export async function getProduct(slug: string): Promise<ProductView | null> {
  return bySlug.get(slug) ?? null;
}

export async function getAllProductSlugs(): Promise<string[]> {
  return products.map((p) => p.slug);
}

export async function getRelatedProducts(product: ProductView, limit = 4): Promise<ProductView[]> {
  return products
    .filter((p) => p.category === product.category && p.id !== product.id)
    .sort((a, b) => Number(b.stock > 0) - Number(a.stock > 0) || Math.abs(a.price - product.price) - Math.abs(b.price - product.price))
    .slice(0, limit);
}

export async function getSuggestions(q: string, limit = 6): Promise<Suggestions> {
  const tokens = tokenize(q);
  if (tokens.length === 0) return { products: [], categories: [] };

  const matched = candidatesFor({ q })
    .sort((a, b) => b.score - a.score || b.product.sold - a.product.sold)
    .slice(0, limit)
    .map(({ product: p }) => ({
      slug: p.slug, name: p.name, price: p.price, compareAtPrice: p.compareAtPrice,
      category: p.category, brandName: p.brandName, stock: p.stock, image: p.images[0],
    }));

  const matchedCategories = categories
    .filter((c) => activeCategoryKeys.has(c.key))
    .filter((c) => {
      const doc = indexDocument(vi.categories[c.key], [
        { text: `${vi.categories[c.key]} ${en.categories[c.key]} ${c.slug}`, weight: 1 },
      ]);
      return scoreDocument(doc, tokens) > 0;
    })
    .slice(0, 3)
    .map(({ key, slug }) => ({ key, slug }));

  return { products: matched, categories: matchedCategories };
}

/** Categories that currently have products, in navigation order. */
export async function getActiveCategories() {
  return categories.filter((c) => activeCategoryKeys.has(c.key));
}

/** All listed products (used by the PC Builder). */
export async function getAllProducts(): Promise<ProductView[]> {
  return products;
}

/**
 * Parts for the PC Builder, grouped by slot. Only listed products that have
 * compatibility data (src/data/build-specs.ts) are offered.
 */
export async function getBuilderCatalog(): Promise<BuilderCatalog> {
  const catalog = Object.fromEntries(slotKeys.map((slot) => [slot, []])) as unknown as Record<SlotKey, BuilderPart[]>;
  for (const p of products) {
    const spec = buildSpecs[p.slug];
    if (!spec || slotCategory[spec.slot] !== p.category) continue;
    const { slot, ...rest } = spec;
    catalog[slot].push({
      slug: p.slug,
      name: p.name,
      brandName: p.brandName,
      price: p.price,
      stock: p.stock,
      image: p.images[0],
      specLine: cardSpecs[p.category].map((k) => p.specs[k]).filter(Boolean).join(" · "),
      spec: rest as BuilderPart["spec"],
    });
  }
  for (const slot of slotKeys) catalog[slot].sort((a, b) => a.price - b.price);
  return catalog as unknown as BuilderCatalog;
}
