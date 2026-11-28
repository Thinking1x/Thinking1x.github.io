import type { SourceId } from "./config.ts";

/**
 * Per-product corrections for the matcher, keyed by our product slug.
 *
 * - matchName: a more precise name to match on (e.g. the manufacturer model code).
 * - reject:    extra words that mean "a different product" for this item only.
 * - urls:      pin product page(s) for a source, or `null` to never use that source.
 *              With several pages, all are collected (e.g. one has the price, one the photo).
 *
 * Prefer adding a rule here over loosening the matcher for everyone.
 */
export const overrides: Record<
  string,
  { matchName?: string; reject?: string[]; urls?: Partial<Record<SourceId, string | string[] | null>> }
> = {
  // "Odyssey G5" covers 27", 32" and 34" models; the model code pins the 27" QHD one.
  "samsung-odyssey-g5-27-qhd-165hz": { matchName: "Samsung Odyssey G5 LS27CG510" },
  // The RGB editions are newer, differently priced products.
  "nzxt-kraken-360": { reject: ["rgb", "elite"] },
  "lian-li-o11-dynamic-evo": { reject: ["rgb", "xl"] },
  // RAM kits: part numbers live in the URL, not the slug words, so pin the exact listings.
  "kingston-fury-beast-ddr5-32gb-6000": {
    urls: {
      // Same kit listed twice: the -32WP page has the price, the -32 page has the photo.
      anphat: [
        "https://www.anphatpc.com.vn/ram-kingston-fury-beast-32gb-2x16gb-ddr5-6000mhz-kf560c36bbe2k2-32wp-amd-expo-intel-xmp.html",
        "https://www.anphatpc.com.vn/ram-kingston-fury-beast-32gb-2x16gb-ddr5-6000mhz-kf560c36bbe2k2-32-amd-expo-intel-xmp.html",
      ],
      gearvn: null,
    },
  },
  "gskill-trident-z5-rgb-ddr5-32gb-6000": {
    urls: {
      anphat: "https://www.anphatpc.com.vn/ram-gskill-trident-z5-rgb-32gb-2x16gb-ddr5-6000mhz-black-f5-6000j3636f16gx2-tz5rk.html",
      gearvn: null,
    },
  },
  "corsair-vengeance-rgb-ddr5-64gb-6000": {
    urls: {
      gearvn: "https://gearvn.com/products/ram-corsair-vengeance-rgb-64gb-2x32gb-6000mhz-ddr5-cmh64gx5m2d6000c40",
      anphat: null,
    },
  },
};
