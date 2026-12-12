# Architectural & Implementation Decisions

## Phase 0

1. **Tailwind CSS v3 with CSS Variable Token Lock**
   - Chose Tailwind CSS v3 with explicit `theme.colors` mapped solely to PRD 7.2/7.3 CSS variables (`--color-*`) instead of extending default Tailwind palettes. This prevents accidental usage of off-brand colors while supporting light/dark theme switching via `.dark` class before React mounts.

2. **Self-Hosted Subset Fonts in `public/fonts/`**
   - Installed `@fontsource/poppins`, `@fontsource/noto-sans-gujarati`, and `@fontsource/noto-sans-devanagari` and extracted only the required `.woff2` subset files (`latin`, `devanagari`, `gujarati` in weights 400, 500, 600, 700) into `public/fonts/` with explicit `@font-face` rules (`unicode-range`, `font-display: swap`). Only `poppins-latin-400` and `poppins-latin-600` are preloaded in `index.html`, per PRD 7.4.

3. **Supabase Publishable / Anon Key Handling**
   - Existing `.env` in workspace used `VITE_SUPABASE_PUBLISHABLE_KEY`, while the codebase standardizes on `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (matching `.env.example` and `.env.local`). `src/lib/supabase.ts` reads `VITE_SUPABASE_ANON_KEY` first and falls back to `VITE_SUPABASE_PUBLISHABLE_KEY` for compatibility.

4. **TypeScript Strictness**
   - Enabled `strict: true`, `noImplicitAny: true`, `noUnusedLocals: true`, `noUnusedParameters: true`, and `noUncheckedIndexedAccess: true` in `tsconfig.json`.

5. **Capacitor Barcode Scanner Plugin**
   - Selected `@capacitor-mlkit/barcode-scanning` (official MLKit-based Capacitor plugin compatible with Capacitor 9 / Android) for the PRD section 2 barcode scanner requirement.

6. **Router & SSG Setup**
   - Used `react-router-dom` v6 with `vite-react-ssg` (`ViteReactSSG`) so Phase 1+ public routes can be statically prerendered while `/app`, `/admin`, `/login`, `/signup`, and dev-only `/health` stay client-rendered and `noindex`.

7. **PWA Disabled in Phase 0**
   - Configured `vite-plugin-pwa` with `disable: true` in `vite.config.ts` so service worker caching does not interfere with Phase 0–5 development; will be enabled in Phase 6 (web only, disabled inside Capacitor).

8. **Explicit API Role GRANTs Policy**
   - Every new table, view, sequence, and function exposed through the API must have explicit GRANTs in its own migration. Grant only what each role needs (e.g. SELECT/INSERT/UPDATE/DELETE per table) and rely on RLS for row access. Never grant anything to `anon` unless a public page needs it. Private tables get no `anon` grants. Revoke `EXECUTE` from `public` on `SECURITY DEFINER` functions and grant it only to the roles that need it.

## Phase 1

9. **Dark Theme Contrast & Button Primary Token**
   - While `--color-magenta` lifts to `#E0408A` in dark mode for links/icons on `#1A0610`/`#2A0B1B` (passing 4.5:1 AA), white `#FFFFFF` text on `#E0408A` is 3.77:1. Solid primary buttons/badges therefore use `--color-btn-primary: #C81E6B` (`5.30:1` with `#FFFFFF` in both light and dark themes), outline buttons use `border-muted text-ink` in dark mode, and `BrandLogo` swaps automatically between light and dark SVG wordmarks.

10. **Edge Functions with New Publishable Keys (`sb_publishable_`)**
    - Deployed with `--no-verify-jwt` because the client uses `sb_publishable_` keys. Every Edge Function explicitly reads the `Authorization: Bearer <token>` header, verifies the caller via `supabase.auth.getUser(token)`, and checks `profiles.role` and `profiles.status` using the service role client.

11. **Pre-Launch `noindex` Gate (`VITE_ALLOW_INDEXING`)**
    - Defaulted `VITE_ALLOW_INDEXING=false` across `.env.example`, `.env.local`, `SeoHead`, `generate-seo-files.mjs`, and `X-Robots-Tag: noindex, nofollow` in `vercel.json` until Phase 4 public launch.

12. **Internal Rate-Limit Schema (`app_private`)**
    - Placed `join_rate_limits` inside a private `app_private` schema with all privileges revoked from `PUBLIC`, `anon`, and `authenticated` so rate-limit state is never exposed via PostgREST while keeping `join_family` rate-limited (5 attempts / 15 minutes).

13. **Remote Local Workflow vs. CI Stack**
    - Because Docker is unavailable on the local development machine, local commands target `--remote` (`supabase db push --remote`, `supabase gen types typescript --remote`, `supabase functions deploy`), while GitHub Actions CI (`rls` and `e2e` jobs) runs `supabase start` against a local Docker Supabase stack.

## Pre-Fixes, Staff Access & Phase 2

14. **Public JS Bundle Budget (`< 150 KB` gzip) via `React.cloneElement` in `Button`**
    - Replaced `@radix-ui/react-slot` inside `Button.tsx` with direct `React.cloneElement` attribute merging when `asChild` is set, preventing public SSG routes from pulling `vendor-radix` (`~19 KB` gzip) into initial public chunks and keeping total public initial JS at `138.10 KB` gzip.

15. **Hidden Staff Panel Path (`VITE_STAFF_PATH`) + `aal2` Gate**
    - Moved all staff administration under configurable `STAFF_BASE_PATH` (default `/hpc-staff`), returning the standard `NotFoundPage` to anonymous and non-staff users, plus mandatory 30-minute inactivity auto-logout (`StaffIdleWatcher`) and optional TOTP MFA enforcement (`require_staff_mfa` gating `aal2` in both UI guards and RLS `is_admin`/`is_manager_or_admin`).

16. **Explicit App-Level Hydration for Secondary Directory Joins**
    - Rather than relying on PostgREST embedded joins without foreign-key hint overhead in client types, directory, committee, and businesses pages batch-fetch related `persons`, `firms`, `groups`, and `person_contacts` via `.in(...)` queries over the current cursor page (`20` rows), preserving strict RLS filtering on `person_contacts.hide_phone`.
