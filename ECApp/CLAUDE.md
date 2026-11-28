@AGENTS.md

# ECApp — project instructions

Bilingual (vi default, en) e-commerce storefront for gaming PCs, PC components, laptops,
smartphones and peripherals, targeting Vietnam. Read `MANIFEST.md` for scope,
`ARCHITECTURE.md` for how it is built, `ROADMAP.md` for what is next.

## Commands

```bash
npm run dev         # dev server (Turbopack) on :3000
npm run check       # typecheck + lint + unit tests — run before declaring work done
npm run build       # production build; must pass
npm run test:e2e    # Playwright against a production build (run `npm run build` first)
```

## Next.js 16 — read before writing code

This is Next.js 16.4 with **Cache Components** and **Partial Prefetching** on. APIs differ
from older versions; check `node_modules/next/dist/docs/` before using one you are unsure of.

- Middleware is now `src/proxy.ts`.
- `new Date()`, `Math.random()`, `cookies()`, `headers()` and uncached fetches make a
  component dynamic. Wrap them in a `"use cache"` function (with `cacheLife`) or put the
  component inside `<Suspense>`. The build fails otherwise.
- Read the locale with `next/root-params` (`import { locale } from "next/root-params"`), or
  with next-intl's `getTranslations` / `getLocale`. Do not use the deprecated `setRequestLocale`.
- `PageProps<"/[locale]/...">` and `LayoutProps` are global, generated types (`next typegen`).

## Conventions

- **Data access:** pages and components read catalogue data only through
  `src/lib/catalog/repository.ts`. Never import `src/data/*` from UI code.
- **Dynamic routes:** keep page components non-async; await `params`/`searchParams` in
  child components inside `<Suspense>` with a skeleton fallback (see ARCHITECTURE.md
  "Catalogue"). Otherwise dev mode reports instant-navigation errors.
- **Catalog sync:** never hand-edit `src/data/market-data.json`; re-run `npm run catalog:sync`
  (or `-- --reprice`). Fix a wrong match with `scripts/catalog-sync/overrides.ts`, or tighten
  the matcher with a test in `tests/unit/catalog-sync.test.ts`. Never loosen it without a test.
  Keep crawling robots.txt-compliant and the User-Agent free of personal details.
- **Store rule:** a product is listed only if the sync recorded a photo for it
  (`hasPhotoRecord`). New components also need an entry in `src/data/build-specs.ts`;
  `tests/unit/builder.test.ts` fails otherwise.
- **PC Builder rules** live in `src/lib/builder/compatibility.ts` (pure). Add a rule with a
  test and a `builder.checks.*` message in both languages.
- **Official photos:** add a product's official page to `official-sources.ts`, run
  `npm run catalog:images -- --discover`, look at `.cache/catalog-sync/review.html`, and pin
  only correct, clean shots in `official-picks.ts`. Never pin unreviewed images, and never work
  around a site that blocks automated clients.
- **Product photos** in `public/products/` are third-party, dev-only, and git-ignored. Do not
  commit them or point production at them.
- **Verify in dev too:** some errors (instant validation, hydration) only appear in
  `next dev`. Click through changed pages on the dev server, not just the build.
- **No hardcoded user-facing strings.** Every string goes in `messages/vi.json` *and*
  `messages/en.json` with the same keys and ICU placeholders. `tests/unit/messages.test.ts`
  enforces this. `vi.json` is the type source, so a missing key is a type error.
- **Links:** import `Link`, `redirect`, `useRouter`, `usePathname` from `@/i18n/navigation`,
  never from `next/link` or `next/navigation`. That keeps the locale prefix.
- **Money:** store VND as integers (no decimals). Format with next-intl:
  `format.number(price, "vnd")` (formats are in `src/i18n/formats.ts`). USD is only an
  explicitly labelled estimate.
- **Numbers in messages:** pass years and IDs as strings; ICU groups digits (`2.026` in vi).
- **Styling:** use design tokens (`bg-background`, `text-muted-foreground`, `bg-brand`,
  `text-sale`, `bg-ink`…) defined in `src/app/globals.css`. No raw hex colours in
  components. `brand` is reserved for primary CTAs and highlights, and `sale` for discounts.
  Keep text contrast ≥ 4.5:1.
- **UI primitives:** add shadcn components with `npx shadcn@4.23.1 add <name>`; they land in
  `src/components/ui/`. Import `cn` from `@/lib/utils`.
- **Accessibility:** icon-only buttons need `aria-label`; decorative icons get `aria-hidden`;
  every interactive element must be keyboard reachable with a visible focus ring.
- **Brand name:** read it from `siteConfig.name` (`src/config/site.ts`); never hardcode "ECApp".
- **Server first:** components are Server Components unless they need state or effects.
  Client components use `useTranslations`; server code uses `getTranslations`.
- TypeScript strict; no `any`. Validate external input with Zod.

## Documentation upkeep

When a change lands, update `ROADMAP.md` (tick items), `CHANGELOG.md` (user-visible or
architectural changes) and `ARCHITECTURE.md` (new decisions). Add new env vars to
`.env.example`.

## Repository notes

- `ECApp/` lives inside the parent `WEBNHAC` git repo (a separate music site). Do not touch
  files outside `ECApp/`.
- `legacy/` holds the earlier Appwrite prototype for reference. It is not part of the build
  and is ignored by ESLint.
