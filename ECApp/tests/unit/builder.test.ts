import { describe, expect, it, vi } from "vitest";
import { buildSpecs } from "@/data/build-specs";
import { sampleProducts } from "@/data/sample-products";
import {
  buildStatus,
  checkBuild,
  conflictsFor,
  estimatedLoadW,
  missingSlots,
  recommendedPsuW,
  totalPrice,
} from "@/lib/builder/compatibility";
import { slotCategory, slotKeys, type Build, type BuilderPart, type BuildSpecs, type SlotKey } from "@/lib/builder/types";
import vi_ from "../../messages/vi.json";

vi.mock("server-only", () => ({}));

const part = <K extends SlotKey>(slug: string, spec: BuildSpecs[K], price = 1_000_000): BuilderPart<K> => ({
  slug, name: slug, brandName: "x", price, stock: 5, specLine: "", spec,
});

const am5Cpu = part<"cpu">("r7", { socket: "AM5", memory: ["DDR5"], igpu: true, powerW: 162 });
const fCpu = part<"cpu">("i5f", { socket: "LGA1700", memory: ["DDR4", "DDR5"], igpu: false, powerW: 148 });
const am5Board = part<"motherboard">("b650", { socket: "AM5", memory: "DDR5", formFactor: "ATX", ramSlots: 4 });
const lgaBoard = part<"motherboard">("z890", { socket: "LGA1851", memory: "DDR5", formFactor: "ATX", ramSlots: 4 });
const mitxBoard = part<"motherboard">("itx", { socket: "AM5", memory: "DDR5", formFactor: "Mini-ITX", ramSlots: 2 });
const ddr5 = part<"ram">("ddr5", { memory: "DDR5", modules: 2, capacityGb: 32, profiles: ["EXPO", "XMP"] });
const xmpOnly = part<"ram">("xmp", { memory: "DDR5", modules: 2, capacityGb: 64, profiles: ["XMP"] });
const ddr4 = part<"ram">("ddr4", { memory: "DDR4", modules: 2, capacityGb: 16, profiles: ["XMP"] });
const fourSticks = part<"ram">("4x", { memory: "DDR5", modules: 4, capacityGb: 64, profiles: ["EXPO"] });
const gpu5080 = part<"gpu">("5080", { powerW: 360, lengthMm: 338, recommendedPsuW: 850 });
const ssd = part<"storage">("ssd", { interface: "nvme" });
const psu850 = part<"psu">("850", { wattage: 850 });
const psu550 = part<"psu">("550", { wattage: 550 });
const atxCase = part<"case">("h5", { formFactors: ["ATX", "Micro-ATX", "Mini-ITX"], maxGpuLengthMm: 365, maxCoolerHeightMm: 165 });
const smallCase = part<"case">("sff", { formFactors: ["Mini-ITX"], maxGpuLengthMm: 300, maxCoolerHeightMm: 150 });
const airCooler = part<"cooler">("ak620", { sockets: ["AM5", "LGA1700", "LGA1851"], heightMm: 160, ratedW: 260 });

const full: Build = {
  cpu: am5Cpu, motherboard: am5Board, ram: ddr5, gpu: gpu5080, storage: ssd, psu: psu850, case: atxCase, cooler: airCooler,
};

const statusOf = (build: Build, id: string) => checkBuild(build).find((c) => c.id === id)?.status;

describe("compatibility checks", () => {
  it("passes a well-matched build", () => {
    const checks = checkBuild(full);
    expect(checks.filter((c) => c.status !== "ok")).toEqual([]);
    expect(buildStatus(full)).toBe("ok");
    expect(missingSlots(full)).toEqual([]);
  });

  it("rejects a CPU on a board with another socket", () => {
    expect(statusOf({ ...full, motherboard: lgaBoard }, "socket")).toBe("error");
    expect(buildStatus({ ...full, motherboard: lgaBoard })).toBe("error");
  });

  it("checks memory type against board and CPU, and module count against slots", () => {
    expect(statusOf({ ...full, ram: ddr4 }, "memory")).toBe("error");
    expect(statusOf({ ...full, ram: ddr4 }, "cpuMemory")).toBe("error");
    expect(statusOf({ ...full, motherboard: mitxBoard, ram: fourSticks }, "ramSlots")).toBe("error");
  });

  it("warns about XMP-only memory on AMD boards only", () => {
    expect(statusOf({ ...full, ram: xmpOnly }, "ramProfile")).toBe("warn");
    expect(statusOf({ ...full, cpu: { ...am5Cpu, spec: { ...am5Cpu.spec, socket: "LGA1851" } }, motherboard: lgaBoard, ram: xmpOnly }, "ramProfile")).toBeUndefined();
    expect(statusOf(full, "ramProfile")).toBeUndefined();
  });

  it("checks board form factor, GPU length and cooler height against the case", () => {
    const sff = { ...full, case: smallCase };
    expect(statusOf(sff, "formFactor")).toBe("error");
    expect(statusOf(sff, "gpuLength")).toBe("error");
    expect(statusOf(sff, "coolerHeight")).toBe("error");
  });

  it("sizes the power supply with headroom", () => {
    expect(estimatedLoadW(full)).toBe(162 + 360 + 70);
    expect(recommendedPsuW(full)).toBe(800); // 592 W × 1.3 = 770 → next 50 W
    expect(statusOf(full, "power")).toBe("ok");
    expect(statusOf({ ...full, psu: part<"psu">("650", { wattage: 650 }) }, "power")).toBe("warn");
    expect(statusOf({ ...full, psu: psu550 }, "power")).toBe("error");
    expect(statusOf({ ...full, psu: part<"psu">("750", { wattage: 750 }) }, "gpuPsu")).toBe("warn");
  });

  it("requires a graphics card for CPUs without integrated graphics", () => {
    const noGpu: Build = { ...full, cpu: fCpu, motherboard: { ...lgaBoard, spec: { ...lgaBoard.spec, socket: "LGA1700" } }, gpu: undefined };
    expect(statusOf(noGpu, "needsGpu")).toBe("error");
    expect(missingSlots(noGpu)).toContain("gpu");
    expect(missingSlots({ ...full, gpu: undefined })).not.toContain("gpu");
  });

  it("warns, but does not fail, without a cooler", () => {
    const build = { ...full, cooler: undefined };
    expect(statusOf(build, "noCooler")).toBe("warn");
    expect(buildStatus(build)).toBe("warn");
  });

  it("reports incomplete and empty builds", () => {
    expect(buildStatus({})).toBe("empty");
    expect(buildStatus({ cpu: am5Cpu })).toBe("incomplete");
  });

  it("explains why a candidate part is incompatible", () => {
    const build: Build = { cpu: am5Cpu, case: atxCase };
    expect(conflictsFor("motherboard", lgaBoard, build).map((c) => c.id)).toEqual(["socket"]);
    expect(conflictsFor("motherboard", am5Board, build)).toEqual([]);
    // Missing parts never block a choice.
    expect(conflictsFor("cpu", fCpu, {})).toEqual([]);
  });

  it("totals the price", () => {
    expect(totalPrice({ cpu: { ...am5Cpu, price: 5 }, ram: { ...ddr5, price: 7 } })).toBe(12);
  });

  it("only uses message keys that exist in the dictionaries", () => {
    const keys = new Set(Object.keys(vi_.builder.checks));
    const builds: Build[] = [full, { ...full, case: smallCase, ram: ddr4, psu: psu550 }, { cpu: fCpu }, { ...full, motherboard: mitxBoard, ram: fourSticks }];
    for (const b of builds) for (const c of checkBuild(b)) expect(keys.has(c.message), c.message).toBe(true);
  });
});

describe("builder data", () => {
  const bySlug = new Map(sampleProducts.map((p) => [p.slug, p]));

  it("only describes existing products, in the right category", () => {
    for (const [slug, spec] of Object.entries(buildSpecs)) {
      const product = bySlug.get(slug);
      expect(product, slug).toBeDefined();
      expect(product?.category, slug).toBe(slotCategory[spec.slot]);
    }
  });

  it("gives every component product compatibility data", () => {
    const builderCategories = new Set(Object.values(slotCategory));
    for (const p of sampleProducts.filter((x) => builderCategories.has(x.category))) {
      expect(buildSpecs[p.slug], p.slug).toBeDefined();
    }
  });

  it("can assemble at least one fully compatible build from the catalogue", async () => {
    const { getBuilderCatalog } = await import("@/lib/catalog/repository");
    const catalog = await getBuilderCatalog();
    for (const slot of slotKeys) expect(catalog[slot].length, slot).toBeGreaterThan(0);
    const cpu = catalog.cpu.find((c) => c.spec.socket === "AM5")!;
    const board = catalog.motherboard.find((m) => m.spec.socket === cpu.spec.socket)!;
    const build: Build = {
      cpu, motherboard: board, ram: catalog.ram[0], gpu: catalog.gpu[0], storage: catalog.storage[0],
      psu: catalog.psu.at(-1), case: catalog.case[0], cooler: catalog.cooler[0],
    };
    expect(checkBuild(build).filter((c) => c.status === "error")).toEqual([]);
    expect(missingSlots(build)).toEqual([]);
  });
});
