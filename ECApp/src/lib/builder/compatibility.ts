import type messages from "../../../messages/vi.json";
import { requiredSlots, type Build, type BuilderPart, type SlotKey } from "./types";

/** Keys under `builder.checks` in messages/*.json. */
export type CheckMessage = keyof (typeof messages)["builder"]["checks"];

/**
 * PC Builder compatibility engine. Pure functions: the same rules run in the
 * browser (live feedback) and in unit tests.
 */

export type CheckStatus = "ok" | "warn" | "error";

/** `message` is a key under `builder.checks.*`; `values` fill its ICU placeholders. */
export type Check = {
  id: string;
  status: CheckStatus;
  slots: SlotKey[];
  message: CheckMessage;
  values?: Record<string, string>;
};

/** Board, RAM, storage and fans on top of CPU + GPU. */
export const BASE_SYSTEM_POWER_W = 70;
/** PSU should cover the estimated load with this much headroom. */
export const PSU_HEADROOM = 1.3;

const n = (value: number) => String(Math.round(value));

export function estimatedLoadW(build: Build): number {
  return (build.cpu?.spec.powerW ?? 0) + (build.gpu?.spec.powerW ?? 0) + BASE_SYSTEM_POWER_W;
}

/** Recommended PSU size, rounded up to the next 50 W. */
export function recommendedPsuW(build: Build): number {
  return Math.ceil((estimatedLoadW(build) * PSU_HEADROOM) / 50) * 50;
}

export function checkBuild(build: Build): Check[] {
  const { cpu, motherboard: board, ram, gpu, psu, case: pcCase, cooler } = build;
  const checks: Check[] = [];
  const add = (check: Check) => checks.push(check);

  if (cpu && board) {
    const ok = cpu.spec.socket === board.spec.socket;
    add({
      id: "socket", status: ok ? "ok" : "error", slots: ["cpu", "motherboard"],
      message: ok ? "socketOk" : "socketError",
      values: { cpu: cpu.spec.socket, board: board.spec.socket },
    });
  }

  if (ram && board) {
    const ok = ram.spec.memory === board.spec.memory;
    add({
      id: "memory", status: ok ? "ok" : "error", slots: ["ram", "motherboard"],
      message: ok ? "memoryOk" : "memoryError",
      values: { ram: ram.spec.memory, board: board.spec.memory },
    });
    if (ram.spec.modules > board.spec.ramSlots) {
      add({
        id: "ramSlots", status: "error", slots: ["ram", "motherboard"], message: "slotsError",
        values: { modules: n(ram.spec.modules), slots: n(board.spec.ramSlots) },
      });
    }
  }

  // XMP-only kits run at JEDEC speed on AMD boards unless tuned by hand.
  if (ram && board && board.spec.socket.startsWith("AM") && !ram.spec.profiles.includes("EXPO")) {
    add({ id: "ramProfile", status: "warn", slots: ["ram", "motherboard"], message: "ramProfileWarn" });
  }

  if (cpu && ram && !cpu.spec.memory.includes(ram.spec.memory)) {
    add({ id: "cpuMemory", status: "error", slots: ["cpu", "ram"], message: "cpuMemoryError", values: { ram: ram.spec.memory } });
  }

  if (board && pcCase) {
    const ok = pcCase.spec.formFactors.includes(board.spec.formFactor);
    add({
      id: "formFactor", status: ok ? "ok" : "error", slots: ["motherboard", "case"],
      message: ok ? "formFactorOk" : "formFactorError", values: { formFactor: board.spec.formFactor },
    });
  }

  if (gpu && pcCase) {
    const ok = gpu.spec.lengthMm <= pcCase.spec.maxGpuLengthMm;
    add({
      id: "gpuLength", status: ok ? "ok" : "error", slots: ["gpu", "case"],
      message: ok ? "gpuLengthOk" : "gpuLengthError",
      values: { length: n(gpu.spec.lengthMm), max: n(pcCase.spec.maxGpuLengthMm) },
    });
  }

  if (cooler && cpu) {
    const ok = cooler.spec.sockets.includes(cpu.spec.socket);
    add({
      id: "coolerSocket", status: ok ? "ok" : "error", slots: ["cooler", "cpu"],
      message: ok ? "coolerSocketOk" : "coolerSocketError", values: { socket: cpu.spec.socket },
    });
    if (cooler.spec.ratedW < cpu.spec.powerW) {
      add({
        id: "coolerCapacity", status: "warn", slots: ["cooler", "cpu"], message: "coolerCapacityWarn",
        values: { rated: n(cooler.spec.ratedW), cpu: n(cpu.spec.powerW) },
      });
    }
  }

  if (cooler && pcCase) {
    const ok = cooler.spec.heightMm <= pcCase.spec.maxCoolerHeightMm;
    add({
      id: "coolerHeight", status: ok ? "ok" : "error", slots: ["cooler", "case"],
      message: ok ? "coolerHeightOk" : "coolerHeightError",
      values: { height: n(cooler.spec.heightMm), max: n(pcCase.spec.maxCoolerHeightMm) },
    });
  }

  if (psu && (cpu || gpu)) {
    const load = estimatedLoadW(build);
    const watts = psu.spec.wattage;
    const status: CheckStatus = watts >= load * PSU_HEADROOM ? "ok" : watts >= load ? "warn" : "error";
    add({
      id: "power", status, slots: ["psu", "cpu", "gpu"],
      message: status === "ok" ? "powerOk" : status === "warn" ? "powerWarn" : "powerError",
      values: {
        psu: n(watts),
        load: n(load),
        headroom: n((watts / load - 1) * 100),
        recommended: n(recommendedPsuW(build)),
      },
    });
    if (gpu?.spec.recommendedPsuW && watts < gpu.spec.recommendedPsuW) {
      add({ id: "gpuPsu", status: "warn", slots: ["psu", "gpu"], message: "gpuPsuWarn", values: { watts: n(gpu.spec.recommendedPsuW) } });
    }
  }

  if (cpu && !cpu.spec.igpu && !gpu) {
    add({ id: "needsGpu", status: "error", slots: ["cpu", "gpu"], message: "needsGpu" });
  }

  if (cpu && !cooler) {
    add({ id: "noCooler", status: "warn", slots: ["cooler"], message: "noCooler" });
  }

  return checks;
}

/** Required slots that are still empty (GPU counts when the CPU has no iGPU). */
export function missingSlots(build: Build): SlotKey[] {
  const required: SlotKey[] = [...requiredSlots];
  if (build.cpu && !build.cpu.spec.igpu) required.push("gpu");
  return required.filter((slot) => !build[slot]);
}

export type BuildStatus = "empty" | "incomplete" | "error" | "warn" | "ok";

export function buildStatus(build: Build, checks = checkBuild(build)): BuildStatus {
  if (Object.values(build).every((p) => !p)) return "empty";
  if (checks.some((c) => c.status === "error")) return "error";
  if (missingSlots(build).length) return "incomplete";
  if (checks.some((c) => c.status === "warn")) return "warn";
  return "ok";
}

/**
 * Errors a candidate part would cause with the parts already chosen in other
 * slots. Used to grey out incompatible options in the picker. ("needsGpu" is a
 * missing-part issue, not a conflict, so it never blocks a choice.)
 */
export function conflictsFor<K extends SlotKey>(slot: K, part: BuilderPart<K>, build: Build): Check[] {
  const trial = { ...build, [slot]: part } as Build;
  return checkBuild(trial).filter(
    (c) => c.status === "error" && c.id !== "needsGpu" && c.slots.includes(slot) && c.slots.some((s) => s !== slot && trial[s]),
  );
}

export function totalPrice(build: Build): number {
  return Object.values(build).reduce((sum, part) => sum + (part?.price ?? 0), 0);
}
