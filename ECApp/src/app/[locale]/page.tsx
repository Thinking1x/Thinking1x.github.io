import { ArrowRight, BadgeCheck, CircleCheck, CreditCard, ShieldCheck, Truck } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/navigation";
import { getActiveCategories } from "@/lib/catalog/repository";

const checks = ["checkSocket", "checkMemory", "checkPower", "checkClearance"] as const;

export default async function HomePage() {
  const t = await getTranslations();
  const categories = await getActiveCategories();

  const trust = [
    { icon: BadgeCheck, label: t("trust.genuine") },
    { icon: ShieldCheck, label: t("trust.warranty") },
    { icon: Truck, label: t("trust.shipping") },
    { icon: CreditCard, label: t("trust.installment") },
  ];

  return (
    <>
      <section className="border-b">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-[1.15fr_1fr] lg:py-20">
          <div>
            <p className="text-sm font-semibold text-brand">{t("home.heroEyebrow")}</p>
            <h1 className="mt-3 text-4xl leading-[1.1] font-bold tracking-tight text-balance sm:text-5xl">
              {t("home.heroTitle")}
            </h1>
            <p className="mt-5 max-w-xl text-lg text-pretty text-muted-foreground">{t("home.heroBody")}</p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href={`/c/${categories[0]?.slug ?? "gpu"}`}>
                  {t("home.heroCtaShop")}
                  <ArrowRight aria-hidden />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/pc-builder">{t("home.heroCtaBuilder")}</Link>
              </Button>
            </div>
          </div>

          {/* Illustrates the PC Builder's live compatibility checks. */}
          <figure className="rounded-lg border bg-card p-5 shadow-sm" aria-label={t("home.checkTitle")}>
            <figcaption className="flex items-center justify-between border-b pb-4">
              <span className="font-mono text-xs tracking-wider text-muted-foreground uppercase">
                {t("home.checkTitle")}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-sm bg-success/12 px-2 py-0.5 text-xs font-semibold text-success">
                <span className="size-1.5 rounded-full bg-success" aria-hidden />
                {t("home.checkStatus")}
              </span>
            </figcaption>
            <ul className="divide-y">
              {checks.map((key) => (
                <li key={key} className="flex items-center gap-3 py-3.5 text-sm">
                  <CircleCheck className="size-4 shrink-0 text-success" aria-hidden />
                  {t(`home.${key}`)}
                </li>
              ))}
            </ul>
          </figure>
        </div>
      </section>

      <section aria-label={t("trust.genuine")} className="border-b bg-muted/40">
        <ul className="mx-auto grid max-w-7xl grid-cols-2 gap-px px-4 sm:px-6 lg:grid-cols-4">
          {trust.map(({ icon: Icon, label }) => (
            <li key={label} className="flex items-center gap-3 py-4 text-sm font-medium">
              <Icon className="size-5 text-brand" aria-hidden />
              {label}
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6" aria-labelledby="categories-heading">
        <h2 id="categories-heading" className="text-2xl font-bold tracking-tight">
          {t("home.categoriesTitle")}
        </h2>
        <ul className="mt-6 grid grid-cols-4 gap-2 sm:gap-3 lg:grid-cols-8">
          {categories.map(({ key, slug, icon: Icon }) => (
            <li key={key}>
              <Link
                href={`/c/${slug}`}
                className="group flex h-full flex-col items-center gap-3 rounded-md border bg-card px-2 py-4 text-center text-xs font-medium sm:px-3 sm:py-5 sm:text-sm transition-colors hover:border-foreground/30 focus-visible:border-ring"
              >
                <Icon
                  className="size-6 text-muted-foreground sm:size-7 transition-colors group-hover:text-brand"
                  strokeWidth={1.5}
                  aria-hidden
                />
                {t(`categories.${key}`)}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6">
        <div className="flex flex-col items-start justify-between gap-6 rounded-lg bg-ink px-6 py-10 text-ink-foreground ring-1 ring-border ring-inset sm:px-10 md:flex-row md:items-center">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">{t("home.builderTitle")}</h2>
            <p className="mt-2 max-w-xl text-ink-foreground/75">{t("home.builderBody")}</p>
          </div>
          <Button asChild size="lg" className="bg-brand text-brand-foreground hover:bg-brand/90">
            <Link href="/pc-builder">
              {t("home.builderCta")}
              <ArrowRight aria-hidden />
            </Link>
          </Button>
        </div>
      </section>
    </>
  );
}
