import { Phone, ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getFormatter, getLocale, getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { Breadcrumbs } from "@/components/catalog/breadcrumbs";
import { Price } from "@/components/catalog/price";
import { ProductGallery } from "@/components/catalog/product-gallery";
import { ProductGrid } from "@/components/catalog/product-card";
import { RatingSummary, StockStatus } from "@/components/catalog/product-meta";
import { Button } from "@/components/ui/button";
import { getCategoryByKey } from "@/config/categories";
import { siteConfig } from "@/config/site";
import { getPathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { getAllProductSlugs, getProduct, getRelatedProducts } from "@/lib/catalog/repository";
import { specKeys, type ProductView } from "@/lib/catalog/types";

type Props = PageProps<"/[locale]/p/[slug]">;

export async function generateStaticParams() {
  return (await getAllProductSlugs()).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const product = await getProduct(slug);
  if (!product) return {};
  const t = await getTranslations();
  const format = await getFormatter();
  const lang = locale === "en" ? "en" : "vi";
  return {
    title: product.name,
    description: t("product.metaDescription", {
      name: product.name,
      price: format.number(product.price, "vnd"),
      summary: product.summary[lang],
    }),
    alternates: {
      canonical: `/${locale}/p/${slug}`,
      languages: Object.fromEntries(routing.locales.map((l) => [l, `/${l}/p/${slug}`])),
    },
    openGraph: { type: "website", title: product.name, description: product.summary[lang] },
  };
}

export default function ProductPage({ params }: Props) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">
      <Suspense fallback={<ProductSkeleton />}>
        <ProductDetail params={params} />
      </Suspense>
    </div>
  );
}

async function ProductDetail({ params }: Pick<Props, "params">) {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) notFound();

  const t = await getTranslations();
  const locale = await getLocale();
  const lang = locale === "en" ? "en" : "vi";
  const category = getCategoryByKey(product.category);
  const related = await getRelatedProducts(product);
  const specs = specKeys.filter((key) => product.specs[key]);
  const format = await getFormatter();
  const savings = product.compareAtPrice ? product.compareAtPrice - product.price : 0;

  return (
    <>
      <ProductJsonLd product={product} locale={locale} categoryName={t(`categories.${product.category}`)} />
      <Breadcrumbs
        items={[
          { label: t(`categories.${product.category}`), href: `/c/${category.slug}` },
          { label: product.name },
        ]}
      />

      <div className="mt-6 grid gap-8 lg:grid-cols-2 lg:gap-12">
        <ProductGallery
          name={product.name}
          images={product.images}
          category={product.category}
          brandName={product.brandName}
        />

        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <p className="text-sm font-medium tracking-wide text-muted-foreground uppercase">{product.brandName}</p>
            <h1 className="text-2xl leading-tight font-bold tracking-tight text-balance sm:text-3xl">{product.name}</h1>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <RatingSummary rating={product.rating} reviewCount={product.reviewCount} sold={product.sold} />
              <span className="font-mono text-xs text-muted-foreground">{t("product.sku", { sku: product.sku })}</span>
            </div>
          </div>

          <p className="text-pretty text-muted-foreground">{product.summary[lang]}</p>

          <div className="rounded-lg border bg-card p-5">
            <Price price={product.price} compareAtPrice={product.compareAtPrice} size="lg" />
            {savings > 0 && (
              <p className="tabular mt-1 text-sm font-medium text-sale">
                {t("product.save", { amount: format.number(savings, "vnd") })}
              </p>
            )}
            <p className="mt-1 text-xs text-muted-foreground">{t("product.vatIncluded")}</p>

            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t pt-4">
              <StockStatus stock={product.stock} className="text-sm" />
              <span className="inline-flex items-center gap-1.5 text-sm text-muted-foreground">
                <ShieldCheck className="size-4" aria-hidden />
                {t("product.warranty", { months: String(product.warrantyMonths) })}
              </span>
            </div>

            <Button asChild size="lg" className="mt-5 w-full bg-brand text-brand-foreground hover:bg-brand/90">
              <a href={`tel:${siteConfig.supportPhone.replace(/\s/g, "")}`}>
                <Phone aria-hidden />
                {t("product.orderByPhone", { phone: siteConfig.supportPhone })}
              </a>
            </Button>
            <p className="mt-2 text-center text-xs text-muted-foreground">{t("product.orderHint")}</p>
          </div>
        </div>
      </div>

      {specs.length > 0 && (
        <section className="mt-12 max-w-3xl" aria-labelledby="specs-heading">
          <h2 id="specs-heading" className="text-xl font-bold tracking-tight">
            {t("product.specs")}
          </h2>
          <dl className="mt-4 divide-y rounded-lg border">
            {specs.map((key) => (
              <div key={key} className="grid grid-cols-[minmax(8rem,14rem)_1fr] gap-4 px-4 py-3 text-sm odd:bg-muted/40">
                <dt className="text-muted-foreground">{t(`specs.${key}`)}</dt>
                <dd className="font-medium">{product.specs[key]}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      {related.length > 0 && (
        <section className="mt-14" aria-labelledby="related-heading">
          <h2 id="related-heading" className="mb-4 text-xl font-bold tracking-tight">
            {t("product.related")}
          </h2>
          <ProductGrid products={related} />
        </section>
      )}
    </>
  );
}

/**
 * Structured data for rich results. Ratings are deliberately omitted until they
 * come from real customer reviews — the sample data's ratings are invented.
 */
function ProductJsonLd({ product, locale, categoryName }: { product: ProductView; locale: string; categoryName: string }) {
  const lang = locale === "en" ? "en" : "vi";
  const url = new URL(getPathname({ href: `/p/${product.slug}`, locale: lang }), siteConfig.url).toString();
  const categoryUrl = new URL(
    getPathname({ href: `/c/${getCategoryByKey(product.category).slug}`, locale: lang }),
    siteConfig.url,
  ).toString();

  const data = [
    {
      "@context": "https://schema.org",
      "@type": "Product",
      name: product.name,
      sku: product.sku,
      description: product.summary[lang],
      brand: { "@type": "Brand", name: product.brandName },
      ...(product.images.length ? { image: product.images.map((src) => new URL(src, siteConfig.url).toString()) } : {}),
      category: categoryName,
      url,
      offers: {
        "@type": "Offer",
        price: product.price,
        priceCurrency: "VND",
        availability: product.stock > 0 ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
        url,
      },
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: categoryName, item: categoryUrl },
        { "@type": "ListItem", position: 2, name: product.name, item: url },
      ],
    },
  ];

  return (
    <script
      type="application/ld+json"
      // Escape "<" so product text can never close the script tag.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

function ProductSkeleton() {
  return (
    <div aria-hidden>
      <div className="h-5 w-64 animate-pulse rounded bg-muted" />
      <div className="mt-6 grid gap-8 lg:grid-cols-2 lg:gap-12">
        <div className="aspect-square animate-pulse rounded-lg bg-muted" />
        <div className="flex flex-col gap-4">
          <div className="h-4 w-24 animate-pulse rounded bg-muted" />
          <div className="h-9 w-full animate-pulse rounded bg-muted" />
          <div className="h-4 w-48 animate-pulse rounded bg-muted" />
          <div className="mt-4 h-56 animate-pulse rounded-lg bg-muted" />
        </div>
      </div>
    </div>
  );
}
