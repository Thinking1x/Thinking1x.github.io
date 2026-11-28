import type { formats } from "@/i18n/formats";
import type { routing } from "@/i18n/routing";
import type messages from "../../messages/vi.json";

// Makes translation keys, locales and format names type-checked everywhere.
// `vi.json` is the source of truth; `tests/unit/messages.test.ts` keeps `en.json` in sync.
declare module "next-intl" {
  interface AppConfig {
    Locale: (typeof routing.locales)[number];
    Messages: typeof messages;
    Formats: typeof formats;
  }
}
