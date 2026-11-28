"use client";

import { Languages } from "lucide-react";
import { hasLocale, useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { getPathname, usePathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";

export function LocaleSwitcher() {
  const t = useTranslations("locale");
  const locale = useLocale();
  const pathname = usePathname();
  const [isSwitching, setIsSwitching] = useState(false);

  function switchTo(next: string) {
    if (next === locale || !hasLocale(routing.locales, next)) return;
    setIsSwitching(true);
    // A full document load, not a client transition: the locale is the root
    // layout's param, so a soft navigation would remount the whole tree
    // (including next-themes' inline script, which React 19 rejects on the
    // client). Every string, <html lang> and the metadata change anyway.
    // The proxy stores the new choice in the NEXT_LOCALE cookie.
    const target = getPathname({ href: pathname, locale: next });
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination -- full reload is intended (see above)
    window.location.assign(`${target}${window.location.search}${window.location.hash}`);
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          aria-label={t("label")}
          disabled={isSwitching}
          className="gap-1.5 font-semibold uppercase"
        >
          <Languages aria-hidden />
          {locale}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-40">
        <DropdownMenuLabel>{t("label")}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup value={locale} onValueChange={switchTo}>
          {routing.locales.map((value) => (
            <DropdownMenuRadioItem key={value} value={value} lang={value}>
              {t(value)}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
