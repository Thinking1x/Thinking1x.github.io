import type { Metadata } from "next";
import { locale as rootLocale } from "next/root-params";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { PcBuilder } from "@/components/builder/pc-builder";
import { Breadcrumbs } from "@/components/catalog/breadcrumbs";
import { routing } from "@/i18n/routing";
import { slotKeys } from "@/lib/builder/types";
import { getBuilderCatalog } from "@/lib/catalog/repository";

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("builder");
  const locale = await rootLocale();
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
    alternates: {
      canonical: `/${locale}/pc-builder`,
      languages: Object.fromEntries(routing.locales.map((l) => [l, `/${l}/pc-builder`])),
    },
  };
}

export default async function PcBuilderPage() {
  const t = await getTranslations("builder");
  const catalog = await getBuilderCatalog();

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <header className="mb-6 flex flex-col gap-3">
        <Breadcrumbs items={[{ label: t("title") }]} />
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{t("title")}</h1>
        <p className="max-w-2xl text-pretty text-muted-foreground">{t("intro")}</p>
      </header>
      {/* The build is read from the URL (shareable links), so it renders on the client. */}
      <Suspense fallback={<BuilderSkeleton />}>
        <PcBuilder catalog={catalog} />
      </Suspense>
    </div>
  );
}

function BuilderSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_22rem]" aria-hidden>
      <div className="flex flex-col gap-3">
        {slotKeys.map((slot) => (
          <div key={slot} className="h-[4.5rem] animate-pulse rounded-lg bg-muted" />
        ))}
      </div>
      <div className="h-96 animate-pulse rounded-lg bg-muted" />
    </div>
  );
}
