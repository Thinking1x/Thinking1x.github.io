import {
  Cable,
  Cpu,
  Fan,
  Gamepad2,
  Headphones,
  HardDrive,
  Keyboard,
  Laptop,
  MemoryStick,
  Monitor,
  Mouse,
  Microchip,
  PcCase,
  Plug,
  Smartphone,
  CircuitBoard,
  type LucideIcon,
} from "lucide-react";

export type CategoryGroup = "systems" | "components" | "peripherals";

export type CategoryDefinition = {
  /** Message key under `categories.*` in messages/{locale}.json. */
  key: string;
  /** URL segment, shared by both locales: /vi/c/gpu, /en/c/gpu. */
  slug: string;
  group: CategoryGroup;
  icon: LucideIcon;
};

/**
 * Static category list used by navigation until the catalog moves into the
 * database (ROADMAP phase 2). Keep `key` in sync with the `categories` messages.
 */
export const categories = [
  { key: "gamingPcs", slug: "gaming-pc", group: "systems", icon: Gamepad2 },
  { key: "laptops", slug: "laptop", group: "systems", icon: Laptop },
  { key: "smartphones", slug: "smartphone", group: "systems", icon: Smartphone },
  { key: "cpus", slug: "cpu", group: "components", icon: Cpu },
  { key: "gpus", slug: "gpu", group: "components", icon: Microchip },
  { key: "motherboards", slug: "motherboard", group: "components", icon: CircuitBoard },
  { key: "ram", slug: "ram", group: "components", icon: MemoryStick },
  { key: "storage", slug: "storage", group: "components", icon: HardDrive },
  { key: "psus", slug: "psu", group: "components", icon: Plug },
  { key: "cases", slug: "case", group: "components", icon: PcCase },
  { key: "coolers", slug: "cooler", group: "components", icon: Fan },
  { key: "monitors", slug: "monitor", group: "peripherals", icon: Monitor },
  { key: "keyboards", slug: "keyboard", group: "peripherals", icon: Keyboard },
  { key: "mice", slug: "mouse", group: "peripherals", icon: Mouse },
  { key: "headsets", slug: "headset", group: "peripherals", icon: Headphones },
  { key: "accessories", slug: "accessories", group: "peripherals", icon: Cable },
] as const satisfies readonly CategoryDefinition[];

export type CategoryKey = (typeof categories)[number]["key"];

const bySlug = new Map<string, (typeof categories)[number]>(categories.map((c) => [c.slug, c]));

export function getCategoryBySlug(slug: string) {
  return bySlug.get(slug);
}

export function getCategoryByKey(key: CategoryKey) {
  return categories.find((c) => c.key === key)!;
}
