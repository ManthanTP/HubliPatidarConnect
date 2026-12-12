# Project Status

Last updated: Phase 3 complete (Family tree, edit requests, private data isolation, birthdays & anniversaries).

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
- [x] Auth UI (`/login`, `/signup`, `/pending`, `/rejected`, `/suspended`, `/change-password`), logout cache/storage wipe, role-aware route guards, Family Head Approvals (`/app/family-approvals`)
- [x] SEO plumbing: public/app/admin split, SSG prerendered public skeleton pages (`/`, `/about`, `/gu`, `/gu/about`, `/hi`, `/hi/about`, `/404`), central `seo.ts`, `SeoHead`, `hreflang`, canonical, JSON-LD `Organization` + `WebSite`, `robots.txt` + `sitemap.xml` generator (all gated by `VITE_ALLOW_INDEXING`)
- [x] Tests & CI: unit tests, full SQL RLS/grants suite (`supabase/tests/`), Playwright E2E + axe-core `color-contrast` + screenshot tests, CI `rls` and `e2e` jobs enabled with local Supabase stack

### Pre-Fixes & Staff Access + Phase 2 (`PHASE 2 DONE`)

- [x] Pre-fixes: lazy route splitting (`src/routes/lazyPages.ts`), separated `PrivateProviders`, client `manualChunks`, public JS initial bundle verified at `138.10 KB gzip` (< 150 KB budget) with `check:bundle` CI gate; non-component hooks moved out of `Toast.tsx`, `AuthContext.tsx`, and `theme.tsx`
- [x] Staff Access: configurable hidden `STAFF_BASE_PATH` (`VITE_STAFF_PATH`, default `/hpc-staff`) returning `404` to anon/regular users, excluded from sitemap/robots; `staff_invites` hashed single-use manager codes (`HPC-M-XXXX-XXXX`, 48h expiry, 5/hr rate-limited `redeem_staff_code`), `StaffIdleWatcher` (default 30m timeout), optional TOTP 2FA (`require_staff_mfa` + `aal2` enforcement), RLS + E2E tests, recovery documented in `docs/FIRST_ADMIN.md`
- [x] Phase 2 Migration (`20261212000005`): `subgroups`, `subgroup_members`, `group_posts`, `firms`, `avatars` + `firm-logos` storage buckets, `pg_trgm` indexes, RLS + `GRANT`s + column-level `UPDATE` privileges, `staff_assign_person_group`, `search_all`, `detect_duplicate_persons`, `admin_merge_persons`
- [x] Phase 2 App UI: Members Directory (`/app/members` with cursor pagination & filters), Member Detail (`/app/members/:id`), Samaj Groups & Office Bearers (`/app/groups/:id` + manager editing), Committee (`/app/committee`), Businesses CRUD & WebP logo upload (`/app/businesses`), Global `en`/`gu`/`hi` Search (`/app/search`), Blood Donors Directory (`/app/blood-donors`), Member Profile & avatar upload (`/app/profile`), Settings privacy/notification toggles (`/app/settings`), and Staff Duplicate Check tab
- [x] Verification: Prettier, ESLint (0 warnings), TypeScript strict (`tsc --noEmit`), 8 Vitest suites (22 tests), Vite SSG build, and `check:bundle` all pass

### Phase 3 (`PHASE 3 DONE`)

- [x] Migration (`20261212000006`): `family_edit_requests` (RLS + explicit `GRANT`s + audit trigger), atomic `add_family_person` RPC, `review_family_edit_request` RPC, and privacy-safe `get_upcoming_celebrations` RPC (returns name + `MM-DD` only, never birth year/address/notes)
- [x] Interactive Family Tree (`/app/family`, `/app/family/:id`): deterministic generational DAG layout (`treeLayout.ts`, tested with 300 nodes in `<50ms`), `d3` pan/zoom canvas with spouse horizontal links, collapsible subtrees, brand-styled node cards showing firm names, family head add/edit modal, regular member edit requests, and public-only view for other families
- [x] Birthdays & Anniversaries (`/app/celebrations`): upcoming 30-day Samaj celebrations displaying names and dates only
- [x] Verification: SQL RLS privacy isolation test (`05_phase3_rls.sql`), 300-node unit benchmark (`family-tree-layout.test.ts`), Playwright E2E + light/dark screenshots (`phase3-family-tree.spec.ts`), Prettier, ESLint (0 warnings), `tsc --noEmit`, 9 Vitest suites (24 tests), Vite SSG build, and `check:bundle` (`139.68 KB` gzip < `150 KB`) all pass

## Pending (Next Phases)

- [ ] **Phase 4**: Events, gallery, wadi calendar, notices, banners, quick links, editable pages, public content sync, launch indexing switch (`VITE_ALLOW_INDEXING=true`)
- [ ] **Phase 5**: Complaints, lost & found / help board, emergency contacts, FCM push notifications, event reminders, admin tools (dashboard, import, export, backup, activity, app version)
- [ ] **Phase 6**: Member ID card with QR, PWA enablement, haptics & gestures, welcome tour, load tests, Lighthouse CI, accessibility audit, signed APK release, SEO launch checklist

## Manual Steps Required At End

See [docs/SETUP.md](./SETUP.md) for the exact remote commands (`supabase db push --remote`, `npm run types:supabase`, `supabase secrets set`, Edge Function deploys, and promoting your first admin).
