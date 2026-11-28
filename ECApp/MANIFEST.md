# ECApp — Product Manifest

## Vision

A premium, trustworthy place for Vietnamese shoppers to buy gaming and computing hardware,
whether that is a complete gaming PC, a single GPU upgrade, a phone or a new keyboard. It
should combine the catalogue depth of a specialist PC shop with the clarity of a premium
brand store, plus tools such as a compatibility-checked PC Builder that help buyers
choose with confidence.

"ECApp" is a temporary brand name and is configurable (`NEXT_PUBLIC_BRAND_NAME`).

## Audience

- Gamers and enthusiasts building or upgrading PCs (component buyers, PC Builder users)
- Buyers of prebuilt gaming PCs and gaming laptops who want a ready, warrantied system
- General shoppers for smartphones, monitors and peripherals
- Store staff managing catalogue, prices, stock and orders (admin)

## Market requirements

- **Languages:** Vietnamese (default) and English, with locale-prefixed URLs (`/vi`, `/en`),
  a language switcher and a remembered preference.
- **Currency:** VND for all transactions in both languages, formatted per locale
  (vi: `1.990.000 ₫`, en: `₫1,990,000`). An optional USD figure may appear only when
  clearly labelled as an estimate.
- **Time zone:** Asia/Ho_Chi_Minh for dates, sale windows and countdowns.
- **Typography:** full Vietnamese diacritic support (Be Vietnam Pro).

## Product categories

Gaming PCs · Smartphones · Laptops · CPUs · GPUs · Motherboards · RAM · SSDs & HDDs ·
Power supplies · PC cases · CPU coolers · Monitors · Keyboards · Mice · Headsets · Accessories

## Experience principles

1. **Clarity over decoration.** Strong hierarchy, generous whitespace, product imagery
   and specs first. No gratuitous gradients, glassmorphism or over-rounded cards.
2. **Honest pricing.** Show the real price, the discount and stock status plainly.
   Countdown timers must use server time.
3. **Accessible by default.** WCAG AA contrast, full keyboard navigation, visible focus,
   reduced-motion support.
4. **Fast everywhere.** Statically prerendered shells, streamed dynamic data, responsive
   images. Mobile is a first-class layout.
5. **Light and dark themes**, following the system preference by default.

## Feature scope

Status: ✅ done · 🟡 in progress · ⬜ planned

### Foundation
- ✅ Locale routing `/vi` `/en`, auto-detection, persistent preference cookie
- ✅ Language switcher, theme switcher (light / dark / system)
- ✅ Localized SEO metadata with hreflang alternates, localized 404 and error pages
- ✅ Design tokens, typography, responsive header and footer, mobile navigation
- ✅ Translation key-parity tests; type-checked translation keys

### Homepage
- ⬜ Promotional hero banners (managed from admin)
- ⬜ Featured products, best sellers, new arrivals
- ⬜ Flash sales with accurate, server-synchronised countdowns
- ⬜ Gaming PC collections, smartphone collections, recommended components
- 🟡 Category grid (static list; moves to the database in phase 1)
- ✅ PC Builder call-to-action
- ⬜ Brand showcase, recently viewed products, newsletter signup
- ✅ Footer

### Product catalogue
- ✅ Category pages and navigation for all categories above
- ✅ Search with autocomplete (accent-insensitive Vietnamese)
- ✅ Brand filters, price-range filters (plus in-stock filter and sorting)
- ✅ Product detail pages (specs, similar products, structured data); photo gallery pending real images
- ✅ Reference market prices and product photos via `npm run catalog:sync` (photos are dev-only)
- ✅ Store rule: only products with a real photo are listed (Gaming PCs and Accessories currently empty)
- 🟡 Running on sample data (plus market prices) until the database is connected
- ⬜ *Further catalogue requirements: pending, see "Open scope" below*

### Later areas (to be detailed)
- ⬜ Cart, checkout, payment and orders
- ⬜ Customer accounts and authentication
- ✅ PC Builder with compatibility rules (cart integration pending)
- ⬜ Admin: catalogue, inventory, orders, promotions, dashboard charts

## Open scope

The specification received so far ends partway through the **Product Catalog** section,
right after "Price range filters". The remaining requirements are still needed: the rest
of the catalogue filters, product pages, cart/checkout, payments, accounts, PC Builder,
admin and non-functional requirements. Until they arrive, the "Later areas" above are
placeholders based on the stack and the homepage brief. This document will be updated
when the full specification is available.

## Out of scope (for now)

- Native mobile apps
- Marketplace / third-party sellers
- Currencies other than VND for transactions
