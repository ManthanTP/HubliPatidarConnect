# Project Status

Last updated: Phase 1 complete.

## Completed

### Phase 0

- [x] Vite 6 + React 18 + TypeScript strict scaffold, ESLint, Prettier, Vitest + RTL, Playwright, `@/` alias
- [x] Self-hosted subset fonts (`Poppins`, `Noto Sans Gujarati`, `Noto Sans Devanagari`), Tailwind CSS tokens (light + dark)
- [x] Initial Supabase CLI setup, `health_check` migration, explicit `GRANT` migration, `/health` dev route

### Phase 1

- [x] Pre-launch `noindex` gate (`VITE_ALLOW_INDEXING=false`, `robots.txt` disallow-all, `vercel.json` `X-Robots-Tag: noindex, nofollow`), home page placeholder removed
- [x] Brand & Design System: light + dark SVG logos (`BrandLogo`/`Logo`), 13 themeable duotone SVG icons (`Icon`/`ModuleIcon`), base UI components (`Button`, `Input`, `Card`, `Sheet`, `Dialog`, `Tabs`, `Toast`, `Skeleton`, `EmptyState`, `ErrorState`, `Avatar`, `Badge`, `BrandWaves`, `SplashScreen`, `PageTransition`, `AppShell`)
- [x] Dark mode WCAG AA contrast fixes across logo, badges, outline buttons, and alerts
- [x] Web favicon set (`32`, `180`, `192`, `512`, `site.webmanifest`) and Android adaptive icon + monochrome layer + notification icon (`ic_stat_notification`) + `displayCutoutMode shortEdges` + status/navigation bar `#5C1031`
- [x] Full `en`, `gu`, `hi` i18n files + persisted language switcher + key parity test
- [x] Theme switcher (`light`/`dark`/`system` with pre-mount script), font scale (`sm`/`md`/`lg`/`xl`), safe-area helpers, Android back button + overlay stack, network offline banner, forced update check (`app_settings`, fail-open offline)
- [x] Phase 1 database migration (`families`, `groups` seeded with 4 fixed mandals, `persons`, `person_contacts`, `person_private`, `profiles`, `device_tokens`, `app_settings`, `audit_log`), helper `SECURITY DEFINER` functions, signup/audit triggers, column-level `profiles` protection, RLS policies, explicit `GRANT`s, and RPCs (`create_family_signup`, `join_family`, `approve_member`, `reject_member`, `admin_set_role`, `admin_set_status`, `complete_password_change`)
- [x] Edge Function `reset-user-password` (explicit `auth.getUser(token)` + admin profile verification + audit log)
- [x] Auth UI (`/login`, `/signup`, `/pending`, `/rejected`, `/suspended`, `/change-password`), logout cache/storage wipe, role-aware route guards, Admin Panel (`/admin`), Family Head Approvals (`/app/family-approvals`)
- [x] SEO plumbing: public/app/admin split, SSG prerendered public skeleton pages (`/`, `/about`, `/gu`, `/gu/about`, `/hi`, `/hi/about`, `/404`), central `seo.ts`, `SeoHead`, `hreflang`, canonical, JSON-LD `Organization` + `WebSite`, `robots.txt` + `sitemap.xml` generator (all gated by `VITE_ALLOW_INDEXING`)
- [x] Tests & CI: unit tests (contrast, i18n parity, grants/RLS allowlist, overlay/back button, phone auth/semver, SEO config, `/health`), full SQL RLS/grants suite (`supabase/tests/`), Playwright E2E + axe-core `color-contrast` + screenshot tests, CI `rls` and `e2e` jobs enabled with local Supabase stack

## Pending (Next Phases)

- [ ] **Phase 2**: Members directory, subgroups, office bearers, firms, global search, duplicate detection
- [ ] **Phase 3**: Interactive family tree + edit requests
- [ ] **Phase 4**: Events, gallery, wadi calendar, notices, banners, quick links, editable pages, public content sync, launch indexing switch (`VITE_ALLOW_INDEXING=true`)
- [ ] **Phase 5**: Complaints, lost & found / help board, emergency contacts, FCM push notifications, event reminders, admin tools (dashboard, import, export, backup, activity, app version)
- [ ] **Phase 6**: Member ID card with QR, PWA enablement, haptics & gestures, welcome tour, load tests, Lighthouse CI, accessibility audit, signed APK release, SEO launch checklist

## Manual Steps Required Now

See [docs/SETUP.md](./SETUP.md) for the exact remote commands (`supabase db push --remote`, `npm run types:supabase`, `supabase secrets set`, `supabase functions deploy reset-user-password --no-verify-jwt`, disabling email confirmation, and promoting your first admin).
