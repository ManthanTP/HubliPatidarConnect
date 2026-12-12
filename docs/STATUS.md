# Project Status

Last updated: Phase 0 complete.

## Completed (Phase 0)

- [x] Vite + React 18 + TypeScript (strict) scaffolded in repo root with feature-based `src/` layout
- [x] Tooling configured: ESLint (flat config), Prettier, Vitest + React Testing Library, Playwright, `@` path alias
- [x] Self-hosted subset fonts configured (`Poppins` 400/500/600/700, `Noto Sans Gujarati`, `Noto Sans Devanagari`) with `unicode-range` and `font-display: swap`
- [x] Tailwind CSS theme configured exclusively with PRD 7.2 (light) & 7.3 (dark) CSS variables
- [x] Clean brand SVGs (`src/assets/brand/`) and 6 themeable module icons (`src/assets/icons/`) created from `brand/` PNGs
- [x] Supabase CLI initialized (`supabase/`), client wired (`src/lib/supabase.ts`), `.env.example` & `.env.local` created, types script added
- [x] First migration written (`extensions`, helper enums, `health_check` table + read policy) plus explicit API role `GRANT` migration and grants/RLS allowlist tests
- [x] Dev-only `noindex` `/health` route verifying Supabase connection
- [x] Capacitor initialized (`com.hubli.patidarconnect`, `Hubli Patidar Connect`), Android platform added, PRD plugins installed, `@capacitor/assets` configured
- [x] GitHub Actions CI (`lint`, `typecheck`, `test`, `build` + stubs for `e2e`, `rls`, `lighthouse`) and 3-day `keep-alive.yml` added
- [x] `vercel.json` configured with targeted SPA fallbacks (`/app`, `/admin`, `/login`, `/signup`) and PRD 9 security headers
- [x] Docs initialized (`SETUP.md`, `STATUS.md`, `DECISIONS.md`, `FIRST_ADMIN.md`)

## Pending (Next Phases)

- [ ] **Phase 1**: Full design system primitives, i18n (`en`, `gu`, `hi`), theme switcher + pre-mount script, safe areas, Android back button, auth + pending verification, core RLS schema, audit log, public website skeleton + SEO prerender
- [ ] **Phase 2**: Members directory, 4 fixed groups, subgroups, office bearers, firms, global search, duplicate detection
- [ ] **Phase 3**: Interactive family tree + edit requests
- [ ] **Phase 4**: Events, gallery, wadi calendar, notices, banners, quick links, editable pages, public content sync
- [ ] **Phase 5**: Complaints, lost & found / help board, emergency contacts, FCM push notifications, event reminders, admin tools (dashboard, import, export, backup, activity, app version)
- [ ] **Phase 6**: Member ID card with QR, PWA enablement, haptics & gestures, welcome tour, load tests, Lighthouse CI, accessibility audit, signed APK release, SEO launch checklist

## Manual Steps Required Now

See [docs/SETUP.md](./SETUP.md) for the exact step-by-step commands (`supabase login`, `supabase link`, `supabase db push`, GitHub secrets, Vercel env vars).
