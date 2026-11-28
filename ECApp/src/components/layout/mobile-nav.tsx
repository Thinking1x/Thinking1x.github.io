"use client";

import { Menu } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { categories, type CategoryGroup, type CategoryKey } from "@/config/categories";
import { Link } from "@/i18n/navigation";

const groups: CategoryGroup[] = ["systems", "components", "peripherals"];

/** `categoryKeys`: categories that currently have products (icons stay client-side). */
export function MobileNav({ categoryKeys }: { categoryKeys: CategoryKey[] }) {
  const t = useTranslations();
  const available = categories.filter((c) => categoryKeys.includes(c.key));

  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="lg:hidden" aria-label={t("nav.openMenu")}>
          <Menu aria-hidden />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-80 gap-0 overflow-y-auto p-0">
        <SheetHeader className="border-b">
          <SheetTitle>{t("nav.menuTitle")}</SheetTitle>
        </SheetHeader>
        <nav aria-label={t("nav.categories")} className="flex flex-col gap-6 p-4">
          <SheetClose asChild>
            <Link
              href="/pc-builder"
              className="rounded-md bg-brand px-3 py-2.5 text-sm font-semibold text-brand-foreground"
            >
              {t("nav.pcBuilder")}
            </Link>
          </SheetClose>
          {groups.filter((g) => available.some((c) => c.group === g)).map((group) => (
            <div key={group}>
              <p className="mb-2 px-3 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                {t(`nav.groups.${group}`)}
              </p>
              <ul className="flex flex-col">
                {available
                  .filter((c) => c.group === group)
                  .map(({ key, slug, icon: Icon }) => (
                    <li key={key}>
                      <SheetClose asChild>
                        <Link
                          href={`/c/${slug}`}
                          className="flex items-center gap-3 rounded-md px-3 py-2 text-sm hover:bg-accent focus-visible:bg-accent"
                        >
                          <Icon className="size-4 text-muted-foreground" aria-hidden />
                          {t(`categories.${key}`)}
                        </Link>
                      </SheetClose>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </nav>
      </SheetContent>
    </Sheet>
  );
}
