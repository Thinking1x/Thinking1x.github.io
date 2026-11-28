import type { BuildSpec } from "@/lib/builder/types";

/**
 * PC Builder compatibility data, keyed by product slug.
 *
 * Sockets, memory support, integrated graphics, form factors and PSU wattages are
 * manufacturer specifications. CPU `powerW` is the maximum package power (AMD PPT /
 * Intel PL2) used for PSU sizing; GPU `powerW` is NVIDIA's total board power.
 * GPU lengths and case/cooler clearances are APPROXIMATE (±10 mm) — verify against
 * the manufacturer page before relying on a tight fit. The builder says so to shoppers.
 */
export const buildSpecs: Record<string, BuildSpec> = {
  // CPUs
  "amd-ryzen-7-9800x3d": { slot: "cpu", socket: "AM5", memory: ["DDR5"], igpu: true, powerW: 162 },
  "amd-ryzen-5-9600x": { slot: "cpu", socket: "AM5", memory: ["DDR5"], igpu: true, powerW: 88 },
  "amd-ryzen-5-7500f": { slot: "cpu", socket: "AM5", memory: ["DDR5"], igpu: false, powerW: 88 },
  "intel-core-ultra-7-265k": { slot: "cpu", socket: "LGA1851", memory: ["DDR5"], igpu: true, powerW: 250 },
  "intel-core-ultra-5-245k": { slot: "cpu", socket: "LGA1851", memory: ["DDR5"], igpu: true, powerW: 159 },
  "intel-core-i5-14400f": { slot: "cpu", socket: "LGA1700", memory: ["DDR4", "DDR5"], igpu: false, powerW: 148 },

  // Motherboards
  "asus-tuf-gaming-b650-plus-wifi": { slot: "motherboard", socket: "AM5", memory: "DDR5", formFactor: "ATX", ramSlots: 4 },
  "gigabyte-b760m-aorus-elite-ax": { slot: "motherboard", socket: "LGA1700", memory: "DDR5", formFactor: "Micro-ATX", ramSlots: 4 },
  "asus-rog-strix-z890-e-gaming-wifi": { slot: "motherboard", socket: "LGA1851", memory: "DDR5", formFactor: "ATX", ramSlots: 4 },

  // Memory
  "kingston-fury-beast-ddr5-32gb-6000": { slot: "ram", memory: "DDR5", modules: 2, capacityGb: 32, profiles: ["EXPO", "XMP"] },
  "gskill-trident-z5-rgb-ddr5-32gb-6000": { slot: "ram", memory: "DDR5", modules: 2, capacityGb: 32, profiles: ["XMP"] }, // F5-…-TZ5RK = Intel XMP SKU
  "corsair-vengeance-rgb-ddr5-64gb-6000": { slot: "ram", memory: "DDR5", modules: 2, capacityGb: 64, profiles: ["XMP"] }, // Corsair: Intel XMP

  // Graphics cards (lengths approximate)
  "msi-geforce-rtx-5060-ventus-2x-oc-8g": { slot: "gpu", powerW: 145, lengthMm: 197, recommendedPsuW: 550 },
  "gigabyte-geforce-rtx-5060-ti-windforce-oc-16g": { slot: "gpu", powerW: 180, lengthMm: 210, recommendedPsuW: 600 },
  "asus-prime-geforce-rtx-5070-oc-12gb": { slot: "gpu", powerW: 250, lengthMm: 304, recommendedPsuW: 750 }, // ASUS spec page
  "asus-tuf-gaming-geforce-rtx-5070-ti-oc-16gb": { slot: "gpu", powerW: 300, lengthMm: 328, recommendedPsuW: 850 }, // ASUS spec page
  "msi-geforce-rtx-5080-16g-gaming-trio-oc": { slot: "gpu", powerW: 360, lengthMm: 338, recommendedPsuW: 850 },

  // Storage
  "samsung-990-pro-1tb": { slot: "storage", interface: "nvme" },
  "kingston-nv3-1tb": { slot: "storage", interface: "nvme" },
  "seagate-barracuda-2tb-7200rpm": { slot: "storage", interface: "sata" },

  // Power supplies
  "corsair-rm850x-2024": { slot: "psu", wattage: 850 },
  "msi-mag-a750gl-pcie5": { slot: "psu", wattage: 750 },

  // Cases (clearances approximate)
  "nzxt-h5-flow-2024": { slot: "case", formFactors: ["ATX", "Micro-ATX", "Mini-ITX"], maxGpuLengthMm: 410, maxCoolerHeightMm: 170 }, // NZXT spec page
  "lian-li-lancool-216": { slot: "case", formFactors: ["ATX", "Micro-ATX", "Mini-ITX"], maxGpuLengthMm: 392, maxCoolerHeightMm: 180 },

  // CPU coolers
  "deepcool-ak620": { slot: "cooler", sockets: ["AM5", "AM4", "LGA1700", "LGA1851"], heightMm: 160, ratedW: 260 },
};
