import { hasLocale } from "next-intl";
import { getRequestConfig } from "next-intl/server";
import { locale as rootLocale } from "next/root-params";
import { formats } from "./formats";
import { routing } from "./routing";

async function resolveLocale(override: string | undefined) {
  if (override) return override;
  try {
    // `[locale]` is the root segment, so Server Components can read it without
    // touching headers — this keeps pages static under Cache Components.
    return await rootLocale();
  } catch {
    // Root params are unavailable in Server Actions and Route Handlers.
    return undefined;
  }
}

export default getRequestConfig(async ({ locale: override }) => {
  const candidate = await resolveLocale(override);
  const locale = hasLocale(routing.locales, candidate)
    ? candidate
    : routing.defaultLocale;

  return {
    locale,
    messages: (await import(`../../messages/${locale}.json`)).default,
    formats,
    timeZone: "Asia/Ho_Chi_Minh",
  };
});
