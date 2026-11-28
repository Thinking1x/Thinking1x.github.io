/** Reads schema.org Product data from a product page's JSON-LD. */

export type ExtractedProduct = {
  name: string;
  price: number;
  currency: string;
  inStock: boolean | null;
  images: string[];
  brand?: string;
};

function* walk(node: unknown): Generator<Record<string, unknown>> {
  if (Array.isArray(node)) {
    for (const item of node) yield* walk(item);
  } else if (node && typeof node === "object") {
    const obj = node as Record<string, unknown>;
    yield obj;
    if (obj["@graph"]) yield* walk(obj["@graph"]);
  }
}

const isProduct = (o: Record<string, unknown>) =>
  [o["@type"]].flat().some((t) => typeof t === "string" && t.toLowerCase() === "product");

function toImages(value: unknown, base: string): string[] {
  const list = [value].flat().flatMap((v) => {
    if (typeof v === "string") return [v];
    if (v && typeof v === "object" && typeof (v as { url?: unknown }).url === "string") return [(v as { url: string }).url];
    return [];
  });
  return [...new Set(list.map((src) => new URL(src, base).toString()))];
}

function toPrice(offers: unknown): { price: number; currency: string; inStock: boolean | null } | null {
  for (const offer of [offers].flat()) {
    if (!offer || typeof offer !== "object") continue;
    const o = offer as Record<string, unknown>;
    const raw = o.price ?? o.lowPrice;
    const price = typeof raw === "number" ? raw : Number(String(raw ?? "").replace(/[^\d.]/g, ""));
    if (!Number.isFinite(price) || price <= 0) continue;
    const availability = typeof o.availability === "string" ? o.availability.toLowerCase() : "";
    return {
      price: Math.round(price),
      currency: typeof o.priceCurrency === "string" ? o.priceCurrency : "VND",
      inStock: availability ? /instock|limitedavailability|instoreonly|onlineonly/.test(availability) : null,
    };
  }
  return null;
}

/** Open Graph image, used as a fallback when JSON-LD images are missing or broken. */
function ogImages(html: string, base: string): string[] {
  const found = [
    ...html.matchAll(/<meta[^>]+property=["']og:image(?::url)?["'][^>]+content=["']([^"']+)["']/gi),
    ...html.matchAll(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image(?::url)?["']/gi),
  ].map((m) => m[1]);
  return found.flatMap((src) => {
    try {
      return [new URL(src.replace(/&amp;/g, "&"), base).toString()];
    } catch {
      return [];
    }
  });
}

/** Image URLs without a file name (e.g. ".../250_53795_") are broken listings. */
const looksLikeImage = (src: string) => /\.(jpe?g|png|webp|avif|gif)(\?|$)/i.test(src) || /\/unsafe\//.test(src);

export function extractProduct(html: string, pageUrl: string): ExtractedProduct | null {
  const product = extractFromJsonLd(html, pageUrl);
  if (!product) return null;
  const images = [...new Set([...product.images, ...ogImages(html, pageUrl)])].filter(looksLikeImage);
  return { ...product, images };
}

function extractFromJsonLd(html: string, pageUrl: string): ExtractedProduct | null {
  const blocks = html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi);
  for (const [, body] of blocks) {
    let data: unknown;
    try {
      data = JSON.parse(body.trim());
    } catch {
      continue;
    }
    for (const node of walk(data)) {
      if (!isProduct(node)) continue;
      const offer = toPrice(node.offers);
      const name = typeof node.name === "string" ? node.name.trim() : "";
      if (!offer || !name) continue;
      const brand = node.brand as { name?: unknown } | string | undefined;
      return {
        name,
        ...offer,
        images: toImages(node.image, pageUrl),
        brand: typeof brand === "string" ? brand : typeof brand?.name === "string" ? brand.name : undefined,
      };
    }
  }
  return null;
}

/** All <loc> URLs in a sitemap or sitemap index. */
export function parseSitemap(xml: string): { urls: string[]; sitemaps: string[] } {
  const locs = (tag: string) =>
    [...xml.matchAll(new RegExp(`<${tag}>[\\s\\S]*?<loc>\\s*([^<\\s]+)\\s*</loc>`, "g"))].map((m) =>
      m[1].replace(/&amp;/g, "&"),
    );
  return { urls: locs("url"), sitemaps: locs("sitemap") };
}

/** Images listed on any schema.org Product node, even without an offer (manufacturer pages). */
export function jsonLdProductImages(html: string, pageUrl: string): string[] {
  const out: string[] = [];
  for (const [, body] of html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      for (const node of walk(JSON.parse(body.trim()))) if (isProduct(node)) out.push(...toImages(node.image, pageUrl));
    } catch {
      /* ignore broken blocks */
    }
  }
  return out;
}

// Note: no "transparent.gif" here — Logitech's CDN puts "d_transparent.gif/" in every
// product URL as a fallback directive. Real spacer GIFs are dropped by the extension check.
const NOT_PRODUCT = /logo|icon|sprite|favicon|badge|flag|payment|google-pay|apple-pay|avatar|social|placeholder|1x1|pixel|loading|spinner|award|rating|qr[-_]?code|apple-touch|global-og-image|banner|lazyload|\/gnb\/|toaster|promotions|callout/i;

/**
 * Candidate product photos on a manufacturer page, best first: schema.org Product
 * images, then Open Graph, then any image URL on the page whose path mentions the
 * product's model tokens. Results still need human review (see official-images.ts).
 */
export function collectImageCandidates(
  html: string,
  pageUrl: string,
  productName: string,
  /** Extra tokens that identify this product's files, e.g. a part number ("v9p1t0"). */
  matchTokens: string[] = [],
): { url: string; score: number }[] {
  // Unescape JSON-encoded URLs ("https:\/\/…") and HTML entities.
  const text = html.replace(/\\\//g, "/").replace(/&amp;/g, "&");
  const tokens = productName
    .toLowerCase()
    .normalize("NFD")
    .replace(/[^a-z0-9 ]+/g, " ")
    .split(" ")
    .filter((t) => (/\d/.test(t) && t.length >= 2) || t.length >= 5);
  // Keyed by URL without query string, so size variants of one file count once.
  const best = new Map<string, { url: string; score: number }>();
  const add = (raw: string, score: number): void => {
    let url: string;
    try {
      url = new URL(raw.trim(), pageUrl).toString();
    } catch {
      return;
    }
    // Resizing proxies wrap the original file: ".../300x300/https%3A%2F%2Fcdn/.../x.png".
    const wrapped = url.match(/https?%3A%2F%2F[^?#]+/i);
    if (wrapped) add(decodeURIComponent(wrapped[0]), score);
    if (!/^https:/.test(url) || NOT_PRODUCT.test(url) || /\.(svg|gif)(\?|$)/i.test(url)) return;
    const looksLikeImage = /\.(png|jpe?g|webp|avif)(\?|$)/i.test(url) || /dlcdnwebimgs\.asus\.com\/gain\//.test(url) || /\/image\/upload\//.test(url);
    if (!looksLikeImage) return;
    const compact = url.toLowerCase().replace(/[^a-z0-9]/g, "");
    const relevant = tokens.some((t) => compact.includes(t.replace(/[^a-z0-9]/g, "")));
    const exact = matchTokens.some((t) => compact.includes(t.toLowerCase().replace(/[^a-z0-9]/g, "")));
    const total = score + (relevant ? 3 : 0) + (exact ? 4 : 0);
    const key = url.split("?")[0];
    if ((best.get(key)?.score ?? -1) < total) best.set(key, { url, score: total });
  };

  for (const src of jsonLdProductImages(html, pageUrl)) add(src, 5);
  for (const m of text.matchAll(/<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image)(?::url|:src)?["'][^>]+content=["']([^"']+)["']/gi)) add(m[1], 2);
  for (const m of text.matchAll(/https?:\/\/[^"'\s)<>\\]+?(?:\.(?:png|jpe?g|webp)(?:\?[^"'\s)<>\\]*)?|\/gain\/[0-9a-f-]{20,}\/?)/gi)) add(m[0], 0);
  for (const m of text.matchAll(/(?:src|data-src|data-lazy-src)=["'](\/[^"']+\.(?:png|jpe?g|webp)[^"']*)["']/gi)) add(m[1], 0);

  return [...best.values()]
    .filter((c) => c.score > 0)
    .sort((a, b) => b.score - a.score);
}
