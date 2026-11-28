import { describe, expect, it } from "vitest";
import { categories } from "@/config/categories";
import { cardSpecs } from "@/config/catalog";
import { brands } from "@/data/brands";
import { sampleProducts } from "@/data/sample-products";
import market from "@/data/market-data.json";
import { parseCatalogParams, toSearchParams } from "@/lib/catalog/params";
import { discountPercent, pageWindow, runCatalogQuery } from "@/lib/catalog/query";
import { indexDocument, normalize, scoreDocument, tokenize } from "@/lib/catalog/search";
import type { CatalogQuery, ProductView } from "@/lib/catalog/types";

const view = (overrides: Partial<ProductView>): ProductView => ({
  id: "x", slug: "x", sku: "X", category: "gpus", brand: "asus", brandName: "ASUS", name: "X",
  summary: { vi: "", en: "" }, price: 1_000_000, stock: 10, sold: 0, rating: 4.5, reviewCount: 0,
  warrantyMonths: 36, listedAt: "2026-01-01", specs: {}, images: [], ...overrides,
});

const baseQuery: CatalogQuery = { brands: [], inStock: false, sort: "featured", page: 1 };

describe("search", () => {
  it("strips Vietnamese diacritics, including đ", () => {
    expect(normalize("Card đồ họa")).toBe("card do hoa");
    expect(normalize("Điện thoại")).toBe("dien thoai");
    expect(tokenize("  Ổ cứng   SSD/HDD ")).toEqual(["o", "cung", "ssd", "hdd"]);
  });

  it("matches without accents and without spaces", () => {
    const doc = indexDocument("ASUS TUF RTX 5070 Ti", [
      { text: "ASUS TUF RTX 5070 Ti", weight: 10 },
      { text: "Card đồ họa Graphics Cards", weight: 6 },
    ]);
    expect(scoreDocument(doc, tokenize("card do hoa"))).toBeGreaterThan(0);
    expect(scoreDocument(doc, tokenize("rtx5070"))).toBeGreaterThan(0);
    expect(scoreDocument(doc, tokenize("rtx 5080"))).toBe(0);
  });

  it("matches word starts, not arbitrary substrings", () => {
    const doc = indexDocument("GPU", [{ text: "16 GB VRAM thoải mái cho game", weight: 1 }]);
    expect(scoreDocument(doc, tokenize("thoai"))).toBeGreaterThan(0); // word start
    expect(scoreDocument(doc, tokenize("oai"))).toBe(0); // mid-word
    expect(scoreDocument(doc, tokenize("ram"))).toBe(0); // "VRAM" is not RAM
    expect(scoreDocument(doc, tokenize("vram"))).toBeGreaterThan(0);
  });

  it("requires every token to match", () => {
    const doc = indexDocument("Samsung 990 Pro", [{ text: "Samsung 990 Pro 1TB", weight: 10 }]);
    expect(scoreDocument(doc, tokenize("samsung 990"))).toBeGreaterThan(0);
    expect(scoreDocument(doc, tokenize("samsung iphone"))).toBe(0);
  });

  it("ranks name-prefix matches above mid-name matches", () => {
    const fields = (name: string) => [{ text: name, weight: 10 }];
    const prefix = indexDocument("RTX 5070", fields("RTX 5070"));
    const inner = indexDocument("PC with RTX 5070", fields("PC with RTX 5070"));
    expect(scoreDocument(prefix, tokenize("rtx 5070"))).toBeGreaterThan(scoreDocument(inner, tokenize("rtx 5070")));
  });
});

describe("URL params", () => {
  it("parses and normalises a full query", () => {
    const q = parseCatalogParams({ brand: "MSI,asus,msi", min: "20000000", max: "5000000", stock: "1", sort: "priceAsc", page: "3" });
    expect(q).toMatchObject({ brands: ["asus", "msi"], minPrice: 5_000_000, maxPrice: 20_000_000, inStock: true, sort: "priceAsc", page: 3 });
  });

  it("falls back to defaults on junk input", () => {
    const q = parseCatalogParams({ brand: "<script>", min: "abc", sort: "hack", page: "-4" });
    expect(q).toMatchObject({ brands: [], minPrice: undefined, sort: "featured", page: 1, inStock: false });
  });

  it("only allows relevance sorting with a search query", () => {
    expect(parseCatalogParams({ sort: "relevance" }).sort).toBe("featured");
    expect(parseCatalogParams({ q: "rtx" }).sort).toBe("relevance");
  });

  it("round-trips and omits defaults", () => {
    const q = parseCatalogParams({ brand: "msi,asus", max: "8000000", page: "2" });
    expect(toSearchParams(q).toString()).toBe("brand=asus%2Cmsi&max=8000000&page=2");
    expect(toSearchParams({ ...baseQuery }).toString()).toBe("");
    expect(parseCatalogParams(Object.fromEntries(toSearchParams(q)))).toEqual(q);
  });
});

describe("catalog query", () => {
  const products = [
    view({ id: "a", brand: "asus", brandName: "ASUS", price: 5_000_000, sold: 10, stock: 0 }),
    view({ id: "b", brand: "msi", brandName: "MSI", price: 15_000_000, sold: 50, featured: true }),
    view({ id: "c", brand: "msi", brandName: "MSI", price: 25_000_000, sold: 5, listedAt: "2026-06-01" }),
    view({ id: "d", brand: "gigabyte", brandName: "Gigabyte", price: 9_000_000, sold: 30 }),
  ].map((product) => ({ product, score: 0 }));

  const ids = (q: Partial<CatalogQuery>, pageSize = 12) =>
    runCatalogQuery(products, { ...baseQuery, ...q }, pageSize).items.map((p) => p.id);

  it("filters by brand, price and stock", () => {
    expect(ids({ brands: ["msi"] })).toEqual(["b", "c"]);
    expect(ids({ minPrice: 8_000_000, maxPrice: 20_000_000 }).sort()).toEqual(["b", "d"]);
    expect(ids({ inStock: true })).not.toContain("a");
  });

  it("sorts", () => {
    expect(ids({ sort: "priceAsc" })).toEqual(["a", "d", "b", "c"]);
    expect(ids({ sort: "priceDesc" })).toEqual(["c", "b", "d", "a"]);
    expect(ids({ sort: "newest" })[0]).toBe("c");
    // Featured: in-stock before sold-out, featured first.
    const featured = ids({ sort: "featured" });
    expect(featured[0]).toBe("b");
    expect(featured.at(-1)).toBe("a");
  });

  it("counts brand facets without applying the brand filter", () => {
    const { facets } = runCatalogQuery(products, { ...baseQuery, brands: ["asus"], minPrice: 8_000_000 }, 12);
    expect(facets.brands).toEqual([
      { slug: "msi", name: "MSI", count: 2 },
      { slug: "gigabyte", name: "Gigabyte", count: 1 },
      { slug: "asus", name: "ASUS", count: 0 }, // selected brand stays visible
    ]);
    expect(facets.price).toEqual({ min: 5_000_000, max: 25_000_000 });
  });

  it("paginates and clamps out-of-range pages", () => {
    const r = runCatalogQuery(products, { ...baseQuery, sort: "priceAsc", page: 99 }, 3);
    expect(r).toMatchObject({ page: 2, pageCount: 2, total: 4 });
    expect(r.items.map((p) => p.id)).toEqual(["c"]);
  });

  it("computes discount percentages", () => {
    expect(discountPercent({ price: 750, compareAtPrice: 1000 })).toBe(25);
    expect(discountPercent({ price: 1000 })).toBe(0);
    expect(discountPercent({ price: 1000, compareAtPrice: 900 })).toBe(0);
  });

  it("builds page windows with gaps", () => {
    expect(pageWindow(1, 1)).toEqual([1]);
    expect(pageWindow(5, 12)).toEqual([1, "gap", 4, 5, 6, "gap", 12]);
    expect(pageWindow(2, 4)).toEqual([1, 2, 3, 4]);
  });
});

describe("sample data integrity", () => {
  const brandSlugs = new Set(brands.map((b) => b.slug));

  it("has unique ids, slugs and SKUs", () => {
    for (const field of ["id", "slug", "sku"] as const) {
      const values = sampleProducts.map((p) => p[field]);
      expect(new Set(values).size, field).toBe(values.length);
    }
  });

  it("uses known brands, URL-safe slugs and valid prices", () => {
    for (const p of sampleProducts) {
      expect(brandSlugs.has(p.brand), `${p.slug} brand`).toBe(true);
      expect(p.slug, p.slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(Number.isInteger(p.price) && p.price > 0, `${p.slug} price`).toBe(true);
      if (p.compareAtPrice !== undefined) expect(p.compareAtPrice, `${p.slug} compareAt`).toBeGreaterThan(p.price);
      expect(p.summary.vi && p.summary.en, `${p.slug} summary`).toBeTruthy();
      expect(p.rating).toBeGreaterThanOrEqual(0);
      expect(p.rating).toBeLessThanOrEqual(5);
    }
  });

  it("fills at least one card spec for every product", () => {
    for (const { key } of categories) {
      for (const p of sampleProducts.filter((x) => x.category === key)) {
        expect(cardSpecs[key].some((s) => p.specs[s]), `${p.slug} card specs`).toBe(true);
      }
    }
  });

  it("only lists products that have a real photo (store rule)", () => {
    const photos = market.products as Record<string, { images: unknown[] }>;
    for (const p of sampleProducts) expect(photos[p.slug]?.images.length ?? 0, p.slug).toBeGreaterThan(0);
  });
});
