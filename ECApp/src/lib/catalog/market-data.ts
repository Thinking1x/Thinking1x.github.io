import "server-only";
import { existsSync } from "node:fs";
import path from "node:path";
import marketData from "@/data/market-data.json";
import productImages from "@/data/product-images.json";
import type { Product } from "./types";

/**
 * Applies `npm run catalog:sync` results (src/data/market-data.json) on top of
 * the sample catalogue: reference prices replace invented ones, invented
 * "compare at" prices are dropped, and downloaded photos are attached.
 *
 * Photos are git-ignored third-party material, so an image is only used when
 * its file exists in public/ — fresh clones fall back to placeholder art.
 */

type MarketEntry = { price: number | null; images: { src: string }[] };

const entries = (marketData as { products?: Record<string, MarketEntry> }).products ?? {};

/** Official manufacturer photos (`npm run catalog:images`); preferred over shop photos. */
const official = (productImages as { products?: Record<string, { images: { src: string }[] }> }).products ?? {};

const imageExists = (src: string) => existsSync(path.join(process.cwd(), "public", src));

export function applyMarketData(product: Product): Product {
  const entry = entries[product.slug];
  const officialImages = (official[product.slug]?.images ?? []).map((i) => i.src).filter(imageExists);
  if (!entry) return officialImages.length ? { ...product, images: officialImages } : product;
  // Shop photos are only a fallback for brands whose sites can't be used (see official-sources.ts).
  const images = officialImages.length ? officialImages : entry.images.map((i) => i.src).filter(imageExists);
  // No usable reference price (e.g. "call for price" listings): keep our own pricing.
  if (entry.price === null) return { ...product, images };
  return {
    ...product,
    price: entry.price,
    // A strike-through price must be our own former price, never a competitor's.
    compareAtPrice: undefined,
    images,
  };
}

/**
 * Store rule: a product is only listed when the sync found a real photo for it.
 * Checks the sync record, not the file, so fresh clones (photos are git-ignored)
 * still list the same products — with placeholders until `npm run catalog:sync`.
 */
export function hasPhotoRecord(slug: string): boolean {
  return (official[slug]?.images.length ?? 0) > 0 || (entries[slug]?.images.length ?? 0) > 0;
}

/** Where a product's photo comes from, for review tooling. */
export function photoSource(slug: string): "official" | "shop" | null {
  if ((official[slug]?.images.length ?? 0) > 0) return "official";
  if ((entries[slug]?.images.length ?? 0) > 0) return "shop";
  return null;
}

export const marketDataGeneratedAt: string | undefined = (marketData as { generatedAt?: string }).generatedAt;
