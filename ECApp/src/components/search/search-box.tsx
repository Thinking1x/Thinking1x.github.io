"use client";

import { ArrowRight, Loader2, Search, X } from "lucide-react";
import Image from "next/image";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { getCategoryByKey } from "@/config/categories";
import { getPathname, useRouter } from "@/i18n/navigation";
import type { Locale } from "@/i18n/routing";
import type { Suggestions } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

type Option =
  | { kind: "category"; href: string; key: Suggestions["categories"][number]["key"] }
  | { kind: "product"; href: string; product: Suggestions["products"][number] }
  | { kind: "all"; href: string };

const DEBOUNCE_MS = 150;

/**
 * Search input with autocomplete (WAI-ARIA combobox + listbox pattern).
 * Suggestions come from /api/search/suggest; Enter without a highlighted
 * option runs a full search.
 */
export function SearchBox({
  defaultValue = "",
  autoFocus = false,
  variant = "header",
}: {
  defaultValue?: string;
  autoFocus?: boolean;
  variant?: "header" | "page";
}) {
  const t = useTranslations();
  const locale = useLocale() as Locale;
  const router = useRouter();
  const id = useId();
  const listId = `${id}-list`;

  const [value, setValue] = useState(defaultValue);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<Suggestions | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const controller = useRef<AbortController>(undefined);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(
    () => () => {
      clearTimeout(timer.current);
      controller.current?.abort();
    },
    [],
  );

  const query = value.trim();
  const searchHref = `/search?q=${encodeURIComponent(query)}`;
  const options: Option[] = data
    ? [
        ...data.categories.map((c) => ({ kind: "category" as const, href: `/c/${c.slug}`, key: c.key })),
        ...data.products.map((p) => ({ kind: "product" as const, href: `/p/${p.slug}`, product: p })),
        ...(query ? [{ kind: "all" as const, href: searchHref }] : []),
      ]
    : [];
  const expanded = open && query.length > 0 && (data !== null || loading);

  function fetchSuggestions(q: string) {
    controller.current?.abort();
    const ac = new AbortController();
    controller.current = ac;
    setLoading(true);
    fetch(`/api/search/suggest?q=${encodeURIComponent(q)}`, { signal: ac.signal })
      .then((res) => (res.ok ? (res.json() as Promise<Suggestions>) : null))
      .then((json) => {
        if (ac.signal.aborted) return;
        setData(json);
        setActive(-1);
        setLoading(false);
      })
      .catch(() => {
        if (!ac.signal.aborted) setLoading(false);
      });
  }

  function onChange(next: string) {
    setValue(next);
    setOpen(true);
    clearTimeout(timer.current);
    if (!next.trim()) {
      controller.current?.abort();
      setData(null);
      setLoading(false);
      return;
    }
    timer.current = setTimeout(() => fetchSuggestions(next.trim()), DEBOUNCE_MS);
  }

  function go(href: string) {
    setOpen(false);
    inputRef.current?.blur();
    router.push(href);
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (active >= 0 && options[active]) return go(options[active].href);
    if (query) go(searchHref);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (!expanded || options.length === 0) return;
      event.preventDefault();
      const step = event.key === "ArrowDown" ? 1 : -1;
      // Cycle through options and back to the input itself (-1).
      setActive((i) => {
        const n = options.length;
        const next = i + step;
        return next < -1 ? n - 1 : next >= n ? -1 : next;
      });
    } else if (event.key === "Escape") {
      if (expanded) setOpen(false);
      else onChange("");
    }
  }

  const optionId = (i: number) => `${id}-opt-${i}`;
  const isPage = variant === "page";

  return (
    <form
      role="search"
      action={getPathname({ href: "/search", locale })}
      onSubmit={onSubmit}
      className={cn("relative w-full", !isPage && "max-w-xl")}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <label htmlFor={`${id}-input`} className="sr-only">
        {t("nav.searchLabel")}
      </label>
      <Search
        className={cn(
          "pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted-foreground",
          isPage ? "size-5" : "size-4",
        )}
        aria-hidden
      />
      <input
        ref={inputRef}
        id={`${id}-input`}
        name="q"
        type="search"
        role="combobox"
        aria-expanded={expanded}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={expanded && active >= 0 ? optionId(active) : undefined}
        autoComplete="off"
        autoFocus={autoFocus}
        enterKeyHint="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
        placeholder={t("nav.searchPlaceholder")}
        className={cn(
          "w-full rounded-md border border-input pr-9 outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/40",
          "[&::-webkit-search-cancel-button]:hidden",
          isPage ? "h-12 bg-background pl-11 text-base" : "h-10 bg-muted/60 pl-9 text-sm",
        )}
      />
      {value && (
        <button
          type="button"
          onClick={() => {
            onChange("");
            inputRef.current?.focus();
          }}
          aria-label={t("search.clear")}
          className="absolute top-1/2 right-2 grid size-6 -translate-y-1/2 place-items-center rounded-sm text-muted-foreground hover:text-foreground"
        >
          <X className="size-4" aria-hidden />
        </button>
      )}

      <div
        className={cn(
          "absolute inset-x-0 top-full z-50 mt-1.5 overflow-hidden rounded-lg border bg-popover text-popover-foreground shadow-lg",
          !expanded && "hidden",
        )}
      >
        {loading && !data && (
          <p className="flex items-center gap-2 px-3 py-3 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden />
            {t("search.searching")}
          </p>
        )}
        <ul id={listId} role="listbox" aria-label={t("nav.searchLabel")} className="max-h-[70vh] overflow-y-auto py-1">
          {data && options.length <= 1 && (
            <li role="presentation" className="px-3 py-2 text-sm text-muted-foreground">
              {t("search.noSuggestions")}
            </li>
          )}
          {options.map((option, i) => {
            const selected = i === active;
            const firstProduct = option.kind === "product" && options[i - 1]?.kind !== "product";
            const firstCategory = option.kind === "category" && i === 0;
            return (
              <li key={option.href} role="presentation">
                {(firstCategory || firstProduct) && (
                  <p role="presentation" className="px-3 pt-2 pb-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                    {firstCategory ? t("search.categories") : t("search.products")}
                  </p>
                )}
                <div
                  id={optionId(i)}
                  role="option"
                  aria-selected={selected}
                  // Keep focus in the input; navigate on click.
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => go(option.href)}
                  onMouseMove={() => active !== i && setActive(i)}
                  className={cn(
                    "mx-1 flex cursor-pointer items-center gap-3 rounded-md px-2 py-2 text-sm",
                    selected && "bg-accent",
                    option.kind === "all" && "mt-1 border-t font-medium",
                  )}
                >
                  <OptionContent option={option} query={query} />
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </form>
  );
}

function OptionContent({ option, query }: { option: Option; query: string }) {
  const t = useTranslations();
  const format = useFormatter();
  if (option.kind === "category") {
    const Icon = getCategoryByKey(option.key).icon;
    return (
      <>
        <Icon className="size-4 text-muted-foreground" aria-hidden />
        <span>{t(`categories.${option.key}`)}</span>
      </>
    );
  }
  if (option.kind === "all") {
    return (
      <>
        <Search className="size-4 text-muted-foreground" aria-hidden />
        <span className="flex-1 truncate">{t("search.viewAll", { query })}</span>
        <ArrowRight className="size-4 text-muted-foreground" aria-hidden />
      </>
    );
  }
  const { product } = option;
  const Icon = getCategoryByKey(product.category).icon;
  const discounted = product.compareAtPrice && product.compareAtPrice > product.price;
  return (
    <>
      <span className="relative grid size-10 shrink-0 place-items-center overflow-hidden rounded-md bg-muted">
        {product.image ? (
          <Image src={product.image} alt="" fill sizes="40px" className="bg-white object-contain p-0.5" />
        ) : (
          <Icon className="size-5 text-muted-foreground" strokeWidth={1.5} aria-hidden />
        )}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="truncate font-medium">{product.name}</span>
        <span className="truncate text-xs text-muted-foreground">
          {product.brandName} · {t(`categories.${product.category}`)}
        </span>
      </span>
      <span className={cn("tabular shrink-0 text-sm font-semibold", discounted && "text-sale")}>
        {format.number(product.price, "vnd")}
      </span>
    </>
  );
}
