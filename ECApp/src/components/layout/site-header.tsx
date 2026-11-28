import { Search, ShoppingCart, User } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Button } from "@/components/ui/button";
import { siteConfig } from "@/config/site";
import { HeaderSearch } from "@/components/search/header-search";
import { Link } from "@/i18n/navigation";
import { getActiveCategories } from "@/lib/catalog/repository";
import { LocaleSwitcher } from "./locale-switcher";
import { MobileNav } from "./mobile-nav";
import { ThemeToggle } from "./theme-toggle";

export async function SiteHeader() {
  const t = await getTranslations();
  const categories = await getActiveCategories();

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4 sm:gap-4 sm:px-6">
        <MobileNav categoryKeys={categories.map((c) => c.key)} />

        <Link
          href="/"
          className="shrink-0 text-lg font-bold tracking-tight"
          aria-label={`${siteConfig.name} — ${t("nav.home")}`}
        >
          {siteConfig.name}
          <span className="text-brand" aria-hidden>
            .
          </span>
        </Link>

        <div className="ml-2 hidden flex-1 md:block">
          <HeaderSearch />
        </div>

        <nav className="ml-auto flex items-center gap-1" aria-label={t("nav.account")}>
          <Button asChild variant="ghost" size="sm" className="hidden font-semibold lg:inline-flex">
            <Link href="/pc-builder">{t("nav.pcBuilder")}</Link>
          </Button>
          <Button asChild variant="ghost" size="icon" className="md:hidden">
            <Link href="/search" aria-label={t("nav.searchLabel")}>
              <Search aria-hidden />
            </Link>
          </Button>
          <LocaleSwitcher />
          <ThemeToggle />
          <Button asChild variant="ghost" size="icon">
            <Link href="/account" aria-label={t("nav.account")}>
              <User aria-hidden />
            </Link>
          </Button>
          <Button asChild variant="ghost" size="icon">
            <Link href="/cart" aria-label={t("nav.cart")}>
              <ShoppingCart aria-hidden />
            </Link>
          </Button>
        </nav>
      </div>

      <nav aria-label={t("nav.categories")} className="hidden border-t lg:block">
        <ul className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 sm:px-6">
          {categories.slice(0, 10).map(({ key, slug }) => (
            <li key={key}>
              <Link
                href={`/c/${slug}`}
                className="inline-block px-2.5 py-2.5 text-sm whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground focus-visible:text-foreground"
              >
                {t(`categories.${key}`)}
              </Link>
            </li>
          ))}
          <li className="ml-auto">
            <Link
              href="/deals"
              className="inline-block px-2.5 py-2.5 text-sm font-semibold whitespace-nowrap text-sale"
            >
              {t("nav.deals")}
            </Link>
          </li>
        </ul>
      </nav>
    </header>
  );
}
