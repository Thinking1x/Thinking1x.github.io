"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { usePathname } from "@/i18n/navigation";
import { SearchBox } from "./search-box";

/** Shows the current query in the header while on the search results page. */
function HeaderSearchWithQuery() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const q = pathname === "/search" ? (searchParams.get("q") ?? "") : "";
  return <SearchBox key={q} defaultValue={q} />;
}

export function HeaderSearch() {
  // useSearchParams needs a Suspense boundary to keep the header prerenderable.
  return (
    <Suspense fallback={<SearchBox />}>
      <HeaderSearchWithQuery />
    </Suspense>
  );
}
