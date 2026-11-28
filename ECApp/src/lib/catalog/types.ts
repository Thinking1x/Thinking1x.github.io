import type { Locale } from "@/i18n/routing";
import type { CategoryKey } from "@/config/categories";

/**
 * Catalogue domain types. They mirror the planned Prisma schema (ROADMAP phase 1)
 * so the sample data can be swapped for a database without touching the UI.
 */

/** Text that differs per language. Product model names stay untranslated. */
export type Localized = Record<Locale, string>;

/**
 * Spec labels live in messages under `specs.*`. Values are language-neutral
 * (e.g. "AM5", "16 GB GDDR7"), which is how Vietnamese retailers present them too.
 */
export const specKeys = [
  "cpu", "gpu", "ram", "storage", "motherboard", "psu", "case", "cooler",
  "socket", "cores", "threads", "baseClock", "boostClock", "cache", "tdp",
  "chipset", "formFactor", "memoryType", "memorySlots", "vram", "recommendedPsu",
  "capacity", "speed", "latency", "kit", "interface", "readSpeed", "writeSpeed", "rpm",
  "wattage", "efficiency", "modular", "coolerType", "compatibility",
  "display", "refreshRate", "resolution", "panel", "responseTime",
  "chip", "camera", "battery", "os", "weight",
  "layout", "switches", "connection", "dpi", "sensor", "driver", "microphone", "size",
] as const;

export type SpecKey = (typeof specKeys)[number];

export type ProductSpecs = Partial<Record<SpecKey, string>>;

export type Brand = {
  slug: string;
  name: string;
};

export type Product = {
  id: string;
  slug: string;
  sku: string;
  category: CategoryKey;
  brand: string;
  name: string;
  summary: Localized;
  /** Selling price in VND (integer). */
  price: number;
  /** Original price in VND when discounted; must be greater than `price`. */
  compareAtPrice?: number;
  stock: number;
  sold: number;
  rating: number;
  reviewCount: number;
  warrantyMonths: number;
  featured?: boolean;
  /** ISO date the product was listed; drives "newest" sorting. */
  listedAt: string;
  specs: ProductSpecs;
  /** Public paths of product photos, first = main image. Empty → placeholder art. */
  images: string[];
};

/** Product plus resolved brand name, as returned to the UI. */
export type ProductView = Product & { brandName: string };

export const sortOptions = [
  "featured", "relevance", "newest", "priceAsc", "priceDesc", "bestSelling", "rating",
] as const;

export type SortOption = (typeof sortOptions)[number];

export type CatalogQuery = {
  category?: CategoryKey;
  q?: string;
  brands: string[];
  minPrice?: number;
  maxPrice?: number;
  inStock: boolean;
  sort: SortOption;
  page: number;
};

export type BrandFacet = { slug: string; name: string; count: number };

export type CatalogResult = {
  items: ProductView[];
  total: number;
  page: number;
  pageCount: number;
  pageSize: number;
  facets: {
    brands: BrandFacet[];
    price: { min: number; max: number } | null;
  };
};

/** Autocomplete payload returned by /api/search/suggest. */
export type Suggestions = {
  products: (Pick<ProductView, "slug" | "name" | "price" | "compareAtPrice" | "category" | "brandName" | "stock"> & {
    image?: string;
  })[];
  categories: { key: CategoryKey; slug: string }[];
};
