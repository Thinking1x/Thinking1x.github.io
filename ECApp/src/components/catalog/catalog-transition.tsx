"use client";

import { createContext, use, useOptimistic, useTransition, type ReactNode } from "react";
import { usePathname, useRouter } from "@/i18n/navigation";
import { toSearchParams } from "@/lib/catalog/params";
import type { CatalogQuery } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";

type CatalogNav = {
  query: CatalogQuery;
  isPending: boolean;
  /** Navigate to the same page with an updated query; resets to page 1 unless `page` is given. */
  update: (patch: Partial<CatalogQuery>) => void;
};

const CatalogNavContext = createContext<CatalogNav | null>(null);

export function useCatalogNav() {
  const ctx = use(CatalogNavContext);
  if (!ctx) throw new Error("useCatalogNav must be used inside <CatalogTransition>");
  return ctx;
}

/**
 * Shares one transition between filters, sorting and the results grid, so the
 * grid dims while the server renders the next result set and the URL stays the
 * single source of truth.
 */
export function CatalogTransition({ query, children }: { query: CatalogQuery; children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();
  // Controls reflect a click immediately instead of waiting for the server
  // round-trip; React drops the optimistic value once the new URL renders.
  const [optimisticQuery, setOptimisticQuery] = useOptimistic(query);

  function update(patch: Partial<CatalogQuery>) {
    // Build on the optimistic state so rapid clicks accumulate.
    const nextQuery = { ...optimisticQuery, page: 1, ...patch };
    const next = toSearchParams(nextQuery).toString();
    startTransition(() => {
      setOptimisticQuery(nextQuery);
      router.push(next ? `${pathname}?${next}` : pathname, { scroll: false });
    });
  }

  return (
    <CatalogNavContext value={{ query: optimisticQuery, isPending, update }}>{children}</CatalogNavContext>
  );
}

export function PendingRegion({ children, className }: { children: ReactNode; className?: string }) {
  const { isPending } = useCatalogNav();
  return (
    <div
      aria-busy={isPending}
      className={cn("transition-opacity duration-200", isPending && "pointer-events-none opacity-50", className)}
    >
      {children}
    </div>
  );
}
