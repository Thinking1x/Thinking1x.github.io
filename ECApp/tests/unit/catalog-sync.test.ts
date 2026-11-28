import { describe, expect, it } from "vitest";
import { categoryPaths } from "../../scripts/catalog-sync/config.ts";
import { extractProduct, parseSitemap } from "../../scripts/catalog-sync/extract.ts";
import { matchText, slugText, type MatchTarget } from "../../scripts/catalog-sync/match.ts";
import { isAllowed, parseRobots } from "../../scripts/catalog-sync/robots.ts";

const target = (name: string, brand: string, category: string, brandAliases?: string[]): MatchTarget => ({
  name,
  brand,
  brandAliases,
  pathHints: categoryPaths[category].hints,
  pathExcludes: categoryPaths[category].excludes,
});

/** URLs below are real sitemap entries from the retailers (Nov 2026). */
const matches = (t: MatchTarget, url: string) => {
  const slug = slugText(url)!;
  return matchText(t, slug.text, slug.path).ok;
};

describe("product ↔ URL matching", () => {
  const ultra7 = target("Intel Core Ultra 7 265K", "Intel", "cpus");
  it("keeps CPU suffixes distinct (265K ≠ 265 ≠ 265KF)", () => {
    expect(matches(ultra7, "https://gearvn.com/products/bo-vi-xu-ly-intel-core-ultra-7-265k")).toBe(true);
    expect(matches(ultra7, "https://www.anphatpc.com.vn/cpu-intel-core-ultra-7-265.html")).toBe(false);
    expect(matches(ultra7, "https://www.anphatpc.com.vn/cpu-intel-core-ultra-7-265kf.html")).toBe(false);
  });

  it("never matches a prebuilt PC that contains the part", () => {
    const cpu = target("AMD Ryzen 7 9800X3D", "AMD", "cpus");
    expect(matches(cpu, "https://www.anphatpc.com.vn/cpu-amd-ryzen-7-9800x3d.html")).toBe(true);
    expect(matches(cpu, "https://www.anphatpc.com.vn/pc-gaming-pro-pcap-amd-r7-9800x3d-rtx-5060ti-16gb.html")).toBe(false);
  });

  it("respects board-partner product lines and Ti/XT variants", () => {
    const prime = target("ASUS Prime GeForce RTX 5070 OC 12GB", "ASUS", "gpus");
    expect(matches(prime, "https://www.anphatpc.com.vn/vga-asus-prime-rtx-5070-12gb-gddr7-oc-edition-prime-rtx5070-o12g.html")).toBe(true);
    expect(matches(prime, "https://gearvn.com/products/card-man-hinh-asus-tuf-rtx5070-12g-gaming")).toBe(false);
    expect(matches(prime, "https://gearvn.com/products/card-man-hinh-asus-t1-geforce-rtx-5070-12gb-gddr7-oc-edition-t1-rtx5070-o12g-gaming")).toBe(false);
    const ventus = target("MSI GeForce RTX 5060 8G Ventus 2X OC", "MSI", "gpus");
    expect(matches(ventus, "https://gearvn.com/products/card-man-hinh-msi-geforce-rtx-5060-shadow-2x-oc-8gb")).toBe(false);
    expect(matches(ventus, "https://www.anphatpc.com.vn/vga-msi-geforce-rtx-5060-8g-ventus-2x-oc-v1.html")).toBe(true);
    const tuf = target("ASUS TUF Gaming GeForce RTX 5070 Ti OC 16GB", "ASUS", "gpus");
    expect(matches(tuf, "https://www.anphatpc.com.vn/vga-asus-tuf-gaming-rtx-5070-ti-16gb-gddr7-oc.html")).toBe(true);
    expect(matches(target("ASUS Prime GeForce RTX 5070 OC 12GB", "ASUS", "gpus"), "https://www.anphatpc.com.vn/vga-asus-tuf-gaming-rtx-5070-ti-16gb-gddr7-oc.html")).toBe(false);
  });

  it("does not confuse B650 with B650M, or WiFi with non-WiFi", () => {
    const board = target("ASUS TUF Gaming B650-Plus WiFi", "ASUS", "motherboards");
    expect(matches(board, "https://www.anphatpc.com.vn/mainboard-asus-tuf-gaming-b650-plus-wifi-ddr5.html")).toBe(true);
    expect(matches(board, "https://www.anphatpc.com.vn/mainboard-asus-tuf-gaming-b650m-plus-wifi-ddr5.html")).toBe(false);
    const ax = target("Gigabyte B760M Aorus Elite AX", "Gigabyte", "motherboards");
    expect(matches(ax, "https://gearvn.com/products/gigabyte-b760m-aorus-elite-ax-ddr5")).toBe(true);
    expect(matches(ax, "https://gearvn.com/products/gigabyte-b760m-aorus-elite-ax-ddr4")).toBe(false);
    expect(matches(ax, "https://www.anphatpc.com.vn/mainboard-gigabyte-b760m-aorus-elite-gen5-ddr5-gia-soc.html")).toBe(false);
  });

  it("requires model suffix letters (Z890-E ≠ Z890-F) but tolerates colour suffixes", () => {
    const z890 = target("ASUS ROG Strix Z890-E Gaming WiFi", "ASUS", "motherboards");
    expect(matches(z890, "https://gearvn.com/products/bo-mach-chu-asus-rog-strix-z890-e-gaming-wifi-ddr5")).toBe(true);
    expect(matches(z890, "https://gearvn.com/products/bo-mach-chu-asus-rog-strix-z890-f-gaming-wifi-ddr5")).toBe(false);
    const lg = target('LG UltraGear 27GR95QE OLED 240Hz', "LG", "monitors");
    expect(matches(lg, "https://www.anphatpc.com.vn/man-hinh-may-tinh-gaming-lg-ultragear-27gr95qe-b.html")).toBe(true);
  });

  it("treats screen sizes as optional and keeps monitors away from graphics cards", () => {
    const vg = target('ASUS TUF Gaming VG249Q3A 24"', "ASUS", "monitors");
    expect(matches(vg, "https://www.anphatpc.com.vn/man-hinh-gaming-asus-tuf-gaming-vg249q3a.html")).toBe(true);
    expect(matches(target("MSI MAG 274UPF 27\" 4K 144Hz", "MSI", "monitors"), "https://gearvn.com/products/card-man-hinh-msi-274upf")).toBe(false);
  });

  it("requires distinctive product names", () => {
    const lpx = target("Corsair Vengeance LPX DDR4 16GB (2×8GB) 3200MHz CL16", "Corsair", "ram");
    expect(matches(lpx, "https://www.anphatpc.com.vn/ram-corsair-dominator-platinum-rgb-16gb-2-x-8gb-ddr4-dram-3200mhz-c16-memory-kit-white-cmt16gx4m2c3200c16w.html")).toBe(false);
    const sl2 = target("Logitech G Pro X Superlight 2", "Logitech", "mice");
    expect(matches(sl2, "https://gearvn.com/products/chuot-logitech-g-pro-x-superlight-2-black")).toBe(true);
    expect(matches(sl2, "https://www.anphatpc.com.vn/chuot-logitech-g-pro-2-lightspeed-white.html")).toBe(false);
    const da = target("Razer DeathAdder V3", "Razer", "mice");
    expect(matches(da, "https://gearvn.com/products/chuot-razer-basilisk-v3")).toBe(false);
    expect(matches(da, "https://www.anphatpc.com.vn/chuot-razer-deathadder-v3.html")).toBe(true);
    const tkl = target("Logitech G Pro X TKL Lightspeed", "Logitech", "keyboards");
    expect(matches(tkl, "https://gearvn.com/products/ban-phim-logitech-g-pro-x-tkl-light-speed-tactile-switch-white")).toBe(true);
    expect(matches(tkl, "https://www.anphatpc.com.vn/ban-phim-co-logitech-g-pro-x-tkl-rapid-white.html")).toBe(false);
  });

  it("checks storage capacity, sizes and efficiency tiers", () => {
    const ssd = target("Samsung 990 Pro 1TB NVMe", "Samsung", "storage");
    expect(matches(ssd, "https://gearvn.com/products/o-cung-ssd-samsung-990-pro-1tb-pcie-gen4-nvme-mz-v9p1t0bw")).toBe(true);
    expect(matches(ssd, "https://gearvn.com/products/ssd-samsung-990-pro-2tb-m-2-pcie-gen-4-nvme-mz-v9p2t0bw")).toBe(false);
    expect(matches(ssd, "https://www.anphatpc.com.vn/o-cung-ssd-samsung-990-pro-1tb-heatsink-m.2-nvme-2280-pcie-gen4.0-x4-mz-v9p1t0cw.html")).toBe(false);
    const qck = target("SteelSeries QcK Heavy XXL", "SteelSeries", "accessories");
    expect(matches(qck, "https://www.anphatpc.com.vn/ban-di-chuot-steelseries-qck-heavy-medium.html")).toBe(false);
    const mwe = target("Cooler Master MWE Gold 650 V2 Full Modular", "Cooler Master", "psus");
    expect(matches(mwe, "https://www.anphatpc.com.vn/nguon-cooler-master-mwe-650-bronze-v2-230v-650w.html")).toBe(false);
  });

  it("reads '80 Plus' as a certification, not the Plus variant", () => {
    const rm = target("Corsair RM850x (2024) 850W", "Corsair", "psus");
    expect(matches(rm, "https://www.anphatpc.com.vn/nguon-may-tinh-corsair-rm850x-850w-atx-3.1-pcie-5.1-80-plus-gold-full-modul-cp-9020270-na.html")).toBe(true);
    expect(matches(rm, "https://gearvn.com/products/850w-gold-modular-corsair-rm850x-80-plus-gold")).toBe(true);
    // RM850x SHIFT is a different product (side connectors, different price).
    expect(matches(rm, "https://www.anphatpc.com.vn/nguon-may-tinh-corsair-rm850x-shift-white-atx-3.1-pcie-5.1-80-plus-gold-full-modul-cp-9020274-na.html")).toBe(false);
  });

  it("treats Hz/W as implied by the model code but rejects a conflicting value", () => {
    const g5 = target('Samsung Odyssey G5 27" QHD 165Hz', "Samsung", "monitors");
    expect(matchText(g5, "Màn hình Samsung Odyssey G5 LS27CG510 27 inch 2K 165Hz").ok).toBe(true);
    expect(matchText(g5, "Màn hình Samsung Odyssey G5 LS27DG502 27 inch 2K 180Hz").ok).toBe(false);
  });

  it("rejects a different screen size and honours per-product reject words", () => {
    const g5 = target('Samsung Odyssey G5 27" QHD 165Hz', "Samsung", "monitors");
    expect(matches(g5, "https://www.anphatpc.com.vn/man-hinh-may-tinh-samsung-odyssey-g5-lc34g55twwexxv-34-inch-wqhd-165hz-va-cong.html")).toBe(false);
    const kraken = { ...target("NZXT Kraken 360", "NZXT", "coolers"), reject: ["rgb", "elite"] };
    expect(matches(kraken, "https://gearvn.com/products/tan-nhiet-nuoc-nzxt-kraken-360-rgb")).toBe(false);
    expect(matches(kraken, "https://gearvn.com/products/tan-nhiet-nuoc-nzxt-kraken-360")).toBe(true);
  });

  it("rejects laptops with a different generation or GPU", () => {
    const legion = target("Lenovo Legion 5 Gen 10 (Ryzen 7 260 · RTX 5060)", "Lenovo", "laptops");
    expect(matches(legion, "https://www.anphatpc.com.vn/laptop-lenovo-legion-5-15ach6h-82ju00dgvn-ryzen-7-5800h-8gb-512gb-rtx-3060-6gb-15.6-inch-fhd-win-10-xam.html")).toBe(false);
    const acer = target("Acer Nitro V 15 ANV15-51 (i5-13420H · RTX 4050)", "Acer", "laptops");
    expect(matches(acer, "https://www.anphatpc.com.vn/laptop-acer-nitro-v-15-propanel-anv15-51-73uu-nh.qn9sv.00c.html")).toBe(false);
  });

  it("matches phones by alias brand and keeps Pro/Max apart", () => {
    const iphone = target("iPhone 16 128GB", "Apple", "smartphones", ["iphone", "macbook"]);
    expect(matches(iphone, "https://fptshop.com.vn/dien-thoai/iphone-16")).toBe(true);
    expect(matches(iphone, "https://fptshop.com.vn/dien-thoai/iphone-16-pro-max")).toBe(false);
    expect(matches(iphone, "https://fptshop.com.vn/dien-thoai/iphone-16e")).toBe(false);
    const s25 = target("Samsung Galaxy S25 Ultra 256GB", "Samsung", "smartphones");
    expect(matches(s25, "https://fptshop.com.vn/dien-thoai/samsung-galaxy-s25-ultra")).toBe(true);
    expect(matchText(s25, "Samsung Galaxy S25 Ultra 5G 12GB 256GB").ok).toBe(true);
  });

  it("accepts brand spelling variants in titles (G.Skill / Gskill)", () => {
    const kit = target("G.Skill Trident Z5 RGB DDR5 32GB (2×16GB) 6000MHz (CL36)", "G.Skill", "ram");
    expect(matchText(kit, "Ram Gskill Trident Z5 RGB 32GB (2x16GB) DDR5 6000Mhz Black (F5-6000J3636F16GX2-TZ5RK)").ok).toBe(true);
    expect(matchText(kit, "Ram Gskill Trident Z5 RGB 32GB (2x16GB) DDR5 5600Mhz Black").ok).toBe(false);
  });

  it("verifies scraped titles too", () => {
    const cpu = target("AMD Ryzen 7 9800X3D", "AMD", "cpus");
    expect(matchText(cpu, "CPU AMD Ryzen 7 9800X3D (AMD AM5 - 8 Core - 16 Thread - Base 4.7Ghz - Turbo 5.2Ghz - Cache 104MB)").ok).toBe(true);
    expect(matchText(cpu, "Bộ vi xử lý AMD Ryzen 7 9700X / 3.8GHz Boost 5.5GHz").ok).toBe(false);
  });
});

describe("robots.txt", () => {
  it("merges every * group, uses longest match and reads Crawl-delay", () => {
    const robots = parseRobots(
      ["User-agent: *", "Disallow: /admin/", "Disallow: /cart", "Crawl-delay: 5", "",
       "User-agent: CCBot", "Disallow: /", "", "User-agent: *", "Disallow: /tim", "Allow: /tim-hieu"].join("\n"),
      "ECAppCatalogSync",
    );
    expect(robots.crawlDelaySeconds).toBe(5);
    expect(isAllowed(robots, "/cpu-amd-ryzen-7-9800x3d.html")).toBe(true);
    expect(isAllowed(robots, "/cart/123")).toBe(false);
    expect(isAllowed(robots, "/tim?q=rtx")).toBe(false);
    expect(isAllowed(robots, "/tim-hieu/abc")).toBe(true);
  });

  it("supports wildcards, $ anchors and Content-Signal", () => {
    const robots = parseRobots(
      ["User-agent: *", "Content-Signal: search=yes,ai-train=no,use=reference", "Allow: /", "Disallow: /*?*", "Disallow: /*.sql$"].join("\n"),
      "ECAppCatalogSync",
    );
    expect(robots.contentSignal).toContain("use=reference");
    expect(isAllowed(robots, "/products/x")).toBe(true);
    expect(isAllowed(robots, "/products/x?ref=1")).toBe(false);
    expect(isAllowed(robots, "/dump.sql")).toBe(false);
    expect(isAllowed(robots, "/dump.sql.html")).toBe(true);
  });

  it("treats consecutive User-agent lines as one group", () => {
    const robots = parseRobots(["User-agent: *", "User-agent: Googlebot", "Disallow:", "Disallow: /*?"].join("\n"), "ECAppCatalogSync");
    expect(isAllowed(robots, "/iphone-16.html")).toBe(true);
    expect(isAllowed(robots, "/iphone-16.html?x=1")).toBe(false);
  });
});

describe("page extraction", () => {
  it("reads Product JSON-LD including @graph, arrays and string prices", () => {
    const html = `<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"BreadcrumbList"},
      {"@type":"Product","name":"CPU AMD Ryzen 7 9800X3D","image":["/a.jpg",{"url":"https://cdn.x/b.png"}],
       "brand":{"@type":"Brand","name":"AMD"},
       "offers":{"@type":"Offer","price":"13899000","priceCurrency":"VND","availability":"http://schema.org/InStock"}}]}</script>`;
    expect(extractProduct(html, "https://shop.vn/p/1")).toEqual({
      name: "CPU AMD Ryzen 7 9800X3D",
      price: 13_899_000,
      currency: "VND",
      inStock: true,
      images: ["https://shop.vn/a.jpg", "https://cdn.x/b.png"],
      brand: "AMD",
    });
  });

  it("ignores broken JSON-LD and pages without a priced Product", () => {
    expect(extractProduct(`<script type="application/ld+json">{oops</script>`, "https://x.vn")).toBeNull();
    expect(extractProduct(`<script type="application/ld+json">{"@type":"Product","name":"X","offers":{"price":0}}</script>`, "https://x.vn")).toBeNull();
  });

  it("parses sitemap indexes and URL sets", () => {
    expect(parseSitemap(`<sitemapindex><sitemap><loc>https://a/s1.xml</loc></sitemap></sitemapindex>`)).toEqual({ urls: [], sitemaps: ["https://a/s1.xml"] });
    expect(parseSitemap(`<urlset><url><loc> https://a/p?x=1&amp;y=2 </loc></url></urlset>`).urls).toEqual(["https://a/p?x=1&y=2"]);
  });
});
