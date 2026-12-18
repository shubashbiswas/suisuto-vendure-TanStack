# Suisuto Monorepo — Developer & Agent Instructions

This document is the primary operational and architectural guide for developers and AI agents working in the **Suisuto** codebase.

---

## 1. Workspace Layout & Package Boundaries

- **Vendure Backend**: [`apps/server`](file:///c:/laragon/www/vendure/apps/server) (NestJS, TypeORM, PostgreSQL, GraphQL APIs).
- **Domain Plugin Packages**: [`apps/packages/`](file:///c:/laragon/www/vendure/apps/packages)
  - [`geoip`](file:///c:/laragon/www/vendure/apps/packages/geoip) (`@suisuto/vendure-geoip-plugin`): Hybrid MaxMind MMDB + remote IP-API fallback, proxy header enrichment.
  - [`multi-market`](file:///c:/laragon/www/vendure/apps/packages/multi-market) (`@suisuto/vendure-multi-market-plugin`): Regional market routing, detection, geo-IP, merchandising.
  - [`multi-hub`](file:///c:/laragon/www/vendure/apps/packages/multi-hub) (`@suisuto/vendure-multi-hub-plugin`): Dual-hub inventory allocation, physical stock locations, split-hub shipping.
- **TanStack Start Storefront**: [`apps/storefront`](file:///c:/laragon/www/vendure/apps/storefront) (React 19, TanStack Router, Vite, Nitro on `:3001`).
- **Documentation Suite**: [`docs/`](file:///c:/laragon/www/vendure/docs) (Complete architecture specifications, SOPs, and runbooks).
- **Start server & TanStack storefront**: `pnpm run dev` (runs server on `:3000`, storefront on `:3001`).
- **Start only server**: `pnpm run dev:server`.
- **Start only TanStack storefront**: `pnpm run dev:storefront`.
- **Run with Docker (Local Testing)**: `docker compose -f docker-compose.local.yml up --build`
- **Run with Docker (Production)**: `docker compose -f docker-compose.prod.yml up -d`
- **Test geoip plugin**: `pnpm run test:geoip` (or `pnpm --filter @suisuto/vendure-geoip-plugin test`).
- **Test multi-market plugin**: `pnpm run test:multi-market` (or `pnpm --filter @suisuto/vendure-multi-market-plugin test`).
- **Test multi-hub plugin**: `pnpm run test:multi-hub` (or `pnpm --filter @suisuto/vendure-multi-hub-plugin test`).

---

## 2. Core Business Principles & Architectural Constraints

1. **Dual-Hub Fulfillment Model**:
   - Bangladesh Hub (`BD_HUB`): Narayanganj / Dhaka, currency `BDT ৳`, domestic logistics (Pathao), local gateway (SSLCOMMERZ).
   - India Hub (`IN_HUB`): Varanasi / Delhi, currency `INR ₹`, domestic logistics (Delhivery), local gateway (Razorpay).
   - Global Export Channel (`DUAL_HUB`): Currency `USD $`, cross-border fulfillment via DHL Express & Stripe.
   - **Automated Fulfillment Splitting**: Orders containing items from multiple supply hubs are automatically split by `MultiHubFulfillmentService` into distinct fulfillment records with independent tracking numbers.
2. **Strict Multi-Market Channel & Campaign Isolation**:
   - Each market (`/`, `/in/`, `/bd/`) has independent catalog channels, pricing, and marketing campaigns.
   - **Market-Switching Cart Retention**: Because Vendure channels isolate active orders by channel and currency, bags created in one market (e.g. INR in `/in`) do not bleed into other markets (e.g. BDT in `/bd`). When a customer switches markets with items in their bag, the storefront displays a luxury confirmation dialog informing them that their bag remains safely preserved in their current market.
   - **Zero Hardcoding**: Never write hardcoded market branching in UI components (e.g. `if (region === 'in') renderDiwali()`). All market styling, heroes, countdowns, section sequences, and promotional badges are driven by the modular market strategy (`src/markets/bd/`, `src/markets/in/`, `src/markets/global/`) conforming to the `MarketExperience` contract.
3. **Hydration Integrity**:
   - Urgency timers and countdowns must run strictly client-side after mount to prevent SSR hydration mismatches.
   - Root layouts must preserve `suppressHydrationWarning` on `<body>` to prevent browser extension attribute collisions.

---

## 3. Vendure Backend Development Guidelines

- **Plugin Architecture**: Implement domain logic as modular Vendure plugin packages inside `apps/packages/`. Keep plugin-specific `customFields`, `settingsStoreFields`, and strategies self-contained inside each plugin's `configuration` callback rather than `apps/server/src/vendure-config.ts`.
- **Plugin Configuration (No `process.env` in Plugins)**: Never read `process.env` directly inside plugin packages. Read environment variables in `apps/server/src/vendure-config.ts` and pass them through `Plugin.init(...)` options and DI option tokens.
- **Market Routing & Allocation**: GeoIP (`@suisuto/vendure-geoip-plugin`), Multi-Market (`@suisuto/vendure-multi-market-plugin`), and Multi-Hub (`@suisuto/vendure-multi-hub-plugin`) manage GeoIP detection, channel routing, stock locations, and split fulfillment.
- **Database Migrations**:
  - Never set `dbConnectionOptions.synchronize: true` in production environments.
  - Generate and run TypeORM migrations using `npx vendure migrate -r`.
- **Transactions, Context & Job Queues**:
  - Admin mutations must be decorated with `@Allow(Permission.SuperAdmin, Permission.Authenticated)` and `@Transaction()` when mutating database state.
  - Always pass `RequestContext` (`ctx`) to Vendure services and `TransactionalConnection` calls (and use the inner `txCtx` inside `connection.withTransaction(ctx, async txCtx => ...)`).
  - Create custom background job queues in `onModuleInit()` via `JobQueueService.createQueue(...)` for long-running downloads or external webhooks.
  - Never commit `.env` files, API tokens, or runtime data.

---

## 4. Storefront Architecture & TanStack Start Conventions

### 4.1 Route Pairing Rule
- **File-system routing** via TanStack Router (`routeTree.gen.ts` is auto-generated).
- **Paired Route Requirement**: Every public page must have both a root route and a regional variant:
  - Root: `apps/storefront/src/routes/page.tsx`
  - Regional: `apps/storefront/src/routes/$region.page.tsx`
  - Root campaign: `apps/storefront/src/routes/campaign.$slug.tsx` and `campaign.$slug.$.tsx`
  - Regional campaign: `apps/storefront/src/routes/$region.campaign.$slug.tsx` and `$region.campaign.$slug.$.tsx`

### 4.2 Dynamic Section Composition
- Storefront homepages and landing pages use [`HomepageSectionRenderer`](file:///c:/laragon/www/vendure/apps/storefront/src/site/home/homepage-section-renderer.tsx) to dispatch section configs:
  - `hero`: Dynamic hero with Vendure Asset optimization.
  - `countdown`: Urgency countdown timer.
  - `campaign-banner`: Editorial banner showcasing sub-collections.
  - `featured-collection`: Product grid rendering specific collection slugs (e.g. `'atelier'`).
  - `artisan-story`: Handloom heritage story.
  - `newsletter`: VIP email capture.

### 4.3 Asset Optimization
- Use [`getOptimizedAssetUrl`](file:///c:/laragon/www/vendure/apps/storefront/src/platform/vendure/asset.ts) and `getAssetSrcSet` for responsive WebP images.
- Set `fetchPriority="high"` and `loading="eager"` on campaign and homepage hero images.

### 4.4 Multi-Tier Header Navigation
Defined in [`apps/storefront/src/site/navigation/`](file:///c:/laragon/www/vendure/apps/storefront/src/site/navigation/):
1. **Tier 1 (`luxury-top-utility.tsx`)**: Region, currency, language, dark mode.
2. **Tier 2 (`announcement-marquee.tsx`)**: Moving campaign privileges and promo codes.
3. **Tier 3 (`navbar.tsx`)**: Logo (center), mega-menu (left), search/user/wishlist/cart (right).

### 4.5 Feature Modules
- **Campaigns** ([`features/campaigns/`](file:///c:/laragon/www/vendure/apps/storefront/src/features/campaigns/)): Types, GraphQL documents, 30s TTL in-memory caching (`campaign.server.ts`), and landing page loader functions.
- **Wishlist** ([`features/wishlist/`](file:///c:/laragon/www/vendure/apps/storefront/src/features/wishlist/)): React Context + `localStorage`, cross-tab synchronization.
- **Market Detection** ([`features/market/`](file:///c:/laragon/www/vendure/apps/storefront/src/features/market/)): Edge country detection from reverse proxy headers and non-intrusive soft suggestion banner (`geo-suggestion-banner.tsx`).
- **Product Cards & Detail** ([`features/products/`](file:///c:/laragon/www/vendure/apps/storefront/src/features/products/)): Single-variant instant Add-to-Bag, multi-variant option selection, and custom fields (`originHub`, `fabricCareGuide`, `modelSpecs`).

### 4.6 Modular Market Architecture (`src/markets/`)
- Each geographic market maintains an isolated feature folder:
  - Bangladesh (`src/markets/bd/`): Jamdani, Panjabi, Narayanganj hub, BDT ৳.
  - India (`src/markets/in/`): Banarasi, Bridal couture, Varanasi hub, INR ₹.
  - Global (`src/markets/global/`): Runway ateliers, USD $, cross-border logistics.
- All markets adhere to the `MarketExperience` contract in `src/markets/types.ts`.
- Dispatching is resolved via `getMarketExperience(regionCode)` in `src/markets/registry.ts`.
- Components (`navbar.tsx`, `footer.tsx`) must never contain hardcoded `if (region === 'in')` branches; instead, consume the dynamic `MarketExperience` configuration.

### 4.7 i18n & Localization
- Managed with Paraglide JS (`@/paraglide/messages.js`).
- Supported languages: English (EN), Bengali (BN `বাংলা`), Hindi (HI `हिन्दी`).
- Compile translation dictionaries with `pnpm --filter storefront generate:i18n`.

### 4.8 Cache Revalidation Webhook
- Endpoint: `/api/revalidate`
- Pattern: `/^campaigns?(-.+)?$/`
- Allows Vendure Admin API or webhook triggers to purge edge and in-memory caches instantly when campaign data changes.

---

## 5. Quality Checklist & Verification Commands

Always run these verification commands before declaring work complete:

1. **Storefront Type Checking**:
   ```bash
   pnpm --filter storefront check-types
   ```
2. **Storefront Production Build**:
   ```bash
   pnpm --filter storefront build
   ```
3. **Backend Build Check**:
   ```bash
   pnpm --filter server build
   ```
4. **Database Migrations Check**:
   ```bash
   cd apps/server && npx vendure migrate -r
   ```

---

## 6. Token-Efficient Verification & Search Hygiene

- During iteration, run **`pnpm run verify:quick`** (builds workspace plugin packages, runs `test:geoip`, `test:multi-hub`, `test:multi-market`, and `storefront` typecheck cleanly with suppressed ANSI spinners).
- Before final handoff, run **`pnpm run verify:full`** to execute all 4 checks above plus `storefront build`, `server build`, and `vendure migrate -r` with concise summary output instead of verbose build progress bars.
- When searching with `grep`, always exclude generated and cached outputs (`--exclude-dir=node_modules --exclude-dir=dist --exclude-dir=.output --exclude-dir=.tanstack --exclude='graphql-env.d.ts' --exclude='routeTree.gen.ts' --exclude='pnpm-lock.yaml'`).
- Set `CI=true` or use `--progress=plain` / `--quiet` when running Docker/Compose builds from agent shells.
