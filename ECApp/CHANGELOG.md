# Changelog

All notable changes to ECApp. Format based on [Keep a Changelog](https://keepachangelog.com/).

## [Unreleased]

## [0.5.0] — 2026-11-28 — Official product photos

### Added
- `npm run catalog:images` (scripts/catalog-sync/official-images.ts) fetches product photos
  from manufacturers' own pages. `--discover` builds a contact sheet. Only human-reviewed
  picks (`official-picks.ts`) are downloaded, as WebP ≤ 1600 px on white, with provenance in
  `src/data/product-images.json`.
- 20 products now use official photos (ASUS, Corsair, Logitech, Razer, HyperX, Akko, LG,
  Lian Li, DeepCool, Apple). The rest list why no official image is available.
- PC Builder warning for XMP-only memory on AMD boards.

### Changed
- Official photos take precedence. Shop photos remain only as a fallback, and
  `npm run catalog:sync` no longer downloads them unless `--shop-images` is passed. It never
  touches products that have official photos.
- Builder data corrected from manufacturer spec pages: ASUS Prime RTX 5070 PSU 750 W,
  TUF RTX 5070 Ti PSU 850 W, NZXT H5 Flow clearance 410 mm GPU / 170 mm cooler.

## [0.4.0] — 2026-11-28 — PC Builder; photo-only catalogue

### Added
- PC Builder at `/[locale]/pc-builder`: pick parts for eight slots and get live checks
  (socket, memory type, RAM slots, form factor, GPU length, cooler fit and capacity,
  PSU headroom, graphics requirement), a power meter, a recommended PSU size and a total.
  Incompatible parts are disabled in the picker with the reason. Builds are shareable by
  URL and remembered in the browser.
- Compatibility data for every component (`src/data/build-specs.ts`) and a pure,
  unit-tested engine (`src/lib/builder/compatibility.ts`).
- `warning` (amber) design token for cautions, distinct from errors.
- Catalog sync: several pinned listings per product, `og:image` fallback, retry with the
  next source when a photo download fails.

### Changed
- Store rule: only products with a real photo are listed. 29 products without photos were
  removed, including the six store-built gaming PCs. Gaming PCs and Accessories have no
  products and are hidden from navigation. Their URLs return the not-found page.
- RAM replaced with three DDR5 kits sold by the reference retailers (with prices and photos).

### Fixed
- Mobile pages could scroll sideways when product names were long (grid min-width).

## [0.3.0] — 2026-11-28 — Phase 3: Market prices & product photos

### Added
- `npm run catalog:sync` (scripts/catalog-sync/): a robots.txt-compliant crawler that finds
  our products in retailer sitemaps (GEARVN, An Phát PC, FPT Shop), reads price and photos
  from schema.org JSON-LD, and writes `src/data/market-data.json`. Modes: `--plan`,
  `--only=slugs`, `--reprice`, `--no-images`, `--refresh`.
- Strict product matcher with per-product overrides (`scripts/catalog-sync/overrides.ts`).
- Product photos: `next/image` on cards (first row loads eagerly), search suggestions, and an
  accessible gallery with keyboard-navigable thumbnails on product pages; Product JSON-LD now
  lists images.
- Unit tests for the robots.txt parser, JSON-LD extraction and the matcher, using real retailer
  URLs; e2e price tests no longer depend on specific amounts.

### Changed
- 31 sample products now carry reference market prices; their invented strike-through prices
  are removed. Products without a usable reference price keep their sample pricing.
- Product name corrected: ASUS TUF Gaming VG249Q3A is 23.8", not 24".

## [0.2.0] — 2026-11-28 — Phase 2: Catalogue & search

### Added
- Product catalogue on sample data: 66 products in 16 categories from 30 brands
  (`src/data/`), behind a repository module that the database will replace.
- Category pages `/[locale]/c/[slug]` with brand, price (presets and custom range) and
  in-stock filters, 7 sort orders, pagination, active-filter chips, empty state and a
  mobile filter sheet. All state lives in the URL.
- Product pages `/[locale]/p/[slug]` with price and discount, stock, warranty,
  call-to-order, specification table, similar products, and Product/BreadcrumbList JSON-LD.
- Search page `/[locale]/search?q=` and header autocomplete backed by
  `/api/search/suggest`, with accent-insensitive Vietnamese matching.
- Unit tests for search, URL parsing, filtering/faceting/sorting, sample-data integrity
  and search relevance; e2e tests for listing, filters, product page and search.

### Fixed
- Dev overlay error "Could not validate `instant`" on every link to a not-yet-built page:
  the catch-all 404 route now opts out of instant-navigation validation.
- Dev error "Encountered a script tag while rendering React component" when switching
  language. The switcher now does a full page load instead of a client transition.
- Next.js warning about `scroll-behavior: smooth`: added `data-scroll-behavior` to `<html>`.

## [0.1.0] — 2026-11-28 — Phase 0: Foundation

### Added
- Next.js 16.4 App Router project (TypeScript strict, Tailwind CSS 4, shadcn/ui on Radix,
  Lucide icons) with Cache Components and Partial Prefetching enabled.
- Bilingual routing with next-intl: `/vi` (default) and `/en`, locale detection in
  `src/proxy.ts`, a 1-year `NEXT_LOCALE` preference cookie, and type-checked translation keys.
- VND currency, percent and date formats; Asia/Ho_Chi_Minh time zone.
- Design tokens for light and dark themes (WCAG AA verified), Be Vietnam Pro and
  JetBrains Mono fonts with Vietnamese subsets.
- Site header (search field, category bar, language and theme switchers, account/cart),
  mobile navigation sheet, footer and skip-to-content link.
- Homepage shell: hero with compatibility-check panel, trust strip, category grid,
  PC Builder call-to-action.
- Localized 404 page (with catch-all route), error boundary, SEO metadata with canonical
  and hreflang alternates.
- Vitest suite checking vi/en dictionary parity; Playwright suite covering locale
  redirects, the language switcher, the theme toggle, localized 404s and the skip link.
- Project documentation: CLAUDE.md, README.md, MANIFEST.md, ROADMAP.md,
  ARCHITECTURE.md, `.env.example`.

### Changed
- Moved the previous Appwrite prototype (`js/config.js`, `js/demo-data.js`) to `legacy/`.
