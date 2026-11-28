/**
 * Catalog sync configuration. Sources were chosen because their robots.txt allows
 * crawling product pages and they publish product sitemaps plus schema.org JSON-LD
 * (checked 2026-11-28). Re-check robots.txt and terms before adding a source.
 */

export type SourceId = "anphat" | "gearvn" | "fptshop";

export type Source = {
  id: SourceId;
  name: string;
  sitemaps: string[];
  /** Minimum gap between requests to this host; robots Crawl-delay raises it further. */
  minDelayMs: number;
  categories: string[];
};

const COMPONENTS_AND_GEAR = [
  "cpus", "gpus", "motherboards", "ram", "storage", "psus", "cases", "coolers",
  "monitors", "keyboards", "mice", "headsets", "accessories", "laptops",
];

export const sources: Source[] = [
  {
    id: "gearvn",
    name: "GEARVN",
    sitemaps: ["https://gearvn.com/sitemap-products.xml"],
    minDelayMs: 3000,
    categories: COMPONENTS_AND_GEAR,
  },
  {
    id: "anphat",
    name: "An Phát PC",
    sitemaps: ["https://www.anphatpc.com.vn/sitemap_product.xml"],
    minDelayMs: 5000, // robots.txt Crawl-delay: 5
    categories: COMPONENTS_AND_GEAR,
  },
  {
    id: "fptshop",
    name: "FPT Shop",
    sitemaps: [
      "https://fptshop.com.vn/products/sitemap-dien-thoai.xml",
      "https://fptshop.com.vn/products/sitemap-may-tinh-xach-tay.xml",
    ],
    minDelayMs: 3000,
    categories: ["smartphones", "laptops"],
  },
];

/** Preferred order when choosing whose photos to use (most images wins first). */
export const imageSourcePreference: SourceId[] = ["gearvn", "fptshop", "anphat"];
export const MAX_IMAGES_PER_PRODUCT = 4;
export const IMAGE_MIN_DELAY_MS = 1500;
export const IMAGE_MAX_BYTES = 8 * 1024 * 1024;

/** URL path guards per category (lowercase substrings). */
export const categoryPaths: Record<string, { hints: string[]; excludes?: string[] }> = {
  cpus: { hints: ["cpu", "vi-xu-ly"] },
  gpus: { hints: ["vga", "card-man-hinh", "card-do-hoa", "geforce", "radeon"], excludes: ["laptop"] },
  motherboards: { hints: ["mainboard", "bo-mach-chu", "main-"] },
  ram: { hints: ["ram-", "/ram", "bo-nho"], excludes: ["laptop", "notebook"] },
  storage: { hints: ["ssd", "o-cung", "hdd"], excludes: ["box", "enclosure", "di-dong", "portable"] },
  psus: { hints: ["nguon"] },
  cases: { hints: ["case", "vo-may", "thung-may"], excludes: ["tan-nhiet", "nguon", "quat"] },
  coolers: { hints: ["tan-nhiet", "cooler"], excludes: ["keo", "laptop"] },
  monitors: { hints: ["man-hinh"], excludes: ["card-man-hinh", "vga", "gia-treo", "arm"] },
  keyboards: { hints: ["ban-phim", "keyboard"], excludes: ["keycap", "ke-tay", "lot-"] },
  mice: { hints: ["chuot", "mouse"], excludes: ["lot-chuot", "ban-di-chuot", "feet", "mousepad"] },
  headsets: { hints: ["tai-nghe", "headset"], excludes: ["gia-treo", "de-tai-nghe", "dem-"] },
  accessories: { hints: [] },
  laptops: { hints: ["laptop", "macbook", "may-tinh-xach-tay"], excludes: ["balo", "tui-", "de-tan-nhiet", "ram-", "o-cung"] },
  smartphones: { hints: ["dien-thoai"], excludes: ["op-lung", "cuong-luc", "sac-"] },
};

export const brandAliases: Record<string, string[]> = {
  apple: ["iphone", "macbook"],
  wd: ["western digital"],
  gskill: ["g skill"],
};

/**
 * Pricing: our selling price = the lowest in-stock reference price (falling back
 * to the lowest listed price). Invented "compare at" prices are dropped — a
 * strike-through price must be our own former price, not a competitor's.
 */
export const pricing = { strategy: "lowest-in-stock" as const };

export const CACHE_DIR = ".cache/catalog-sync";
export const SITEMAP_TTL_MS = 24 * 60 * 60 * 1000;
export const OUTPUT_FILE = "src/data/market-data.json";
export const IMAGE_DIR = "public/products";
