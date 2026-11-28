import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { Breadcrumbs } from "@/components/catalog/breadcrumbs";
import { CatalogResults, CatalogSkeleton } from "@/components/catalog/catalog-results";
import { pricePresets } from "@/config/catalog";
import { getCategoryBySlug } from "@/config/categories";
import { siteConfig } from "@/config/site";
import { routing } from "@/i18n/routing";
import { parseCatalogParams } from "@/lib/catalog/params";
import { getActiveCategories, listProducts } from "@/lib/catalog/repository";

type Props = PageProps<"/[locale]/c/[category]">;

/** Categories without products 404 rather than showing an empty page. */
async function activeCategory(slug: string) {
  const category = getCategoryBySlug(slug);
  const active = await getActiveCategories();
  return category && active.some((c) => c.key === category.key) ? category : undefined;
}

export async function generateStaticParams() {
  return (await getActiveCategories()).map((c) => ({ category: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, category: slug } = await params;
  const category = await activeCategory(slug);
  if (!category) return {};
  const t = await getTranslations();
  const name = t(`categories.${category.key}`);
  return {
    title: name,
    description: t("catalog.categoryDescription", { category: name, brand: siteConfig.name }),
    alternates: {
      canonical: `/${locale}/c/${slug}`,
      languages: Object.fromEntries(routing.locales.map((l) => [l, `/${l}/c/${slug}`])),
    },
  };
}

/**
 * Not async: params and searchParams are awaited inside Suspense boundaries so
 * the layout and fallbacks form an instant static shell (see ARCHITECTURE.md).
 */
export default function CategoryPage({ params, searchParams }: Props) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <Suspense fallback={<HeaderSkeleton />}>
        <CategoryHeader params={params} />
      </Suspense>
      <Suspense fallback={<CatalogSkeleton />}>
        <CategoryListing params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function CategoryHeader({ params }: Pick<Props, "params">) {
  const { category: slug } = await params;
  const category = await activeCategory(slug);
  if (!category) notFound();
  const t = await getTranslations();

  return (
    <header className="mb-6 flex flex-col gap-3">
      <Breadcrumbs items={[{ label: t(`categories.${category.key}`) }]} />
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{t(`categories.${category.key}`)}</h1>
    </header>
  );
}

async function CategoryListing({ params, searchParams }: Props) {
  const { category: slug } = await params;
  const category = await activeCategory(slug);
  if (!category) notFound();

  const query = parseCatalogParams(await searchParams, { category: category.key });
  const result = await listProducts(query);

  return (
    <CatalogResults
      pathname={`/c/${category.slug}`}
      query={query}
      result={result}
      presets={pricePresets[category.group]}
    />
  );
}

function HeaderSkeleton() {
  return (
    <div className="mb-6 flex flex-col gap-3" aria-hidden>
      <div className="h-5 w-40 animate-pulse rounded bg-muted" />
      <div className="h-8 w-64 animate-pulse rounded bg-muted" />
    </div>
  );
}
