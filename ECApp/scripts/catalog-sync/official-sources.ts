/**
 * Official (manufacturer) product pages used for product photos, keyed by our slug.
 * Found 2026-11-28 by searching each brand's own domain; every host's robots.txt
 * allows these pages.
 *
 * `images` pins the exact files after visual review (`npm run catalog:images --
 * --discover` writes a contact sheet). Without pins the tool picks automatically,
 * which is only meant for discovery.
 *
 * Blocked for automated access (robots.txt or a 403/connection refusal at the edge):
 * AMD, MSI, Gigabyte, Kingston, Seagate, Lenovo, Noctua and G.Skill. Intel publishes no
 * product photos on its product pages. Do not work around this; ask the
 * brand or your distributor for images instead (see `blocked` below).
 */

export type OfficialSource = {
  /** Brand that owns the images (shown in provenance). */
  owner: string;
  page: string;
  images?: string[];
  /** Why this page rather than an exact-model page, when relevant. */
  note?: string;
  /** Tokens that identify this product's image files (part numbers, model codes). */
  match?: string[];
  /** The page builds its gallery with JavaScript: render it in a headless browser. */
  render?: boolean;
};

export const officialSources: Record<string, OfficialSource> = {
  // CPUs

  // Motherboards
  "asus-tuf-gaming-b650-plus-wifi": { owner: "ASUS", page: "https://www.asus.com/motherboards-components/motherboards/tuf-gaming/tuf-gaming-b650-plus-wifi/" },
  "asus-rog-strix-z890-e-gaming-wifi": { owner: "ASUS", page: "https://rog.asus.com/motherboards/rog-strix/rog-strix-z890-e-gaming-wifi/" },

  // Graphics cards
  "asus-prime-geforce-rtx-5070-oc-12gb": { owner: "ASUS", page: "https://www.asus.com/motherboards-components/graphics-cards/prime/prime-rtx5070-o12g/" },
  "asus-tuf-gaming-geforce-rtx-5070-ti-oc-16gb": { owner: "ASUS", page: "https://www.asus.com/ch-en/motherboards-components/graphics-cards/tuf-gaming/tuf-rtx5070ti-o16g-gaming/" },

  // Memory
  "corsair-vengeance-rgb-ddr5-64gb-6000": { owner: "Corsair", page: "https://www.corsair.com/us/en/p/memory/cmh64gx5m2d6000c40/vengeance-rgb-64gb-2x32gb-ddr5-dram-6000mt-s-cl40-memory-kit-black-cmh64gx5m2d6000c40" },

  // Storage
  "samsung-990-pro-1tb": { owner: "Samsung", page: "https://www.samsung.com/uk/memory-storage/nvme-ssd/990-pro-1tb-nvme-pcie-gen-4-mz-v9p1t0bw/", match: ["mz-v9p1t0", "990-pro"] },

  // Power supplies
  "corsair-rm850x-2024": { owner: "Corsair", page: "https://www.corsair.com/us/en/p/psu/cp-9020270-na/rmx-series-rm850x-fully-modular-power-supply-cp-9020270-na" },

  // Cases
  "nzxt-h5-flow-2024": { owner: "NZXT", page: "https://nzxt.com/en-intl/products/h5-flow", render: true, match: ["h5-flow", "h5flow"] },
  "lian-li-lancool-216": { owner: "Lian Li", page: "https://lian-li.com/product/lancool-216/" },

  // Coolers
  "deepcool-ak620": { owner: "DeepCool", page: "https://www.deepcool.com/products/Cooling/cpuaircoolers/AK620-High-Performance-CPU-Cooler-1700-AM5/2021/13067.shtml" },

  // Laptops (ASUS publishes series pages, not retail-config pages)
  "asus-rog-strix-g16-g614jv": { owner: "ASUS", page: "https://rog.asus.com/us/laptops/rog-strix/rog-strix-g16-2023-series/", note: "ROG Strix G16 (2023) series page; G614JV is a configuration of this chassis." },
  "asus-tuf-gaming-a15-fa507nv": { owner: "ASUS", page: "https://www.asus.com/us/laptops/for-gaming/tuf-gaming/asus-tuf-gaming-a15-2023/", note: "TUF Gaming A15 (2023) series page; FA507NV is a configuration of this chassis." },

  // Phones
  "iphone-16-128gb": { owner: "Apple", page: "https://www.apple.com/iphone-16/specs/" },
  "samsung-galaxy-s25-ultra-256gb": { owner: "Samsung", page: "https://www.samsung.com/uk/smartphones/galaxy-s25-ultra/buy/", match: ["sm-s938", "s938"] },

  // Monitors
  "asus-tuf-gaming-vg249q3a": { owner: "ASUS", page: "https://www.asus.com/displays-desktops/monitors/tuf-gaming/tuf-gaming-vg249q3a/" },
  "lg-ultragear-27gr95qe-oled-240hz": { owner: "LG", page: "https://www.lg.com/uk/monitors/gaming/27gr95qe-b/", match: ["27gr95qe"] },

  // Keyboards
  "akko-5075b-plus": { owner: "Akko", page: "https://en.akkogear.com/product/world-tour-vietnam-5075b-plus-mechanical-keyboard/", note: "World Tour Vietnam edition, the edition sold locally." },
  "logitech-g-pro-x-tkl-lightspeed": { owner: "Logitech", page: "https://www.logitechg.com/en-us/shop/p/pro-x-tkl-wireless-keyboard" },
  "razer-huntsman-v3-pro-tkl": { owner: "Razer", page: "https://www.razer.com/gaming-keyboards/razer-huntsman-v3-pro-tenkeyless" },

  // Mice
  "logitech-g102-lightsync": { owner: "Logitech", page: "https://www.logitechg.com/en-in/shop/p/g102-lightsync-rgb-gaming-mouse" },
  "logitech-g-pro-x-superlight-2": { owner: "Logitech", page: "https://www.logitechg.com/en-us/shop/p/pro-x2-superlight-wireless-mouse" },
  "razer-deathadder-v3": { owner: "Razer", page: "https://www.razer.com/gaming-mice/razer-deathadder-v3" },

  // Headsets
  "hyperx-cloud-iii": { owner: "HyperX", page: "https://hyperx.com/products/hyperx-cloud-iii-wired-gaming-headset" },
  "razer-blackshark-v2-x": { owner: "Razer", page: "https://www.razer.com/gaming-headsets/razer-blackshark-v2-x" },
};

/** Products whose manufacturer site does not allow automated access. */
export const blocked: Record<string, string> = {
  "amd-ryzen-7-9800x3d": "amd.com refuses connections from automated clients",
  "amd-ryzen-5-9600x": "amd.com refuses connections from automated clients",
  "amd-ryzen-5-7500f": "amd.com refuses connections from automated clients",
  "msi-geforce-rtx-5060-ventus-2x-oc-8g": "msi.com returns 403 to automated clients",
  "msi-geforce-rtx-5080-16g-gaming-trio-oc": "msi.com returns 403 to automated clients",
  "msi-mag-a750gl-pcie5": "msi.com returns 403 to automated clients",
  "msi-katana-15-b13vfk": "msi.com returns 403 to automated clients",
  "gigabyte-geforce-rtx-5060-ti-windforce-oc-16g": "gigabyte.com returns 403 to automated clients",
  "gigabyte-b760m-aorus-elite-ax": "gigabyte.com returns 403 to automated clients",
  "gskill-trident-z5-rgb-ddr5-32gb-6000": "gskill.com robots.txt: Disallow: /",
  "kingston-fury-beast-ddr5-32gb-6000": "kingston.com product pages return 403 to automated clients",
  "kingston-nv3-1tb": "kingston.com / shop.kingston.com return 403 to automated clients",
  "seagate-barracuda-2tb-7200rpm": "seagate.com refuses connections from automated clients",
  "intel-core-ultra-7-265k": "intel.com product pages publish only brand badges, no product photo",
  "intel-core-ultra-5-245k": "intel.com product pages publish only brand badges, no product photo",
  "intel-core-i5-14400f": "intel.com product pages publish only brand badges, no product photo",
};
