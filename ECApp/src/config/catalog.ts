import type { CategoryGroup, CategoryKey } from "./categories";
import type { SpecKey } from "@/lib/catalog/types";

export const PAGE_SIZE = 12;

/** Specs shown on product cards ("AM5 · 8 / 16"), most important first. */
export const cardSpecs: Record<CategoryKey, SpecKey[]> = {
  gamingPcs: ["cpu", "gpu"],
  laptops: ["cpu", "gpu", "chip"],
  smartphones: ["chip", "capacity"],
  cpus: ["socket", "boostClock", "cache"],
  gpus: ["vram", "interface"],
  motherboards: ["socket", "chipset", "formFactor"],
  ram: ["kit", "speed", "latency"],
  storage: ["interface", "readSpeed"],
  psus: ["wattage", "efficiency"],
  cases: ["formFactor"],
  coolers: ["coolerType"],
  monitors: ["size", "resolution", "refreshRate"],
  keyboards: ["layout", "connection"],
  mice: ["weight", "connection"],
  headsets: ["connection"],
  accessories: ["connection", "size"],
};

/** Price shortcuts per category group, in VND. `undefined` = open-ended. */
export type PriceRange = { min?: number; max?: number };

const M = 1_000_000;

export const pricePresets: Record<CategoryGroup, PriceRange[]> = {
  systems: [{ max: 15 * M }, { min: 15 * M, max: 25 * M }, { min: 25 * M, max: 40 * M }, { min: 40 * M }],
  components: [{ max: 3 * M }, { min: 3 * M, max: 8 * M }, { min: 8 * M, max: 20 * M }, { min: 20 * M }],
  peripherals: [{ max: 1 * M }, { min: 1 * M, max: 3 * M }, { min: 3 * M, max: 8 * M }, { min: 8 * M }],
};

/** Stock at or below this shows "only N left". */
export const LOW_STOCK_THRESHOLD = 5;
