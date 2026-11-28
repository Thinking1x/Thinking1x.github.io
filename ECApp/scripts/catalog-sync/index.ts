/**
 * Catalog sync: finds our products on retailer sites that allow crawling, records
 * their current prices, and downloads product photos for development.
 *
 *   npm run catalog:sync                      all products, all sources
 *   npm run catalog:sync -- --only=a,b        selected product slugs
 *   npm run catalog:sync -- --shop-images     also download shop photos (off by default: product
 *                                             photos come from manufacturers, see official-images.ts)
 *   npm run catalog:sync -- --refresh         ignore the 24 h sitemap cache
 *   npm run catalog:sync -- --plan            show URL matches only; fetch no product pages
 *   npm run catalog:sync -- --reprice         recompute prices from saved offers; no network
 *
 * Output: src/data/market-data.json (prices + image provenance) and
 * public/products/<slug>/<n>.<ext> (git-ignored: third-party images).
 */
import { existsSync } from "node:fs";
import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { brands } from "../../src/data/brands.ts";
import { sampleProducts } from "../../src/data/sample-products.ts";
import {
  brandAliases, CACHE_DIR, categoryPaths, IMAGE_DIR, IMAGE_MAX_BYTES, IMAGE_MIN_DELAY_MS,
  imageSourcePreference, MAX_IMAGES_PER_PRODUCT, OUTPUT_FILE, pricing, SITEMAP_TTL_MS, sources,
  type Source, type SourceId,
} from "./config.ts";
import { extractProduct, parseSitemap } from "./extract.ts";
import { fetchText, politeFetch, RobotsDisallowed, robotsInfo } from "./http.ts";
import { matchText, rankUrls, type MatchTarget } from "./match.ts";
import { overrides } from "./overrides.ts";

type Offer = {
  source: SourceId;
  url: string;
  title: string;
  price: number;
  inStock: boolean | null;
  images: string[];
  fetchedAt: string;
};

type ImageRecord = { src: string; source: SourceId; sourceUrl: string; pageUrl: string; fetchedAt: string };

export type MarketData = {
  generatedAt: string;
  notice: string;
  pricing: typeof pricing;
  sources: { id: SourceId; name: string; crawlDelaySeconds?: number; contentSignal?: string }[];
  /** `price` is null when no source shows a usable price (e.g. "call for price"). */
  products: Record<string, { price: number | null; offers: Offer[]; images: ImageRecord[] }>;
  unmatched: { slug: string; name: string; reasons: Partial<Record<SourceId, string>> }[];
  /** Prices a human should look at before trusting them. */
  warnings: { slug: string; message: string }[];
};

/** Retailers show "Liên hệ" (call for price) as 0 or 1 ₫ in structured data. */
const MIN_VALID_PRICE = 50_000;
/** Flag products whose sources disagree by more than this factor. */
const MAX_SPREAD = 1.4;

const args = new Map(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, "").split("=");
    return [k, v ?? "true"] as const;
  }),
);
const only = args.get("only")?.split(",").filter(Boolean);
const withImages = args.has("shop-images");
const refresh = args.has("refresh");
const planOnly = args.has("plan");
const repriceOnly = args.has("reprice");

const brandName = new Map(brands.map((b) => [b.slug, b.name]));
const log = (...parts: unknown[]) => console.log(new Date().toISOString().slice(11, 19), ...parts);

const products = sampleProducts.filter(
  (p) => p.brand !== "house" && (!only || only.includes(p.slug)),
);

function targetFor(p: (typeof products)[number]): MatchTarget {
  const guard = categoryPaths[p.category] ?? { hints: [] };
  const override = overrides[p.slug];
  return {
    name: override?.matchName ?? p.name,
    reject: override?.reject,
    brand: brandName.get(p.brand) ?? p.brand,
    brandAliases: brandAliases[p.brand],
    pathHints: guard.hints,
    pathExcludes: guard.excludes,
  };
}

async function sitemapUrls(source: Source): Promise<string[]> {
  const cacheFile = path.join(CACHE_DIR, `${source.id}-sitemap.json`);
  if (!refresh && existsSync(cacheFile) && Date.now() - (await stat(cacheFile)).mtimeMs < SITEMAP_TTL_MS) {
    return JSON.parse(await readFile(cacheFile, "utf8"));
  }
  const urls: string[] = [];
  const queue = [...source.sitemaps];
  while (queue.length) {
    const next = queue.shift()!;
    const parsed = parseSitemap(await fetchText(next, { minDelayMs: source.minDelayMs, accept: "application/xml,text/xml" }));
    urls.push(...parsed.urls);
    queue.push(...parsed.sitemaps);
  }
  await mkdir(CACHE_DIR, { recursive: true });
  await writeFile(cacheFile, JSON.stringify(urls));
  return urls;
}

async function crawlSource(source: Source, offers: Map<string, Offer[]>, misses: Map<string, Partial<Record<SourceId, string>>>) {
  const eligible = products.filter((p) => source.categories.includes(p.category));
  if (!eligible.length) return;
  let urls: string[];
  try {
    urls = await sitemapUrls(source);
    log(`[${source.id}] sitemap: ${urls.length} URLs, ${eligible.length} products to look up`);
  } catch (error) {
    log(`[${source.id}] skipped: ${(error as Error).message}`);
    for (const p of eligible) misses.set(p.slug, { ...misses.get(p.slug), [source.id]: "source unavailable" });
    return;
  }

  for (const product of eligible) {
    const target = targetFor(product);
    const pinned = overrides[product.slug]?.urls?.[source.id];
    if (pinned === null) continue; // explicitly excluded for this source
    // Pinned listings are all collected (one may carry the price, another the photo);
    // ranked candidates stop at the first verified match.
    const pinnedList = pinned ? [pinned].flat() : [];
    const candidates = pinnedList.length ? pinnedList.map((url) => ({ url, score: 1 })) : rankUrls(target, urls, 2);
    if (planOnly) {
      log(`[${source.id}] ${product.slug} → ${candidates.map((c) => `${c.url} (${c.score.toFixed(2)})`).join("  |  ") || "—"}`);
      continue;
    }
    let reason = "no matching URL in sitemap";
    for (const candidate of candidates) {
      try {
        const html = await fetchText(candidate.url, { minDelayMs: source.minDelayMs });
        const data = extractProduct(html, candidate.url);
        if (!data) { reason = "no product data on page"; continue; }
        if (data.currency !== "VND") { reason = `currency ${data.currency}`; continue; }
        const verified = matchText(target, data.name);
        if (!verified.ok) { reason = `title mismatch (${verified.reason}): ${data.name}`; continue; }
        const offer: Offer = {
          source: source.id, url: candidate.url, title: data.name, price: data.price,
          inStock: data.inStock, images: data.images, fetchedAt: new Date().toISOString(),
        };
        offers.set(product.slug, [...(offers.get(product.slug) ?? []), offer]);
        log(`[${source.id}] ✓ ${product.slug}: ${data.price.toLocaleString("vi-VN")} ₫${data.inStock === false ? " (out of stock)" : ""}`);
        reason = "";
        if (!pinnedList.length) break;
      } catch (error) {
        reason = error instanceof RobotsDisallowed ? "robots.txt disallows" : (error as Error).message;
      }
    }
    if (reason) {
      misses.set(product.slug, { ...misses.get(product.slug), [source.id]: reason });
      log(`[${source.id}] ✗ ${product.slug}: ${reason}`);
    }
  }
}

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "image/avif": "avif", "image/gif": "gif",
};

/** Products whose photos come from the manufacturer; the shop crawler must never touch them. */
const officialPhotos = new Set(
  existsSync("src/data/product-images.json")
    ? Object.keys(JSON.parse(await readFile("src/data/product-images.json", "utf8")).products ?? {})
    : [],
);

async function downloadImages(slug: string, offers: Offer[], previous?: ImageRecord[]): Promise<ImageRecord[]> {
  if (officialPhotos.has(slug)) return previous ?? [];
  const ranked = [...offers].sort(
    (a, b) =>
      Math.min(b.images.length, 2) - Math.min(a.images.length, 2) ||
      imageSourcePreference.indexOf(a.source) - imageSourcePreference.indexOf(b.source),
  );
  const candidates = ranked.filter((o) => o.images.length > 0);
  if (!candidates.length) return [];

  // Reuse files from an earlier run when the preferred source's images are unchanged.
  const preferred = candidates[0].images.slice(0, MAX_IMAGES_PER_PRODUCT);
  if (
    previous?.length === preferred.length &&
    previous.every((img, i) => img.sourceUrl === preferred[i] && existsSync(path.join("public", img.src)))
  ) {
    return previous;
  }

  const dir = path.join(IMAGE_DIR, slug);
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  // Try sources in preference order until one yields at least one usable image.
  for (const chosen of candidates) {
    const wanted = chosen.images.slice(0, MAX_IMAGES_PER_PRODUCT);
    const records: ImageRecord[] = [];
    for (const [i, sourceUrl] of wanted.entries()) {
      try {
        const res = await politeFetch(sourceUrl, { minDelayMs: IMAGE_MIN_DELAY_MS, accept: "image/avif,image/webp,image/png,image/jpeg" });
        const type = res.headers.get("content-type")?.split(";")[0].trim() ?? "";
        const ext = EXTENSIONS[type];
        if (!res.ok || !ext) { await res.body?.cancel(); continue; }
        const bytes = Buffer.from(await res.arrayBuffer());
        if (bytes.length > IMAGE_MAX_BYTES || bytes.length < 1024) continue;
        const file = `${records.length + 1}.${ext}`;
        await writeFile(path.join(dir, file), bytes);
        records.push({ src: `/products/${slug}/${file}`, source: chosen.source, sourceUrl, pageUrl: chosen.url, fetchedAt: new Date().toISOString() });
      } catch (error) {
        log(`[images] ${slug} #${i + 1}: ${(error as Error).message}`);
      }
    }
    log(`[images] ${slug}: ${records.length}/${wanted.length} from ${chosen.source}`);
    if (records.length) return records;
  }
  return [];
}

function choosePrice(offers: Offer[]): number | null {
  const valid = offers.filter((o) => o.price >= MIN_VALID_PRICE);
  if (!valid.length) return null;
  const inStock = valid.filter((o) => o.inStock !== false);
  return Math.min(...(inStock.length ? inStock : valid).map((o) => o.price));
}

function priceWarnings(products: MarketData["products"]): MarketData["warnings"] {
  const warnings: MarketData["warnings"] = [];
  for (const [slug, entry] of Object.entries(products)) {
    const prices = entry.offers.map((o) => o.price).filter((p) => p >= MIN_VALID_PRICE);
    if (entry.offers.length && !prices.length) {
      warnings.push({ slug, message: "no usable price (call-for-price listing); keeping our own price" });
    } else if (prices.length > 1 && Math.max(...prices) / Math.min(...prices) > MAX_SPREAD) {
      const detail = entry.offers.map((o) => `${o.source} ${o.price}${o.inStock === false ? " (out of stock)" : ""}`).join(", ");
      warnings.push({ slug, message: `sources disagree by >${Math.round((MAX_SPREAD - 1) * 100)}%: ${detail}` });
    }
  }
  return warnings;
}

function report(result: MarketData) {
  const priced = Object.values(result.products).filter((p) => p.price !== null).length;
  const withPhotos = Object.values(result.products).filter((p) => p.images.length).length;
  log(`done: ${priced} priced, ${withPhotos} with photos, ${result.unmatched.length} unmatched → ${OUTPUT_FILE}`);
  for (const u of result.unmatched) {
    log(`  unmatched ${u.slug}: ${Object.entries(u.reasons).map(([s, r]) => `${s}: ${r}`).join("; ") || "no eligible source"}`);
  }
  for (const w of result.warnings) log(`  ⚠ ${w.slug}: ${w.message}`);
}

async function main() {
  log(`catalog sync: ${products.length} products, sources: ${sources.map((s) => s.id).join(", ")}`);
  const previous: MarketData | null = existsSync(OUTPUT_FILE)
    ? JSON.parse(await readFile(OUTPUT_FILE, "utf8"))
    : null;

  if (repriceOnly) {
    if (!previous) throw new Error(`${OUTPUT_FILE} not found; run a full sync first`);
    for (const entry of Object.values(previous.products)) entry.price = choosePrice(entry.offers);
    previous.warnings = priceWarnings(previous.products);
    await writeFile(OUTPUT_FILE, JSON.stringify(previous, null, 2) + "\n");
    return report(previous);
  }

  const offers = new Map<string, Offer[]>();
  const misses = new Map<string, Partial<Record<SourceId, string>>>();
  // Different hosts run in parallel; each host is strictly sequential (see http.ts).
  await Promise.all(sources.map((s) => crawlSource(s, offers, misses)));
  if (planOnly) return;

  const result: MarketData = {
    generatedAt: new Date().toISOString(),
    notice:
      "Reference prices and product photos collected from retailer pages whose robots.txt allows crawling. " +
      "Photos are third-party copyrighted material for development only; replace them with licensed images " +
      "(manufacturer media kits / distributor assets) before going public.",
    pricing,
    sources: await Promise.all(
      sources.map(async (s) => {
        const robots = await robotsInfo(new URL(s.sitemaps[0]).origin);
        const info = robots && robots !== "blocked" ? robots : undefined;
        return { id: s.id, name: s.name, crawlDelaySeconds: info?.crawlDelaySeconds, contentSignal: info?.contentSignal };
      }),
    ),
    products: {},
    unmatched: [],
    warnings: [],
  };

  for (const product of products) {
    const found = offers.get(product.slug) ?? [];
    if (!found.length) {
      // Keep the last known data rather than dropping a product on a flaky run.
      const kept = previous?.products[product.slug];
      if (kept) result.products[product.slug] = kept;
      result.unmatched.push({ slug: product.slug, name: product.name, reasons: misses.get(product.slug) ?? {} });
      continue;
    }
    const images = withImages
      ? await downloadImages(product.slug, found, previous?.products[product.slug]?.images)
      : (previous?.products[product.slug]?.images ?? []);
    result.products[product.slug] = { price: choosePrice(found), offers: found, images };
  }

  // Merge with previous results when syncing a subset.
  if (only && previous) {
    result.products = { ...previous.products, ...result.products };
    result.unmatched = [
      ...previous.unmatched.filter((u) => !only.includes(u.slug)),
      ...result.unmatched,
    ];
  }
  // Forget products that no longer exist in the catalogue.
  const known = new Set(sampleProducts.map((p) => p.slug));
  result.unmatched = result.unmatched.filter((u) => known.has(u.slug));
  result.products = Object.fromEntries(
    Object.entries(result.products)
      .filter(([slug]) => known.has(slug))
      .sort(([a], [b]) => a.localeCompare(b)),
  );
  result.warnings = priceWarnings(result.products);

  await writeFile(OUTPUT_FILE, JSON.stringify(result, null, 2) + "\n");
  report(result);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
