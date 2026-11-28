import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { CatalogResults, CatalogSkeleton } from "@/components/catalog/catalog-results";
import { SearchBox } from "@/components/search/search-box";
import { pricePresets } from "@/config/catalog";
import { Link } from "@/i18n/navigation";
import { parseCatalogParams } from "@/lib/catalog/params";
import { getActiveCategories, listProducts } from "@/lib/catalog/repository";

type Props = PageProps<"/[locale]/search">;

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("search");
  // Result pages are thin, duplicate content: keep them out of the index.
  return { title: t("metaTitle"), robots: { index: false, follow: true } };
}

export default function SearchPage({ searchParams }: Props) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <Suspense fallback={<CatalogSkeleton />}>
        <SearchResults searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function SearchResults({ searchParams }: Pick<Props, "searchParams">) {
  const t = await getTranslations();
  const query = parseCatalogParams(await searchParams);

  const header = (
    <div className="mb-6 flex flex-col gap-4">
      {/* The header has its own search box from md up. */}
      <div className="md:hidden">
        <SearchBox key={query.q} defaultValue={query.q ?? ""} autoFocus={!query.q} variant="page" />
      </div>
      <h1 className="text-2xl font-bold tracking-tight">
        {query.q ? t("search.resultsFor", { query: query.q }) : t("search.title")}
      </h1>
    </div>
  );

  if (!query.q) {
    return (
      <>
        {header}
        <p className="text-muted-foreground">{t("search.prompt")}</p>
        <BrowseCategories />
      </>
    );
  }

  const result = await listProducts(query);

  if (result.facets.price === null) {
    return (
      <>
        {header}
        <div className="rounded-lg border border-dashed px-6 py-12 text-center">
          <p className="font-semibold">{t("search.noResults", { query: query.q })}</p>
          <p className="mt-1 text-sm text-muted-foreground">{t("search.noResultsBody")}</p>
        </div>
        <BrowseCategories />
      </>
    );
  }

  return (
    <>
      {header}
      {/* Search spans every category, so use the widest preset set. */}
      <CatalogResults pathname="/search" query={query} result={result} presets={pricePresets.systems} />
    </>
  );
}

async function BrowseCategories() {
  const t = await getTranslations();
  const categories = await getActiveCategories();
  return (
    <section className="mt-10" aria-labelledby="browse-heading">
      <h2 id="browse-heading" className="text-lg font-semibold">
        {t("search.browseCategories")}
      </h2>
      <ul className="mt-4 flex flex-wrap gap-2">
        {categories.map(({ key, slug, icon: Icon }) => (
          <li key={key}>
            <Link
              href={`/c/${slug}`}
              className="inline-flex items-center gap-2 rounded-md border px-3 py-2 text-sm hover:border-foreground/40"
            >
              <Icon className="size-4 text-muted-foreground" aria-hidden />
              {t(`categories.${key}`)}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
