import type { CategoryKey } from "@/config/categories";

export const slotKeys = ["cpu", "motherboard", "ram", "gpu", "storage", "psu", "case", "cooler"] as const;
export type SlotKey = (typeof slotKeys)[number];

/** Which catalogue category fills each builder slot. */
export const slotCategory: Record<SlotKey, CategoryKey> = {
  cpu: "cpus",
  motherboard: "motherboards",
  ram: "ram",
  gpu: "gpus",
  storage: "storage",
  psu: "psus",
  case: "cases",
  cooler: "coolers",
};

/** Always required. GPU becomes required when the CPU has no integrated graphics. */
export const requiredSlots: SlotKey[] = ["cpu", "motherboard", "ram", "storage", "psu", "case"];

export type MemoryType = "DDR4" | "DDR5";
export type FormFactor = "ATX" | "Micro-ATX" | "Mini-ITX";

/** Structured compatibility data, per slot. */
export type BuildSpecs = {
  cpu: { socket: string; memory: MemoryType[]; igpu: boolean; powerW: number };
  motherboard: { socket: string; memory: MemoryType; formFactor: FormFactor; ramSlots: number };
  /** `profiles`: one-click overclock profiles (AMD EXPO / Intel XMP). */
  ram: { memory: MemoryType; modules: number; capacityGb: number; profiles: ("EXPO" | "XMP")[] };
  gpu: { powerW: number; lengthMm: number; recommendedPsuW?: number };
  storage: { interface: "nvme" | "sata" };
  psu: { wattage: number };
  case: { formFactors: FormFactor[]; maxGpuLengthMm: number; maxCoolerHeightMm: number };
  cooler: { sockets: string[]; heightMm: number; ratedW: number };
};

export type BuildSpec = { [K in SlotKey]: { slot: K } & BuildSpecs[K] }[SlotKey];

/** A product as the builder sees it (serialisable: passed to the client). */
export type BuilderPart<K extends SlotKey = SlotKey> = {
  slug: string;
  name: string;
  brandName: string;
  price: number;
  stock: number;
  image?: string;
  /** Short spec line, e.g. "AM5 · 5.2 GHz · 96 MB L3". */
  specLine: string;
  spec: BuildSpecs[K];
};

export type BuilderCatalog = { [K in SlotKey]: BuilderPart<K>[] };

/** Selected part per slot. */
export type Build = { [K in SlotKey]?: BuilderPart<K> };
