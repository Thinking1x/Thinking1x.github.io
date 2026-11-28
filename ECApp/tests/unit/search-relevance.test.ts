import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { listProducts, getSuggestions } = await import("@/lib/catalog/repository");
const { parseCatalogParams } = await import("@/lib/catalog/params");

const search = async (q: string) =>
  (await listProducts(parseCatalogParams({ q }))).items.map((p) => `${p.category}:${p.name}`);

describe("search relevance on the sample catalogue", () => {
  it("finds phones for an accent-free Vietnamese query", async () => {
    const results = await search("dien thoai samsung");
    expect(results.length).toBeGreaterThan(0);
    expect(results.every((r) => r.startsWith("smartphones:"))).toBe(true);
  });

  it("finds graphics cards by Vietnamese category name", async () => {
    const results = await search("card do hoa");
    const gpus = results.filter((r) => r.startsWith("gpus:")).length;
    expect(gpus).toBeGreaterThan(0);
    expect(results.slice(0, gpus).every((r) => r.startsWith("gpus:"))).toBe(true);
  });

  it("matches model numbers typed without spaces", async () => {
    expect((await search("rtx5070"))[0]).toMatch(/RTX 5070/);
    expect((await search("9800x3d"))[0]).toBe("cpus:AMD Ryzen 7 9800X3D");
  });

  it("suggests categories and products", async () => {
    const s = await getSuggestions("tai nghe");
    expect(s.categories.map((c) => c.key)).toContain("headsets");
    expect(s.products.length).toBeGreaterThan(0);
  });
});
