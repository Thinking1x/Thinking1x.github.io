import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["vi", "en"],
  defaultLocale: "vi",
  // Every URL carries its locale (/vi/..., /en/...) so pages stay statically
  // renderable per locale and links are unambiguous for SEO.
  localePrefix: "always",
  // Remember the visitor's choice for a year (default is a session cookie).
  localeCookie: {
    maxAge: 60 * 60 * 24 * 365,
  },
});

export type Locale = (typeof routing.locales)[number];
