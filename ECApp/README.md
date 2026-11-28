# ECApp

A bilingual (Tiếng Việt / English) online store for gaming PCs, PC components, gaming
laptops, smartphones and peripherals, built for the Vietnamese market.

> **Status:** The foundation and the catalogue (category pages with filters, product
> pages and search) are done. The catalogue runs on **sample data** in `src/data/` until
> PostgreSQL is connected. See [ROADMAP.md](ROADMAP.md).

## Requirements

- Node.js 24 or newer (developed on 26)
- npm 11
- PostgreSQL 16 or newer. It is not needed yet; it arrives in phase 1.

## Getting started

```bash
cd ECApp
npm install
cp .env.example .env.local   # then edit values
npm run dev
```

Open http://localhost:3000. It redirects to `/vi`, or to `/en` if your browser prefers English.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server with Turbopack |
| `npm run build` / `npm start` | Production build / serve |
| `npm run typecheck` | Generate route types and run `tsc` |
| `npm run lint` | ESLint |
| `npm test` | Unit tests (Vitest) |
| `npm run test:e2e` | End-to-end tests (Playwright; build first) |
| `npm run check` | typecheck + lint + unit tests |
| `npm run catalog:images` | Download reviewed official product photos (`-- --discover` builds a review contact sheet) |
| `npm run catalog:sync` | Refresh reference prices and product photos from retailers (~6 min; `-- --plan` to preview matches) |

The first time you run e2e tests, install the browser with `npx playwright install chromium`.

### Product photos

Photos are not committed (they belong to their manufacturers; see ARCHITECTURE.md). After
cloning, run `npm run catalog:images` to download them locally. Without them, products show
placeholder art.

## Project layout

```
messages/            vi.json, en.json — all UI text
src/app/[locale]/    routes; every page lives under a locale segment
src/components/      layout/ (header, footer, switchers), ui/ (shadcn primitives)
src/config/          brand settings, category list, catalogue settings
src/data/            SAMPLE catalogue data (replaced by the database later)
src/lib/catalog/     data access (repository), search, filters, URL params
src/i18n/            routing, request config, number/date formats, navigation helpers
src/proxy.ts         locale detection and redirects (Next 16 "proxy", formerly middleware)
tests/unit|e2e/      Vitest and Playwright suites
legacy/              earlier Appwrite prototype, kept for reference only
```

## Configuration

Set the brand name, site URL and support contacts with the `NEXT_PUBLIC_*` variables in
`.env.example`. Nothing in the UI hardcodes "ECApp".

## Documentation

- [MANIFEST.md](MANIFEST.md): product vision, scope and requirements
- [ARCHITECTURE.md](ARCHITECTURE.md): stack, structure and technical decisions
- [ROADMAP.md](ROADMAP.md): phases and progress
- [CHANGELOG.md](CHANGELOG.md): notable changes
- [CLAUDE.md](CLAUDE.md): coding conventions for contributors and AI agents
