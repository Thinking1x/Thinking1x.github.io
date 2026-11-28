"use client";

import { CircleAlert, CircleCheck, CircleX, Link2, Phone, Plus, RotateCcw, X } from "lucide-react";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { useFormatter, useTranslations } from "next-intl";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { getCategoryByKey } from "@/config/categories";
import { siteConfig } from "@/config/site";
import { Link } from "@/i18n/navigation";
import {
  buildStatus,
  checkBuild,
  estimatedLoadW,
  missingSlots,
  recommendedPsuW,
  totalPrice,
  type Check,
  type CheckStatus,
} from "@/lib/builder/compatibility";
import { requiredSlots, slotCategory, slotKeys, type Build, type BuilderCatalog, type BuilderPart, type SlotKey } from "@/lib/builder/types";
import { cn } from "@/lib/utils";
import { PartPicker } from "./part-picker";

const STORAGE_KEY = "ecapp:pc-build";
type Selection = Partial<Record<SlotKey, string>>;

/** Keeps only slugs that exist in the given slot. */
function sanitize(raw: Record<string, unknown>, catalog: BuilderCatalog): Selection {
  const out: Selection = {};
  for (const slot of slotKeys) {
    const slug = raw[slot];
    if (typeof slug === "string" && (catalog[slot] as BuilderPart[]).some((p) => p.slug === slug)) out[slot] = slug;
  }
  return out;
}

/** URL first (shared links), then the build saved in this browser. */
function initialSelection(params: URLSearchParams, catalog: BuilderCatalog): Selection {
  const fromUrl = sanitize(Object.fromEntries(params), catalog);
  if (Object.keys(fromUrl).length || typeof window === "undefined") return fromUrl;
  try {
    return sanitize(JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}"), catalog);
  } catch {
    return {};
  }
}

const statusIcon: Record<CheckStatus, typeof CircleCheck> = { ok: CircleCheck, warn: CircleAlert, error: CircleX };
const statusColor: Record<CheckStatus, string> = { ok: "text-success", warn: "text-warning", error: "text-destructive" };

export function PcBuilder({ catalog }: { catalog: BuilderCatalog }) {
  const t = useTranslations("builder");
  const tc = useTranslations("builder.checks");
  const format = useFormatter();
  const searchParams = useSearchParams();
  const [selection, setSelection] = useState<Selection>(() => initialSelection(searchParams, catalog));
  const [pickerSlot, setPickerSlot] = useState<SlotKey | null>(null);
  const [copied, setCopied] = useState(false);

  const build = useMemo(() => {
    const result: Record<string, BuilderPart | undefined> = {};
    for (const slot of slotKeys) {
      result[slot] = (catalog[slot] as BuilderPart[]).find((p) => p.slug === selection[slot]);
    }
    return result as Build;
  }, [catalog, selection]);

  const checks = useMemo(() => checkBuild(build), [build]);
  const status = buildStatus(build, checks);
  const missing = missingSlots(build);
  const load = estimatedLoadW(build);
  const total = totalPrice(build);
  const chosenCount = slotKeys.filter((s) => build[s]).length;
  const requiredCount = requiredSlots.length + (build.cpu && !build.cpu.spec.igpu ? 1 : 0);

  // Mirror the build into the URL (shareable) and this browser (survives navigation).
  useEffect(() => {
    const params = new URLSearchParams();
    for (const slot of slotKeys) if (selection[slot]) params.set(slot, selection[slot]!);
    const qs = params.toString();
    window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(selection));
  }, [selection]);

  function select(slot: SlotKey, part: BuilderPart) {
    setSelection((s) => ({ ...s, [slot]: part.slug }));
    setPickerSlot(null);
  }

  function remove(slot: SlotKey) {
    setSelection((s) => {
      const next = { ...s };
      delete next[slot];
      return next;
    });
  }

  async function copyLink() {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const worstFor = (slot: SlotKey): CheckStatus | null => {
    const related = checks.filter((c) => c.slots.includes(slot) && build[slot]);
    if (related.some((c) => c.status === "error")) return "error";
    if (related.some((c) => c.status === "warn")) return "warn";
    return null;
  };

  const psu = build.psu?.spec.wattage;
  const utilisation = psu ? Math.min(load / psu, 1) : 0;
  const powerCheck = checks.find((c) => c.id === "power");

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]">
      {/* grid-cols-1 = minmax(0, 1fr): keeps long names from widening the page on mobile. */}
      <ol className="flex flex-col gap-3" aria-label={t("title")}>
        {slotKeys.map((slot) => {
          const part = build[slot] as BuilderPart | undefined;
          const Icon = getCategoryByKey(slotCategory[slot]).icon;
          const optional = !requiredSlots.includes(slot) && !(slot === "gpu" && build.cpu && !build.cpu.spec.igpu);
          const flag = worstFor(slot);
          return (
            <li
              key={slot}
              className={cn(
                "flex items-center gap-4 rounded-lg border bg-card p-3 sm:p-4",
                flag === "error" && "border-destructive/60",
                flag === "warn" && "border-warning/60",
              )}
            >
              <div className="flex w-24 shrink-0 items-center gap-2 sm:w-36 sm:gap-2.5">
                <Icon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                <div className="min-w-0">
                  <p className="text-sm font-semibold">{t(`slots.${slot}`)}</p>
                  {optional && <p className="text-xs text-muted-foreground">{t("optional")}</p>}
                </div>
              </div>

              {part ? (
                <>
                  <span className="relative hidden size-14 shrink-0 overflow-hidden rounded-md border bg-white sm:block">
                    {part.image && <Image src={part.image} alt="" fill sizes="56px" className="object-contain p-1" />}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <Link
                      href={`/p/${part.slug}`}
                      className="line-clamp-2 text-sm leading-snug font-medium hover:underline"
                      aria-label={t("viewProduct", { name: part.name })}
                    >
                      {part.name}
                    </Link>
                    {part.specLine && <span className="truncate font-mono text-[11px] text-muted-foreground">{part.specLine}</span>}
                    <span className="tabular text-sm font-semibold">{format.number(part.price, "vnd")}</span>
                  </div>
                  <div className="flex shrink-0 flex-col gap-1 sm:flex-row">
                    <Button variant="outline" size="sm" onClick={() => setPickerSlot(slot)}>
                      {t("change")}
                    </Button>
                    <Button variant="ghost" size="icon-sm" onClick={() => remove(slot)} aria-label={t("remove", { name: part.name })}>
                      <X aria-hidden />
                    </Button>
                  </div>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setPickerSlot(slot)}
                  className="flex flex-1 items-center justify-center gap-2 rounded-md border border-dashed px-3 py-3 text-sm font-medium text-muted-foreground transition-colors hover:border-foreground/40 hover:text-foreground"
                >
                  <Plus className="size-4" aria-hidden />
                  {t("choose", { slot: t(`slots.${slot}`) })}
                </button>
              )}
            </li>
          );
        })}
      </ol>

      <aside aria-labelledby="build-summary" className="lg:sticky lg:top-32 lg:self-start">
        <div className="flex flex-col gap-5 rounded-lg border bg-card p-5">
          <div>
            <h2 id="build-summary" className="text-lg font-bold tracking-tight">
              {t("summary")}
            </h2>
            <p className="tabular text-sm text-muted-foreground">
              {t("partsCount", { count: String(chosenCount), total: String(requiredCount) })}
            </p>
          </div>

          <div>
            <p className="text-sm text-muted-foreground">{t("total")}</p>
            <p className="tabular text-3xl font-bold tracking-tight" data-total={total}>
              {format.number(total, "vnd")}
            </p>
          </div>

          <div aria-live="polite">
            <p
              className={cn(
                "flex items-center gap-2 text-sm font-semibold",
                status === "ok" && "text-success",
                status === "warn" && "text-warning",
                status === "error" && "text-destructive",
                (status === "incomplete" || status === "empty") && "text-muted-foreground",
              )}
              data-status={status}
            >
              {status === "ok" && <CircleCheck className="size-4" aria-hidden />}
              {status === "warn" && <CircleAlert className="size-4" aria-hidden />}
              {status === "error" && <CircleX className="size-4" aria-hidden />}
              {t(`status.${status}`, { count: String(missing.length) })}
            </p>
            {status === "incomplete" && (
              <p className="mt-1 text-xs text-muted-foreground">
                {t("missing", { slots: missing.map((s) => t(`slots.${s}`)).join(", ") })}
              </p>
            )}
          </div>

          {(build.cpu || build.gpu) && (
            <div>
              <div className="flex items-baseline justify-between text-sm">
                <span className="text-muted-foreground">{t("estimatedPower")}</span>
                <span className="tabular font-medium">
                  {psu ? t("loadOf", { load: String(load), psu: String(psu) }) : `~${load} W`}
                </span>
              </div>
              {psu && (
                <div
                  className="mt-2 h-2 overflow-hidden rounded-full bg-muted"
                  role="meter"
                  aria-valuemin={0}
                  aria-valuemax={psu}
                  aria-valuenow={load}
                  aria-label={t("estimatedPower")}
                >
                  <div
                    className={cn(
                      "h-full rounded-full transition-[width]",
                      powerCheck?.status === "error" ? "bg-destructive" : powerCheck?.status === "warn" ? "bg-warning" : "bg-success",
                    )}
                    style={{ width: `${utilisation * 100}%` }}
                  />
                </div>
              )}
              <p className="mt-1.5 text-xs text-muted-foreground">{t("recommendedPsu", { watts: String(recommendedPsuW(build)) })}</p>
            </div>
          )}

          {checks.length > 0 ? (
            <ul className="flex flex-col gap-2 border-t pt-4">
              {[...checks]
                .sort((a, b) => order(a) - order(b))
                .map((check) => {
                  const Icon = statusIcon[check.status];
                  return (
                    <li key={check.id} className="flex gap-2 text-sm" data-check={check.id} data-check-status={check.status}>
                      <Icon className={cn("mt-0.5 size-4 shrink-0", statusColor[check.status])} aria-hidden />
                      <span>{tc(check.message, check.values)}</span>
                    </li>
                  );
                })}
            </ul>
          ) : (
            <p className="border-t pt-4 text-sm text-muted-foreground">{t("empty")}</p>
          )}

          <div className="flex flex-col gap-2 border-t pt-4">
            <Button asChild className="bg-brand text-brand-foreground hover:bg-brand/90" disabled={chosenCount === 0}>
              <a href={`tel:${siteConfig.supportPhone.replace(/\s/g, "")}`}>
                <Phone aria-hidden />
                {t("callToOrder", { phone: siteConfig.supportPhone })}
              </a>
            </Button>
            <div className="flex flex-col gap-2">
              <Button variant="outline" size="sm" onClick={copyLink} disabled={chosenCount === 0}>
                <Link2 aria-hidden />
                <span aria-live="polite">{copied ? t("copied") : t("share")}</span>
              </Button>
              <Button variant="ghost" size="sm" onClick={() => setSelection({})} disabled={chosenCount === 0}>
                <RotateCcw aria-hidden />
                {t("reset")}
              </Button>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">{t("disclaimer")}</p>
        </div>
      </aside>

      <PartPicker
        slot={pickerSlot}
        parts={pickerSlot ? (catalog[pickerSlot] as BuilderPart[]) : []}
        build={build}
        onSelect={select}
        onClose={() => setPickerSlot(null)}
      />
    </div>
  );
}

/** Errors first, then warnings, then passes. */
function order(check: Check) {
  return check.status === "error" ? 0 : check.status === "warn" ? 1 : 2;
}
