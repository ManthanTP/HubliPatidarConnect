# Project Status

Last updated: Phase 6 complete (`ALL PHASES 0–6 DONE`).

## Completed

### Phase 0

- [x] Vite 6 + React 18 + TypeScript strict scaffold, ESLint, Prettier, Vitest + RTL, Playwright, `@/` alias
- [x] Self-hosted subset fonts (`Poppins`, `Noto Sans Gujarati`, `Noto Sans Devanagari`), Tailwind CSS tokens (light + dark)
- [x] Initial Supabase CLI setup, `health_check` migration, explicit `GRANT` migration, `/health` dev route

### Phase 1

- [x] Pre-launch `noindex` gate (`VITE_ALLOW_INDEXING=false`, `robots.txt` disallow-all, `vercel.json` `X-Robots-Tag: noindex, nofollow`)
- [x] Brand & Design System: light + dark SVG logos (`BrandLogo`), 13 duotone custom SVG icons, base UI components, wave background, splash screen, Android & Web manifest/icons
- [x] Full `en`, `gu`, `hi` translations, theme switcher, font scale (`sm`–`xl`), safe areas, Android back button + overlay stack, network offline banner, forced update check
- [x] Phase 1 migration (`20261212000003`), `reset-user-password` Edge Function, auth flows, RLS + E2E + axe-core CI suites

### Pre-Fixes, Staff Access & Phase 2 (`PHASE 2 DONE`)

- [x] Public JS bundle budget optimization (`< 150 KB` gzip) + `check:bundle` CI gate + React Refresh cleanup
- [x] Hidden Staff Panel (`STAFF_BASE_PATH` / `VITE_STAFF_PATH`), hashed single-use `staff_invites`, 30m idle sign-out (`StaffIdleWatcher`), optional `aal2` TOTP MFA enforcement (`20261212000004`)
- [x] Members Directory (cursor pagination & filters), Member Detail, Fixed 4 Groups + Subgroups + Office Bearers + Committee, Businesses/Firms CRUD + WebP compression, Global `en`/`gu`/`hi` Search, Blood Donors Directory, Profile & Settings toggles, Duplicate Check (`20261212000005`)

### Phase 3 (`PHASE 3 DONE`)

- [x] Migration (`20261212000006`): `family_edit_requests`, atomic `add_family_person`, `review_family_edit_request`, privacy-safe `get_upcoming_celebrations`
- [x] Interactive generational Family Tree (`/app/family`, `/app/family/:id`, 300-node layout benchmarked `<50ms`, `d3` pan/zoom, spouse links, collapse/expand, firm names, public-only view for other families) + Birthdays & Anniversaries (`/app/celebrations`)

### Phase 4 (`PHASE 4 DONE`)

- [x] Migration (`20261212000007`): `events`, `event_photos` (40-photo cap trigger), `wadi_dates`, `notices`, `notice_reads`, `banners`, `quick_links`, `pages`, `event-photos` bucket, `get_public_committee()`, `get_notice_read_stats()`, extended `search_all()`
- [x] `trigger-deploy-hook` Edge Function + `.github/workflows/nightly-rebuild.yml`
- [x] Events, Year Gallery + Lightbox, Wadi Calendar (hatch pattern + manager call/WhatsApp banner), Wadi Rules, Notices + read counts, Festival Banners, Quick Links, full 31-page SSG public site (`en`/`gu`/`hi`), branded 1200x630 OG images, JSON-LD, Lighthouse CI, `docs/SEO.md`

### Phase 5 (`PHASE 5 DONE`)

- [x] Migration (`20261212000008`): `complaints` (anonymous to managers, visible to admin), `board_posts` (14d expiry, max 3 active), `emergency_contacts`, `event_reminders`, `import_jobs`, `admin_dashboard_stats()`, `admin_bulk_import_persons()`, `claim_imported_person_by_phone()`, optional `pg_cron`
- [x] Edge Functions `send-push`, `send-event-reminders`, `export-backup` + `.github/workflows/weekly-backup.yml` + `docs/RESTORE.md`
- [x] Complaints, Board, Emergency offline cache, Admin Dashboard (70% storage alert), Bulk Import dry run, Directory PDF (Poppins + Gujarati + Devanagari TTFs) & Excel export, Merge UI, ZIP Backup, Audit Log, App Version Control

### Phase 6 (`PHASE 6 DONE`)

- [x] Migration (`20261212000009`): HMAC-signed 5-min Member QR tokens (`issue_member_qr_token`, `verify_member_token`) & `mark_tour_seen` + RLS tests (`08_phase6_rls.sql`)
- [x] Member ID Card (`/app/id-card` auto-refreshing every 4.5 min) & Staff QR Scanner (`/app/scan` via `@capacitor-mlkit/barcode-scanning` + manual fallback)
- [x] User-scoped Offline Cache (`offlineCache.ts`, wiped on logout), Welcome Tour (`WelcomeTourDialog` with lotus-open animation), Web-only `VitePWA` + `PwaInstallPrompt`, Haptics & edge-guarded swipe gestures (`haptics.ts`)
- [x] 200-concurrent-user load test (`scripts/load-test.mjs`, `docs/LOADTEST.md`), Security & RLS audit (`scripts/security-audit.mjs` in CI), Android Release workflow + guide (`docs/ANDROID_RELEASE.md`), final `docs/SETUP.md`, `docs/TEST_PLAN.md`, `docs/KNOWN_GAPS.md`

## Next Manual Actions

See [docs/SETUP.md](./SETUP.md) for the exact ordered remote Supabase, Firebase, Vercel, and GitHub Actions setup commands.
