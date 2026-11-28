import { cacheLife } from "next/cache";
import { getTranslations } from "next-intl/server";
import { siteConfig } from "@/config/site";
import { Link } from "@/i18n/navigation";
import { getActiveCategories } from "@/lib/catalog/repository";

/** Cached so the footer can prerender; `new Date()` would otherwise make it dynamic. */
async function currentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

export async function SiteFooter() {
  const t = await getTranslations();
  const year = await currentYear();
  const categories = await getActiveCategories();

  const columns = [
    {
      title: t("footer.shop"),
      links: categories.slice(0, 6).map((c) => ({ href: `/c/${c.slug}`, label: t(`categories.${c.key}`) })),
    },
    {
      title: t("footer.support"),
      links: [
        { href: "/policies/warranty", label: t("footer.warrantyPolicy") },
        { href: "/policies/returns", label: t("footer.returnPolicy") },
        { href: "/policies/shipping", label: t("footer.shippingPolicy") },
        { href: "/policies/payment", label: t("footer.paymentGuide") },
      ],
    },
    {
      title: t("footer.company"),
      links: [
        { href: "/about", label: t("footer.about") },
        { href: "/contact", label: t("footer.contact") },
      ],
    },
  ];

  return (
    <footer className="mt-auto border-t bg-muted/40">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <p className="text-lg font-bold tracking-tight">
            {siteConfig.name}
            <span className="text-brand" aria-hidden>
              .
            </span>
          </p>
          <p className="mt-3 max-w-sm text-sm text-muted-foreground">{t("footer.tagline")}</p>
          <address className="mt-4 flex flex-col gap-1 text-sm not-italic text-muted-foreground">
            <span className="tabular">{t("footer.hotline", { phone: siteConfig.supportPhone })}</span>
            <span>{t("footer.email", { email: siteConfig.supportEmail })}</span>
          </address>
        </div>
        {columns.map((col) => (
          <nav key={col.title} aria-label={col.title}>
            <p className="text-sm font-semibold">{col.title}</p>
            <ul className="mt-3 flex flex-col gap-2">
              {col.links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-5 text-xs text-muted-foreground sm:flex-row sm:justify-between sm:px-6">
          <p>{/* String, not number: ICU would group digits ("2.026" in vi). */}
          {t("footer.copyright", { year: String(year), brand: siteConfig.name })}</p>
          <p>{t("footer.vatNote")}</p>
        </div>
      </div>
    </footer>
  );
}
