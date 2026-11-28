/**
 * Product photos from manufacturers' own product pages (not shops).
 *
 *   npm run catalog:images -- --discover      fetch candidates + contact sheet for review
 *   npm run catalog:images                    download the reviewed picks (official-picks.ts)
 *   npm run catalog:images -- --only=a,b      selected products
 *
 * Output: public/products/<slug>/<n>.webp (git-ignored) and src/data/product-images.json
 * (provenance: owner, page, source file, size). Pages and image hosts are fetched
 * through http.ts, which enforces robots.txt and per-host delays.
 */
import { existsSync } from "node:fs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { sampleProducts } from "../../src/data/sample-products.ts";
import { CACHE_DIR, IMAGE_DIR, IMAGE_MAX_BYTES } from "./config.ts";
import { collectImageCandidates } from "./extract.ts";
import { fetchText, politeFetch, USER_AGENT } from "./http.ts";
import { pins, rejected } from "./official-picks.ts";
import { blocked, officialSources } from "./official-sources.ts";

const OUTPUT = "src/data/product-images.json";
const REVIEW_DIR = path.join(CACHE_DIR, "candidates");
const MAX_IMAGES = 4;
const MAX_CANDIDATES = 8;
const MIN_SIDE = 400;
const MAX_SIDE = 1600;

const args = new Map(process.argv.slice(2).map((a) => {
  const [k, v] = a.replace(/^--/, "").split("=");
  return [k, v ?? "true"] as const;
}));
const discover = args.has("discover");
const only = args.get("only")?.split(",").filter(Boolean);
const log = (...parts: unknown[]) => console.log(new Date().toISOString().slice(11, 19), ...parts);

type ImageRecord = { src: string; sourceUrl: string; width: number; height: number };
export type ProductImages = {
  generatedAt: string;
  notice: string;
  products: Record<string, { owner: string; page: string; fetchedAt: string; images: ImageRecord[] }>;
  missing: Record<string, string>;
};

const names = new Map(sampleProducts.map((p) => [p.slug, p.name]));

/** Downloads one image, validates it, and returns a normalised WebP buffer. */
async function fetchImage(url: string): Promise<{ data: Buffer; width: number; height: number } | null> {
  const res = await politeFetch(url, { minDelayMs: 1500, accept: "image/avif,image/webp,image/png,image/jpeg,*/*;q=0.5" });
  const type = res.headers.get("content-type") ?? "";
  if (!res.ok || !/^image\/(png|jpe?g|webp|avif)/.test(type)) {
    await res.body?.cancel();
    return null;
  }
  const raw = Buffer.from(await res.arrayBuffer());
  if (raw.length > IMAGE_MAX_BYTES * 2) return null;
  const meta = await sharp(raw).metadata();
  if (!meta.width || !meta.height || Math.min(meta.width, meta.height) < MIN_SIDE) return null;
  const { data, info } = await sharp(raw)
    .resize({ width: MAX_SIDE, height: MAX_SIDE, fit: "inside", withoutEnlargement: true })
    .flatten({ background: "#ffffff" })
    .webp({ quality: 86 })
    .toBuffer({ resolveWithObject: true });
  return { data, width: info.width, height: info.height };
}

/**
 * Some galleries are built by JavaScript. For those (source.render) we load the page
 * in a headless browser that identifies itself with the same User-Agent, after the
 * normal robots.txt-checked fetch has succeeded.
 */
async function renderedHtml(url: string): Promise<string> {
  const { chromium } = await import("@playwright/test");
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ userAgent: USER_AGENT, viewport: { width: 1440, height: 1000 } });
    // "networkidle" never settles on pages with analytics polling; load, then give the gallery time.
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60_000 });
    await page.waitForTimeout(5000);
    for (let y = 0; y < 6; y++) {
      await page.mouse.wheel(0, 900);
      await page.waitForTimeout(400);
    }
    const imgs = await page.evaluate(() =>
      [...document.images].map((img) => img.currentSrc || img.src).filter(Boolean).join(" "),
    );
    return `${await page.content()} ${imgs}`;
  } finally {
    await browser.close();
  }
}

async function candidatesFor(slug: string) {
  const source = officialSources[slug];
  let html = await fetchText(source.page, { minDelayMs: 3000 });
  if (source.render) html += await renderedHtml(source.page);
  return collectImageCandidates(html, source.page, names.get(slug) ?? slug, source.match).slice(0, MAX_CANDIDATES);
}

/** Discovery: download candidates and build an HTML contact sheet for human review. */
async function runDiscover(slugs: string[]) {
  const sections: string[] = [];
  for (const slug of slugs) {
    const dir = path.join(REVIEW_DIR, slug);
    await rm(dir, { recursive: true, force: true });
    await mkdir(dir, { recursive: true });
    const tiles: string[] = [];
    try {
      const candidates = await candidatesFor(slug);
      // Saved so reviewed picks can be pinned by URL (see --pin).
      await writeFile(path.join(dir, "candidates.json"), JSON.stringify(candidates.map((c, i) => ({ i, url: c.url })), null, 2));
      for (const [i, c] of candidates.entries()) {
        try {
          const img = await fetchImage(c.url);
          if (!img) continue;
          await writeFile(path.join(dir, `${i}.webp`), img.data);
          tiles.push(`<figure><img src="candidates/${slug}/${i}.webp"><figcaption><b>#${i}</b> ${img.width}×${img.height} s=${c.score}<br><small>${c.url.slice(0, 140)}</small></figcaption></figure>`);
        } catch { /* skip broken candidate */ }
      }
      log(`[discover] ${slug}: ${tiles.length}/${candidates.length} usable candidates`);
    } catch (error) {
      log(`[discover] ${slug}: ${(error as Error).message}`);
    }
    sections.push(`<section><h2>${slug} — ${names.get(slug)}</h2><div class="grid">${tiles.join("") || "<p>none</p>"}</div></section>`);
  }
  const html = `<!doctype html><meta charset="utf-8"><style>body{font:12px system-ui;margin:16px}h2{font-size:14px;margin:18px 0 6px}
.grid{display:grid;grid-template-columns:repeat(8,1fr);gap:8px}figure{margin:0;border:1px solid #ddd;padding:4px}
img{width:100%;aspect-ratio:1;object-fit:contain;background:#fff}small{color:#777;word-break:break-all}</style>${sections.join("")}`;
  await writeFile(path.join(CACHE_DIR, "review.html"), html);
  log(`contact sheet → ${path.join(CACHE_DIR, "review.html")}`);
}

async function runDownload(slugs: string[]) {
  const previous: ProductImages | null = existsSync(OUTPUT) ? JSON.parse(await readFile(OUTPUT, "utf8")) : null;
  const result: ProductImages = {
    generatedAt: new Date().toISOString(),
    notice:
      "Product photos from manufacturers' official product pages. Manufacturers own these images; " +
      "confirm reseller usage with the brand or your distributor before going public.",
    products: only && previous ? { ...previous.products } : {},
    missing: { ...blocked, ...rejected },
  };

  for (const slug of slugs) {
    const source = officialSources[slug];
    try {
      // Only human-reviewed images are used; discovery's automatic ranking is never trusted.
      const urls = source.images ?? pins[slug];
      if (!urls?.length) {
        if (!rejected[slug]) result.missing[slug] = "not reviewed yet: run --discover and add picks";
        continue;
      }
      const dir = path.join(IMAGE_DIR, slug);
      const images: ImageRecord[] = [];
      const files: Buffer[] = [];
      for (const url of urls) {
        if (images.length >= MAX_IMAGES) break;
        try {
          const img = await fetchImage(url);
          if (!img) continue;
          files.push(img.data);
          images.push({ src: `/products/${slug}/${images.length + 1}.webp`, sourceUrl: url, width: img.width, height: img.height });
        } catch (error) {
          log(`[images] ${slug}: ${(error as Error).message}`);
        }
      }
      if (!images.length) {
        result.missing[slug] = "no usable image on the official page";
        log(`[images] ✗ ${slug}: no usable image`);
        continue;
      }
      // Replace the folder only once we have the new files in hand.
      await rm(dir, { recursive: true, force: true });
      await mkdir(dir, { recursive: true });
      await Promise.all(files.map((data, i) => writeFile(path.join(dir, `${i + 1}.webp`), data)));
      result.products[slug] = { owner: source.owner, page: source.page, fetchedAt: new Date().toISOString(), images };
      delete result.missing[slug];
      log(`[images] ✓ ${slug}: ${images.length} from ${source.owner}`);
    } catch (error) {
      result.missing[slug] = (error as Error).message;
      log(`[images] ✗ ${slug}: ${(error as Error).message}`);
    }
  }
  for (const slug of Object.keys(result.products)) delete result.missing[slug];
  result.products = Object.fromEntries(Object.entries(result.products).sort(([a], [b]) => a.localeCompare(b)));
  await writeFile(OUTPUT, JSON.stringify(result, null, 2) + "\n");
  log(`done: ${Object.keys(result.products).length} products with official photos, ${Object.keys(result.missing).length} without → ${OUTPUT}`);
  for (const [slug, why] of Object.entries(result.missing)) log(`  missing ${slug}: ${why}`);
}

const slugs = Object.keys(officialSources).filter((s) => !only || only.includes(s));
(discover ? runDiscover(slugs) : runDownload(slugs)).catch((error) => {
  console.error(error);
  process.exit(1);
});
