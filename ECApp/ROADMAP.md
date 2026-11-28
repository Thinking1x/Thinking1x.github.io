# ECApp — Roadmap

Legend: ✅ done · 🟡 in progress · ⬜ not started · ⛔ blocked

Each phase ends with `npm run check`, `npm run build` and `npm run test:e2e` passing, and
the docs updated.

## Phase 0 — Foundation ✅ (2026-11-28)

- ✅ Inspected the existing `ECApp/`: two vanilla-JS Appwrite files, moved to `legacy/`
- ✅ Next.js 16.4 App Router, TypeScript strict, Tailwind CSS 4, shadcn/ui (Radix), Lucide
- ✅ next-intl 4: `/vi` + `/en` routing, proxy-based detection, 1-year locale cookie,
  typed messages, VND/date formats, Asia/Ho_Chi_Minh time zone
- ✅ Design tokens (light/dark, AA contrast verified), Be Vietnam Pro + JetBrains Mono
- ✅ Header (search field, category bar, language/theme switchers, cart/account),
  mobile sheet navigation, footer, skip link
- ✅ Homepage shell: hero, trust strip, category grid, PC Builder CTA
- ✅ Localized 404 (catch-all) and error boundary; hreflang + canonical metadata
- ✅ Vitest (dictionary parity) and Playwright (routing, switchers, keyboard) suites
- ✅ Project docs: CLAUDE, README, MANIFEST, ROADMAP, ARCHITECTURE, CHANGELOG, .env.example

## Phase 1 — Data layer ⛔ (needs a PostgreSQL instance)

Phase 2 was built first on in-repo sample data behind `src/lib/catalog/repository.ts`;
this phase replaces that module's internals, not the pages.

- ⬜ Choose the database host (local Docker / Neon / Supabase / other)
- ⬜ Prisma 7 + `@prisma/adapter-pg`, `prisma.config.ts`, migration workflow
- ⬜ Schema: Category (tree, localized names), Brand, Product (localized name/description,
  slug, VND integer prices, sale windows), ProductVariant/SKU, Inventory, ProductImage,
  structured specs (typed per category for PC Builder), Collection, Banner
- ⬜ Seed script: realistic catalogue across all 16 categories, in both languages
- ⬜ Data-access layer with `"use cache"` + cache tags for revalidation

## Phase 2 — Catalogue & search ✅ (2026-11-28, on sample data)

- ✅ Sample catalogue: 66 products across all 16 categories, 30 brands, vi/en summaries
- ✅ Repository module as the single data-access point (swap to Prisma in phase 1)
- ✅ Category listing pages (`/c/[slug]`): sorting (7 options), pagination, skeletons
- ✅ Brand, price-range (presets + custom) and in-stock filters: URL-driven, shareable,
  optimistic UI, removable chips, empty state; mobile filter sheet
- ✅ Search page (`/search?q=`) with the same filters, plus header autocomplete
  (WAI-ARIA combobox, debounced, keyboard navigation, `/api/search/suggest`)
- ✅ Accent-insensitive Vietnamese search ("card do hoa", "rtx5070") with relevance ranking
- ✅ Product card (price, discount, key specs, rating, sold, stock)
- ✅ Product detail page (`/p/[slug]`): price block, stock, warranty, call-to-order,
  specs table, similar products, Product + BreadcrumbList JSON-LD, localized metadata
- ✅ Unit tests (search, params, query, data integrity, relevance) and e2e tests
- ⬜ Product photo gallery: needs real images (admin upload, phase 7); placeholder art for now
- ⬜ *Remaining catalogue requirements from the full spec (pending)*

## Phase 3 — Market prices & product photos ✅ (2026-11-28)

- ✅ `npm run catalog:sync`: robots.txt-compliant crawler (per-host queue, Crawl-delay,
  retries, generic User-Agent, 24 h sitemap cache) for GEARVN, An Phát PC and FPT Shop
- ✅ Product discovery via sitemaps + strict model matcher (variants, product lines,
  capacities, chip families, category guards); scraped titles re-verified
- ✅ Prices from schema.org JSON-LD; policy = lowest in-stock reference price;
  "call for price" (≤ 50.000 ₫) ignored; invented compare-at prices dropped
- ✅ Review warnings for disagreeing sources; `--plan`, `--only`, `--reprice`, `--no-images`
- ✅ Photos downloaded with provenance (source, page, date) to `public/products/` (git-ignored)
- ✅ `next/image` product images on cards, search suggestions and a product gallery
- ✅ Result of first run: 31 products re-priced, 37 with photos, 23 not sold by these sources
- ✅ Official manufacturer photos (`npm run catalog:images`): 20 of 40 products, 49 human-reviewed
  images; shop photos are now only a fallback and no longer downloaded by default
- ⬜ Official photos for the other 20: AMD, MSI, Gigabyte, Kingston, Seagate and G.Skill block
  automated access; Intel publishes no product photos; Samsung 990 Pro / S25 Ultra, NZXT H5 and
  Razer Huntsman pages had no usable shot → request media kits from brands/distributors
- ⬜ Confirm reseller usage of manufacturer images with each brand/distributor before launch
- ✅ Products without a real photo removed (store rule, enforced in the repository); RAM
  replaced with three DDR5 kits the retailers sell → 40 products, all with photos
- ⬜ Schedule the sync (cron/CI) once prices live in the database

## Phase 3b — Homepage merchandising ⬜

- ⬜ Hero banners managed in DB
- ⬜ Flash sale section with server-synchronised countdown
- ⬜ Featured / best sellers / new arrivals / collections rails
- ⬜ Brand showcase, recently viewed (client storage), newsletter signup (Zod + RHF)
- ⬜ Motion: subtle entrance/hover animations respecting reduced motion

## Phase 4 — Cart, checkout & orders ⬜ (*scope pending full spec*)

- ⬜ Cart (Zustand + persistence; server re-pricing at checkout)
- ⬜ Checkout form (React Hook Form + Zod, Vietnamese address fields)
- ⬜ Payment methods (COD, bank-transfer QR to start; gateways TBD)
- ⬜ Order lifecycle and confirmation emails

## Phase 5 — Accounts & auth ⬜

- ⬜ Auth.js: decide v5 beta vs alternative (see ARCHITECTURE risks)
- ⬜ Sign-in/up, profile, addresses, order history, wishlist

## Phase 6 — PC Builder 🟡 (core done 2026-11-28)

- ✅ `/pc-builder`: 8 slots (CPU, motherboard, RAM, GPU, storage, PSU, case, cooler)
- ✅ Compatibility engine: socket, DDR generation (board + CPU), RAM slots, board form factor,
  GPU length, cooler socket/height/capacity, PSU headroom (×1.3) and GPU-maker PSU minimum,
  iGPU-less CPUs require a GPU; live status, power meter, recommended PSU size
- ✅ Picker greys out incompatible parts with the reason; filter within a slot
- ✅ Shareable URL (`?cpu=…&motherboard=…`) + browser persistence; call-to-order
- ✅ Structured compatibility data per product (`src/data/build-specs.ts`)
- ⬜ Add whole build to cart (needs phase 4)
- ⬜ Verify approximate GPU lengths / case clearances against manufacturer pages
- ⬜ More parts per slot (only 1 cooler and 2 PSUs today), multiple storage drives

## Phase 7 — Admin ⬜

- ⬜ Role-based access, product/inventory/order/banner management
- ⬜ Dashboard with Recharts (revenue, orders, top products)

## Phase 8 — Hardening & launch ⬜

- ⬜ Performance budget, image pipeline, sitemap/robots, structured data
- ⬜ Accessibility audit, cross-browser e2e, error monitoring
- ⬜ Deployment (Vercel or Docker) and CI

## Risks & dependencies

| Risk | Impact | Mitigation |
| --- | --- | --- |
| Spec truncated after "Price range filters" | Phases 2–8 scope incomplete | Obtain the remaining spec before phase 2 detail work |
| No local PostgreSQL / Docker on dev machine | Blocks phase 1 | Use a hosted Postgres (e.g. Neon free tier) or install Docker |
| Auth.js v5 is still beta (`5.0.0-beta.32`) | API churn | Isolate auth behind `src/lib/auth`; re-evaluate in phase 5 |
| Prisma npm `latest` is an 8.0 RC | Accidental pre-release install | Pin Prisma 7.10.x explicitly |
| Cache Components is a new rendering model | Build errors from dynamic APIs | Conventions in CLAUDE.md; keep data access in cached functions |
| Product images and real catalogue data | Visual quality depends on assets | Crawled photos for development; licensed images + admin upload before launch (phase 7) |
| Crawled photos are third-party copyrighted (some carry retailer watermarks) | Legal exposure if published | Git-ignored, provenance recorded, documented as dev-only; replace before going public |
| Reference prices can be stale or wrong (call-for-price, out-of-stock listings) | Wrong price shown | Sanity floor, title re-verification, spread warnings; review `warnings` after each sync |
| Sample prices, ratings and specs are invented | Could mislead if shipped | Clearly labelled in `src/data/`; ratings excluded from JSON-LD; replace before launch |
| Unknown product/category slugs return 200 + noindex (streamed `notFound()`) | Minor SEO nuance | `dynamicParams` is unavailable with Cache Components; revisit with the DB |
