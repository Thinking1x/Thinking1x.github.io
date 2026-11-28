"use client";

import { Check as CheckIcon, Search } from "lucide-react";
import Image from "next/image";
import { useFormatter, useTranslations } from "next-intl";
import { useId, useState } from "react";
import { StockStatus } from "@/components/catalog/product-meta";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { getCategoryByKey } from "@/config/categories";
import { conflictsFor } from "@/lib/builder/compatibility";
import { slotCategory, type Build, type BuilderPart, type SlotKey } from "@/lib/builder/types";
import { normalize } from "@/lib/catalog/search";
import { cn } from "@/lib/utils";

type PartPickerProps = {
  slot: SlotKey | null;
  parts: BuilderPart[];
  build: Build;
  onSelect: (slot: SlotKey, part: BuilderPart) => void;
  onClose: () => void;
};

/** Side sheet listing parts for one slot; incompatible parts are shown but disabled. */
export function PartPicker({ slot, parts, build, onSelect, onClose }: PartPickerProps) {
  const t = useTranslations("builder");
  const tc = useTranslations("builder.checks");
  const format = useFormatter();
  const [filter, setFilter] = useState("");
  const filterId = useId();

  const slotName = slot ? t(`slots.${slot}`) : "";
  const tokens = normalize(filter).split(" ").filter(Boolean);
  const rows = slot
    ? parts
        .filter((p) => {
          const text = normalize(`${p.name} ${p.brandName} ${p.specLine}`);
          return tokens.every((tok) => text.includes(tok));
        })
        .map((part) => ({ part, conflicts: conflictsFor(slot, part as never, build) }))
        // Compatible first, then by price.
        .sort((a, b) => Number(a.conflicts.length > 0) - Number(b.conflicts.length > 0) || a.part.price - b.part.price)
    : [];

  return (
    <Sheet
      open={slot !== null}
      onOpenChange={(open) => {
        if (!open) {
          onClose();
          setFilter("");
        }
      }}
    >
      <SheetContent side="right" className="w-full gap-0 sm:max-w-lg">
        <SheetHeader className="border-b">
          <SheetTitle>{t("pickerTitle", { slot: slotName })}</SheetTitle>
          <SheetDescription className="sr-only">{t("intro")}</SheetDescription>
          <div className="relative mt-2">
            <label htmlFor={filterId} className="sr-only">
              {t("pickerFilter", { count: String(parts.length) })}
            </label>
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <input
              id={filterId}
              type="search"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder={t("pickerFilter", { count: String(parts.length) })}
              className="h-9 w-full rounded-md border border-input bg-background pr-3 pl-9 text-sm outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40"
            />
          </div>
        </SheetHeader>

        <ul className="flex-1 divide-y overflow-y-auto">
          {rows.length === 0 && <li className="p-6 text-center text-sm text-muted-foreground">{t("pickerEmpty")}</li>}
          {rows.map(({ part, conflicts }) => {
            const selected = slot ? build[slot]?.slug === part.slug : false;
            const disabled = conflicts.length > 0;
            const Icon = slot ? getCategoryByKey(slotCategory[slot]).icon : null;
            return (
              <li key={part.slug}>
                <button
                  type="button"
                  disabled={disabled}
                  aria-pressed={selected}
                  onClick={() => slot && onSelect(slot, part)}
                  className={cn(
                    "flex w-full items-start gap-3 px-4 py-3 text-left transition-colors",
                    disabled ? "cursor-not-allowed opacity-60" : "hover:bg-accent focus-visible:bg-accent",
                    selected && "bg-accent",
                  )}
                >
                  <span className="relative grid size-16 shrink-0 place-items-center overflow-hidden rounded-md border bg-white">
                    {part.image ? (
                      <Image src={part.image} alt="" fill sizes="64px" className="object-contain p-1" />
                    ) : (
                      Icon && <Icon className="size-6 text-muted-foreground" aria-hidden />
                    )}
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-1">
                    <span className="text-sm leading-snug font-medium">{part.name}</span>
                    {part.specLine && <span className="truncate font-mono text-[11px] text-muted-foreground">{part.specLine}</span>}
                    <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="tabular text-sm font-semibold">{format.number(part.price, "vnd")}</span>
                      <StockStatus stock={part.stock} compact />
                    </span>
                    {disabled && (
                      <span className="text-xs font-medium text-destructive">
                        {t("incompatible")}: {tc(conflicts[0].message, conflicts[0].values)}
                      </span>
                    )}
                  </span>
                  {selected && (
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-success">
                      <CheckIcon className="size-3.5" aria-hidden />
                      {t("selected")}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </SheetContent>
    </Sheet>
  );
}
