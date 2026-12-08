# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

`AGENTS.md` covers repo shape, commands, styling, and conventions. Read it too; keep both in sync when conventions change.

## Commands

```bash
bun install
bun run dev            # next dev --turbopack
bun run build          # prisma generate && next build
bun run lint           # eslint
bun run typecheck      # prisma generate && tsc --noEmit
bun run format         # prettier on **/*.{ts,tsx}
bun test               # all tests (bunfig preloads tests/setup.ts)
bun test app/api/shops/submit/route.test.ts   # single file
bun test -t "returns 500"                     # single test by name
```

Tests live next to source as `*.test.ts` and mock modules with `mock.module(...)` before dynamic `await import(...)`. `tests/setup.ts` stubs `server-only`. `bun run typecheck` and `build` both run `prisma generate` first, so they need no manual step; `bun test` does not.

## Architecture

**Routing / i18n.** Every public page lives under `app/[locale]/` with locales `ms` (default), `en`, `zh`, `ta`. `app/page.tsx` redirects `/` → `/ms`. All copy is in one typed dictionary object in `lib/i18n.ts`; `getDictionary(locale)` returns it and `isLocale()` guards params. Adding a string means adding it to all four locale blocks or TypeScript fails. Admin routes (`app/admin/`) are outside the locale tree and noindex.

**Two independent auth systems — do not mix them.**
- *Admin*: env credentials (`ADMIN_USERNAME`/`ADMIN_PASSWORD`) verified with timing-safe compare, session is an HMAC-signed httpOnly cookie (`lib/admin-auth.ts`). Server actions call `requireAdminSession()`; API routes call `requireAdminRequest(request)` plus `requireSameOriginRequest(request)` for writes. Login attempts rate-limited in-memory (`lib/admin-rate-limit.ts`).
- *End users*: NextAuth v5 with Google, JWT session, Prisma adapter (`lib/auth.ts`). Used only by `app/[locale]/my-gas` for gas-usage tracking (`GasRecord`).

**Data layer.** Prisma 7 with the `PrismaPg` driver adapter. Client is generated into `lib/generated/prisma/` (gitignored) — always import `prisma` from `@/lib/prisma`, never from `@prisma/client`. `DATABASE_URL` is read by `prisma.config.ts` for CLI and by `lib/prisma.ts` at runtime.

**Shop domain invariants.**
- `price` is an integer in **sen** (cents); display divides by 100 (`formatShopPrice` in `lib/shops.ts`).
- Soft delete via `deletedAt`; every public query filters `approved: true, deletedAt: null`.
- Price edits snapshot the *old* price into `PriceHistory` via `snapshotPriceIfChanged`; admin mutations write `AuditLog` via `recordAudit`.
- `ShopRecord` (DB shape) → `UiShop` (UI shape, adds formatted price/distance and map `top`/`left` percentages) mapping lives in `lib/shops.ts`. Distance sorting is server-side in `sortShopsByDistance`.

**API surface.**
- `GET /api/shops` — public, optional `lat`/`lng`/`locale`; distance-sorted when coords given.
- `POST /api/shops` — admin cookie + same-origin.
- `GET|PATCH|DELETE /api/shops/[id]` — GET public (approved only); writes admin.
- `GET /api/shops/[id]/price-history` — public.
- `GET|POST /api/shops/submit` — public submissions; `x-api-key` (`SUBMISSION_API_KEY`) for agent access, in-memory per-IP rate limit, name+radius dedup (`lib/shop-submission.ts`, `lib/shop-dedup.ts`). Shares `parseShopCreateInput` from `app/api/shops/validation.ts`.
- `GET /api/admin/shops/export` — CSV via `lib/shop-csv.ts`.

**UI composition.** `app/[locale]/page.tsx` is a server component that fetches approved shops and passes them plus the dictionary into the client `components/home-page.tsx`, which owns geolocation, view mode, filters, and refetches `/api/shops` after locating the user. Leaflet is imported through `next/dynamic` with `ssr: false` (`components/shops/shop-map-view.tsx`) because it touches `window`. Design tokens are Tailwind v4 variables in `app/globals.css`; `DESIGN.md` is the visual source of truth.

**Deploy.** `Dockerfile` builds with Bun and runs `docker-entrypoint.sh`, which runs `prisma migrate deploy`, then seeds unless `SEED_DB=false`, then `next start`.
