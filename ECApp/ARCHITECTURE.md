# ECApp — Architecture

## Stack (pinned versions as installed)

| Concern | Choice | Version | Notes |
| --- | --- | --- | --- |
| Framework | Next.js App Router | 16.4.6 | Cache Components + Partial Prefetching on, Turbopack |
| UI runtime | React | 19.3 | |
| Language | TypeScript (strict) | 5.9 | TS 7 (native port) avoided until Next's type-checker supports it |
| Styling | Tailwind CSS | 4.3 | CSS-first config in `globals.css`, `@tailwindcss/turbopack` loader |
| Components | shadcn/ui (Radix base) | CLI 4.23 | Generated into `src/components/ui`; `cn` package for class merging |
| Icons | lucide-react | 1.83 | |
| i18n | next-intl | 4.16 | Locale from `next/root-params` |
| Theming | next-themes | 0.4 | `class` strategy, system default |
| Validation | Zod | 4.6 | |
| Unit tests | Vitest | 5.1 | |
| E2E tests | Playwright | 1.65 | Desktop Chrome + Pixel 7 projects |
| *Planned* | PostgreSQL + Prisma 7, Auth.js, React Hook Form, Zustand, Motion, Recharts | | Added in the phase that needs them |

Node 24+ is required (`engines`).

## Directory structure

```
ECApp/
├─ messages/{vi,en}.json         All UI text. vi.json is the type source.
├─ src/
│  ├─ app/
│  │  ├─ globals.css             Design tokens + Tailwind theme
│  │  └─ [locale]/               Root layout lives here (no app/layout.tsx)
│  │     ├─ layout.tsx           <html lang>, fonts, providers, header/footer, metadata
│  │     ├─ page.tsx             Homepage
│  │     ├─ not-found.tsx        Localized 404
│  │     ├─ error.tsx            Localized error boundary
│  │     └─ [...rest]/page.tsx   Catch-all → notFound() so unknown URLs get the localized 404
│  ├─ components/{layout,providers,ui}/
│  ├─ config/                    site.ts (brand), categories.ts (static category list)
│  ├─ i18n/                      routing.ts, request.ts, formats.ts, navigation.ts
│  ├─ lib/utils.ts               cn()
│  ├─ proxy.ts                   next-intl locale negotiation (Next 16 Proxy)
│  └─ types/next-intl.d.ts       AppConfig augmentation (typed keys/locales/formats)
├─ tests/{unit,e2e}/
└─ legacy/                       Prior Appwrite prototype (not built)
```

## Request flow and i18n

1. A request for `/` or any path without a locale hits `src/proxy.ts`.
2. next-intl picks the locale in this order: the `NEXT_LOCALE` cookie (1 year), then
   `Accept-Language`, then the default `vi`. It redirects with a 307 to `/{locale}/…`.
3. `app/[locale]/layout.tsx` is the root layout. `generateStaticParams` returns `vi` and
   `en`, which Cache Components requires for root params.
4. `src/i18n/request.ts` resolves the locale via `next/root-params` (no `headers()` call),
   so pages remain **statically prerenderable per locale**. In Server Actions and Route
   Handlers, where root params are unavailable, it falls back to the default locale unless
   an explicit locale is passed.
5. Messages, formats (`vnd`, `usdEstimate`, `percent`, dates) and the
   `Asia/Ho_Chi_Minh` time zone are provided per request. `NextIntlClientProvider`
   forwards them to client components.

Build output today: `/vi` and `/en` are fully static (○); the catch-all is partial-prerendered.

## Catalogue (phase 2)

```
src/data/                 sample-products.ts, brands.ts   <- replaced by PostgreSQL in phase 1
src/lib/catalog/
  types.ts                Product, CatalogQuery, CatalogResult, spec keys (mirrors future schema)
  repository.ts           ONLY module that reads data (server-only); async API stays stable
  query.ts                pure filter / facet / sort / paginate  (-> SQL later)
  search.ts               accent-insensitive tokenising + weighted scoring
  params.ts               URL <-> CatalogQuery (Zod), shared by server and client
src/components/catalog/   card, price, filters, results, breadcrumbs
src/components/search/    autocomplete combobox
src/app/[locale]/c/[category], p/[slug], search;  src/app/api/search/suggest
```

- **URL is the state.** `?brand=asus,msi&min=…&max=…&stock=1&sort=…&page=…`, which is
  parsed by `parseCatalogParams` and serialised canonically by `toSearchParams` (defaults
  omitted, brands sorted). Client filters push new URLs inside one shared transition
  (`CatalogTransition`). `useOptimistic` makes controls respond instantly while the grid
  dims (`aria-busy`).
- **Facets** count brands with every filter applied *except* the brand filter, so
  shoppers can widen a selection. Selected brands stay listed even at 0.
- **Search** strips diacritics (incl. `đ`) and matches tokens at word starts, plus
  digit-bearing tokens against space-less text (`rtx5070`). All tokens must match. Fields
  are weighted (name 10, brand 8, category 6, SKU 5, specs 3, summary 1), and results
  under 40% of the best score are dropped to cut accent-collision noise.
- **Page structure.** Page components are *not* async. `params`/`searchParams` promises
  are awaited inside `<Suspense>` children (with skeleton fallbacks) so the shell
  prerenders and client navigations stay instant. Product pages are fully static (132);
  category pages are partially prerendered.
- **Unknown slugs** call `notFound()` inside the streamed boundary. They render the
  localized 404 with `noindex` but an HTTP 200, because `dynamicParams` is unavailable
  under Cache Components.
- **Structured data** omits `aggregateRating` until reviews are real.

## Catalog sync (phase 3)

```
scripts/catalog-sync/
  config.ts      sources (sitemaps, delays, categories), category URL guards, pricing policy
  robots.ts      robots.txt parser (RFC 9309 + Crawl-delay + Content-Signal)
  http.ts        polite fetch: robots check per request, one request at a time per host
  extract.ts     schema.org Product JSON-LD + sitemap parsing
  match.ts       product ↔ URL/title matcher (strict by design)
  overrides.ts   per-product match name / reject words / pinned URLs
  index.ts       orchestration → src/data/market-data.json + public/products/<slug>/
src/lib/catalog/market-data.ts   overlays the results onto the sample catalogue
```

- **Crawling etiquette.** We only use sources whose robots.txt allows product pages
  (checked 2026-11-28). Every request is checked against robots.txt; requests to one host are
  serialised at max(robots Crawl-delay, 3–5 s). The User-Agent is generic and contains no
  personal details. Sitemaps are cached for 24 h. GEARVN declares
  `Content-Signal: use=reference`; reference pricing is within that.
- **Matching** prefers "no match" to a wrong match. Model numbers must appear. Variant words
  (Ti, Pro, Max, WiFi, Heatsink…) and board-partner lines (Prime, TUF, Ventus…) must agree.
  Storage capacities, screen sizes and Hz/W values must not conflict. Prebuilt PCs and
  accessories are excluded. Scraped titles are re-checked with the same rules.
- **Pricing.** Selling price = lowest in-stock reference price (else lowest listed). Prices
  under 50.000 ₫ are "call for price" placeholders and are ignored. Our invented compare-at
  prices are dropped: a strike-through must be our own former price, never a competitor's.
  Stock, ratings and sold counts remain sample data.
- **Photos are for development only.** They are third-party copyrighted images, some
  carrying retailer watermarks (An Phát). `robots.txt` permission to crawl is not a licence
  to republish. They are git-ignored, and `market-data.json` records source, page and date
  for each. Before launch, replace them with manufacturer/distributor media-kit images or
  your own photography. The overlay only uses images that exist on disk, so a fresh clone
  shows placeholders.

## Official product photos

```
scripts/catalog-sync/official-sources.ts  product → official page (+ match tokens, render flag); blocked brands
scripts/catalog-sync/official-images.ts   --discover (contact sheet) / download reviewed picks
scripts/catalog-sync/official-picks.ts    GENERATED reviewed picks (exact image URLs) + rejected pages
src/data/product-images.json              provenance: owner, page, source file, size, date
src/lib/catalog/market-data.ts            overlay: official photos > shop photos (fallback)
```

- **Source policy:** photos come from manufacturers' own product pages, never from shops.
  Pages and image hosts go through the same robots.txt-enforcing, per-host-throttled client.
  Sites that refuse automated clients (AMD, MSI, Gigabyte, Kingston, Seagate) or disallow
  crawling (G.Skill) are **not** worked around. Their images should come from the brand or a
  distributor.
- **Human review is mandatory.** Discovery ranks candidates (schema.org Product images >
  Open Graph > page images mentioning the model or part number, with logos, payment marks and
  navigation tiles filtered out). Automatic picks were wrong in practice: the S25 Edge was
  shown on the S25 Ultra page, the Huntsman Mini on the TKL page, and marketing banners
  appeared. Only URLs pinned after review are downloaded.
- **Normalisation:** WebP, ≤ 1600 px, flattened on white, so product tiles look consistent.
- **Rights:** manufacturer images are owned by the brand. They are customarily licensed to
  authorised resellers, but confirm with each brand or distributor before launch. Files stay
  git-ignored; provenance is committed.

## PC Builder

```
src/data/build-specs.ts            compatibility data per product slug (slot-typed)
src/lib/builder/types.ts           slots, slot → category, spec shapes
src/lib/builder/compatibility.ts   pure rules: checkBuild, conflictsFor, missingSlots, PSU sizing
src/lib/catalog/repository.ts      getBuilderCatalog(): listed products with build specs
src/components/builder/            PcBuilder (state, summary), PartPicker (sheet)
src/app/[locale]/pc-builder/       static page; builder renders client-side under Suspense
```

- **State lives in the URL** (`?cpu=slug&motherboard=slug…`) for sharing. It is updated with
  `history.replaceState`, so there is no server round trip. It is mirrored to `localStorage`
  so a build survives visiting a product page. Unknown or wrong-slot slugs are ignored.
- **Rules** return `{ id, status: ok|warn|error, slots, message, values }`. Messages are
  translation keys, type-checked against `builder.checks`. The picker disables a part when
  choosing it would create an error with parts already chosen in other slots.
- **Power:** load = CPU peak package power + GPU board power + 70 W. The PSU passes at
  ≥ 1.3× load, warns between 1.0–1.3×, and fails below that. The GPU maker's PSU minimum
  is a warning.
- **Data quality:** sockets, memory, iGPU, form factors and wattages are manufacturer
  specs. GPU lengths and case clearances are approximate (±10 mm). The page says so and
  staff re-check at assembly.

## Rendering strategy

- **Static shell + streamed data.** Layout, navigation and marketing copy prerender.
  Catalogue data will be read through `"use cache"` functions tagged per entity
  (`product:{id}`, `category:{slug}`) and invalidated from admin mutations.
- **Per-user and real-time data** (cart count, stock at checkout, flash-sale remaining
  quantity) render inside `<Suspense>` boundaries as dynamic holes.
- **Flash-sale countdowns** compute from a server-issued end timestamp plus a server-time
  offset, never from the client clock alone.

## Design system

- Tokens are CSS variables in `globals.css`, named to match shadcn/ui. Extra roles:
  `brand` (ember orange, used for CTAs), `sale` (discount red), `success`, and `ink` (a
  feature panel that stays dark in both themes).
- Contrast was checked numerically (OKLCH → sRGB → WCAG). Every text pair is ≥ 4.5:1.
- Radius base is 0.5rem, tighter than the shadcn default, to avoid an over-rounded look.
- Fonts: Be Vietnam Pro (UI; designed for Vietnamese) and JetBrains Mono (specs/labels),
  both with the `vietnamese` subset via `next/font`.
- `prefers-reduced-motion` disables animations globally.

## Decisions log

| # | Decision | Rationale |
| --- | --- | --- |
| 1 | Replace the vanilla-JS/Appwrite prototype with the recommended Next.js stack | Existing code was two files with no build system; the spec requires SSR, i18n routing, Postgres and typed code. Legacy kept for reference. |
| 2 | `localePrefix: "always"` | Unambiguous, cacheable URLs per locale and clean hreflang. |
| 3 | Category slugs are shared across locales (`/vi/c/gpu`, `/en/c/gpu`) | Simpler routing and redirects; localized names live in messages and DB. Revisit if SEO requires localized slugs. |
| 4 | Locale via `next/root-params`, not `setRequestLocale` | The latter is deprecated in next-intl 4.16; root params keep pages static. |
| 5 | Prices stored as integer VND | VND has no minor unit, so integers avoid float errors. |
| 6 | Pin Prisma 7.10.x (not the npm `latest` 8.0 RC) | Stability. |
| 7 | TypeScript 5.9 (the template default) instead of TS 7 | Compatibility with Next's build-time type checking. |
| 8 | Dictionary parity enforced by unit test + typed keys | The spec forbids hardcoded strings; this catches drift between vi and en automatically. |
| 9 | Static category config until phase 1 | Navigation can ship before the database exists; `key` matches future DB slugs. |
| 10 | The language switch is a full page load (`window.location.assign`) | The locale is the root layout's param, so a soft navigation remounts the entire tree, and React 19 rejects next-themes' inline script when it is re-created on the client. All content changes anyway. |
| 11 | Build the catalogue UI on sample data behind a repository before the DB exists | Unblocks UI work; the DB swap touches one module. Signatures are async already. |
| 12 | Product names untranslated; summaries and spec labels localized; spec values neutral | Matches Vietnamese retail practice ("16 GB GDDR7") and halves the content to maintain. |
| 13 | Optimistic filter state (`useOptimistic`) | Controlled inputs otherwise lag a server round-trip behind the click. |
| 14 | Crawl reference prices from JSON-LD via sitemaps, not HTML scraping or site search | Structured, stable, and allowed by robots.txt (search pages are usually disallowed). |
| 15 | Strict matcher + per-product overrides instead of fuzzy matching | A wrong price/photo on a product is worse than none; overrides keep exceptions local. |
| 16 | Crawled photos git-ignored and documented as dev-only | Crawl permission ≠ republishing rights; keeps third-party images out of the repo. |
| 17 | List only products with a photo record (checked against market-data, not files) | Store rule from the product owner. Checking records keeps fresh clones consistent; they show placeholders until synced. |
| 18 | Builder state in URL + localStorage, rules in a pure module | Shareable builds, no backend needed yet; the same rules can later run server-side for cart validation. |
| 19 | Empty categories hidden from navigation and 404 | No dead ends; categories reappear automatically when products are added. |
| 20 | Photos from manufacturer pages with mandatory human review; shop photos only as fallback | Higher quality, no shop watermarks, clearer rights; automated picks proved unreliable. |
| 21 | Keep products whose brand blocks automated access, using the shop photo as a fallback | Removing them would leave the PC Builder with no CPUs. Media kits can replace the fallbacks. |

## Legacy

`legacy/js/config.js` encodes business rules worth carrying into phase 4:
a flat shipping fee of 30.000 ₫ (free from 500.000 ₫), COD and bank-transfer QR payments,
and the order status flow `pending → confirmed → shipping → delivered / cancelled`.
Its Appwrite IDs and Cloudflare upload-worker URL belong to the parent music site and
are **not** reused.
