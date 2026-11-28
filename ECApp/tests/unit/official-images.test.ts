import { describe, expect, it, vi } from "vitest";
import { collectImageCandidates } from "../../scripts/catalog-sync/extract.ts";
import { pins, rejected } from "../../scripts/catalog-sync/official-picks.ts";
import { blocked, officialSources } from "../../scripts/catalog-sync/official-sources.ts";
import { sampleProducts } from "@/data/sample-products";

vi.mock("server-only", () => ({}));

const page = "https://brand.example/products/x";
const urls = (html: string, name: string, match: string[] = []) =>
  collectImageCandidates(html, page, name, match).map((c) => c.url);

describe("official image candidates", () => {
  it("keeps Logitech gallery URLs that contain a d_transparent.gif directive", () => {
    const src = "https://resource.logitechg.com/c_fill,q_auto,f_auto,dpr_1.0/d_transparent.gif/content/dam/gaming/en/products/pro-x-superlight-2/gallery-1.png";
    const html = `<script type="application/ld+json">{"@type":"Product","name":"PRO X SUPERLIGHT 2","image":["${src}"]}</script>`;
    expect(urls(html, "Logitech G Pro X Superlight 2")).toEqual([src]);
  });

  it("unwraps images hidden behind a resizing proxy", () => {
    const inner = "https://medias-p1.phoenix.razer.com/sys-master/h79/deathadder-v3-2-500x500.png";
    const html = `<img src="https://assets3.razerzone.com/abc=/300x300/${encodeURIComponent(inner)}">`;
    expect(urls(html, "Razer DeathAdder V3")).toContain(inner);
  });

  it("drops payment marks, logos and navigation tiles", () => {
    const html = [
      `<meta property="og:image" content="https://cdn.example/google-pay-mark.png">`,
      `<img src="https://cdn.example/brand-logo.png">`,
      `<img src="https://images.example/gnb/Shop_L1.png?$LazyLoad_Home_PNG$">`,
      `<img src="https://cdn.example/spacer.gif">`,
    ].join("");
    expect(urls(html, "Anything 123")).toEqual([]);
  });

  it("ranks files matching the part number first", () => {
    const html = `<img src="https://img.example/a/990-pro-front.png"><img src="https://img.example/p6pim/mz-v9p1t0bw/gallery-1.png">`;
    expect(urls(html, "Samsung 990 Pro 1TB", ["mz-v9p1t0"])[0]).toContain("mz-v9p1t0bw");
  });
});

describe("official photo data", () => {
  const slugs = new Set(sampleProducts.map((p) => p.slug));

  it("accounts for every product exactly once: official source, blocked or rejected", () => {
    for (const slug of slugs) {
      const places = [slug in officialSources, slug in blocked].filter(Boolean).length;
      expect(places, slug).toBe(1);
    }
  });

  it("only pins or rejects products that have an official source", () => {
    for (const slug of [...Object.keys(pins), ...Object.keys(rejected)]) expect(officialSources[slug], slug).toBeDefined();
    for (const slug of Object.keys(pins)) expect(rejected[slug], slug).toBeUndefined();
  });

  it("prefers official photos over shop photos", async () => {
    const { photoSource } = await import("@/lib/catalog/market-data");
    for (const slug of Object.keys(pins)) expect(photoSource(slug), slug).toBe("official");
    expect(photoSource("amd-ryzen-7-9800x3d")).toBe("shop");
  });
});
