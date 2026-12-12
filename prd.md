HUBLI PATIDAR CONNECT - PRD v3 (FINAL, WITH BRANDING)

1. OVERVIEW
Community platform for the Hubli Patidar samaj: members, family
trees, events, wadi booking calendar, businesses, complaints,
notices. Public website (SEO) + private member app.
Platforms: Web (Vercel) + Android APK (Capacitor)
Languages: English (en), Gujarati (gu), Hindi (hi)
Users: about 1000 verified members
Constraints: 100% free tier. No paid services. No SMS OTP.
Quality bar: premium, attractive, smooth, fully working, few
bugs, automated tests on everything important.
Look and motion: same premium feel as Nammooru Bus, using the
Hubli Patidar Connect brand in section 7.

2. TECH STACK
- React 18 + Vite + TypeScript (strict)
- Tailwind CSS + Radix UI primitives, Framer Motion
- react-router (route split: public vs /app vs /admin)
- TanStack Query (+ persist, user-scoped), react-hook-form + zod
- react-i18next (en, gu, hi)
- Fonts: Poppins + Noto Sans Gujarati + Noto Sans Devanagari
- Supabase: Postgres, Auth, Storage, Edge Functions, pg_cron,
  pg_trgm. Region: Mumbai (ap-south-1).
- Capacitor Android: app, push-notifications, splash-screen,
  status-bar, haptics, share, browser, network, camera,
  barcode scanner, filesystem
- Firebase Cloud Messaging (free) for push
- Prerendering for SEO: vite-react-ssg (fallback: Playwright
  based prerender script)
- Tests: Vitest, React Testing Library, Playwright, Supabase
  local stack in CI, Lighthouse CI
- Hosting: Vercel (web), GitHub (code, CI, APK releases)
- Free-tier limits to respect (verify current numbers in the
  Supabase dashboard): DB about 500 MB, storage about 1 GB,
  egress about 5 GB per month, project pauses after 7 days of
  inactivity.

3. ROLES
- user: verified member
- manager: events, notices, wadi calendar, groups/posts,
  complaint replies, board approvals, content pages. Promoted via
  time-limited single-use invite codes (staff_invites, 48 h,
  format HPC-M-XXXX-XXXX) redeemed by an approved user, or via
  admin_set_role. Managers cannot generate codes or change roles.
- admin: everything + verification, roles, staff invites, imports,
  backups, audit log, password resets. Admin role is granted ONLY
  by an existing admin (admin_set_role) or direct SQL for the
  first admin — never via any invite code.
- family head: NOT a role. Flag is_family_head on profiles.
- Permissions are enforced ONLY by Supabase RLS and SECURITY
  DEFINER functions. Frontend hiding and the hidden staff path are
  UX/obscurity only.
- Staff session safety: idle auto sign-out after 30 minutes
  (configurable in app_settings) and optional TOTP MFA (aal2
  required on staff routes and staff RPCs when require_staff_mfa
  is enabled).

4. AUTH AND VERIFICATION
- Login with email OR mobile number + password.
- Mobile login without SMS: map the number to an internal email
  (91XXXXXXXXXX@phone.hpc.local). If Supabase rejects the
  domain, use a reserved-safe domain such as
  @phone.hubli-connect.example.com. Real phone lives in
  person_contacts. Email confirmation is OFF.
- Every new account is status = pending. Pending users see only
  a "Waiting for verification" screen (RLS blocks all other
  reads).
- Statuses: pending, approved, rejected, suspended.
- New family signup: creates a pending family with a generated
  code (HPC-xxxx). Admin approval makes the user family head.
- Join signup: user enters a family code, status pending,
  family head (own family only) or admin approves. Code lookup
  never reveals whether a code exists (generic response, rate
  limited).
- Approval only via RPC approve_member(profile_id): family head
  may only approve pending users of their own family. Admin may
  approve anyone.
- Unclaimed records (bulk import): signup with a matching phone
  attaches to the existing person record after approval.
- Password reset: admin sets a temporary password through an
  Edge Function (verifies caller is approved admin before using
  the service role). User must change it at next login.
- Session: logout clears all caches, tokens, and history.
- Manager invite codes: admins generate single-use 48-hour codes
  (stored hashed in staff_invites); approved users redeem via
  rate-limited RPC redeem_staff_code (5 attempts/hour, generic
  error, failed attempts audited).
- Staff MFA: optional TOTP enrollment via Supabase Auth MFA for
  managers and admins, enforced via aal2 when require_staff_mfa
  is true.

5. FEATURES

CORE
F1 Members directory
 - 4 fixed groups: Moti Samaj, Mahila Mandal, Yuvak Mandal,
   Yuvti Mandal. One person belongs to exactly one group; admin
   or manager can change it.
 - Office bearers per group (President, Vice President,
   Secretary, etc.): editable posts, assign person, order, term.
 - Sub-groups inside a group with name, members, and roles.
 - Search + filters (group, sub-group, blood group, area).
 - Phone visible to all verified members unless hide_phone is
   on. Managers and admins always see it.
F2 Family tree
 - Persons are tree nodes (kids and elders may have no
   account). Relations: father, mother, spouse.
 - Interactive zoom/pan/tap tree (relatives-tree or d3 based;
   benchmark with 300 nodes).
 - Family head and admin edit own family. Members request edits
   through the head.
 - Any verified user can view any family's tree: public fields
   only (name, relation, photo, firm name). Private details only
   for own family, manager, admin.
F3 Events: Upcoming and Past tabs. Title and description in
   en/gu/hi, date/time, venue, cover image, gallery photos.
   Managers create and edit. is_public flag controls whether an
   event appears on the public website.
F4 Wadi booking calendar: month view with free / booked /
   unavailable per date. Banner "To book contact Manager: name
   phone" with call and WhatsApp buttons. Managers mark dates
   booked/unavailable with a reason. No online booking.
F5 Complaints / feedback / suggestions: type, subject, message,
   anonymous toggle (hidden from managers, visible to admin),
   status open / in_review / resolved, manager reply, "My
   submissions" list.
F6 Businesses: members add firms (name, type, address, phone,
   logo). Firm name shows on member card and tree node. Tab with
   search + type filter + call/WhatsApp. Firm phone is visible to
   all verified members.

COMMUNITY EXTRAS
F7 Push notifications (FCM): new event, notice, approval result,
   complaint reply.
F8 Notice board: pin, expiry, per-language text.
F9 Blood donor directory (blood group, donor flag, area).
F10 Committee page (reads from office bearers).
F11 Birthdays and anniversaries (from person_private; shows
   name only).
F12 Offline cache (events, members public, wadi calendar,
   emergency contacts). User-scoped and wiped on logout.
F13 Member ID card with QR: QR holds a short-lived signed token
   only (5 min, auto refresh). Managers/admins scan in-app;
   RPC verify_member_token returns name, group, photo, status.
F14 WhatsApp share for events, notices, wadi status (no personal
   data in messages).
F15 Add to calendar via .ics (events, wadi dates, 1-day alarm).
F16 Event reminders: pg_cron every 15 min sends FCM 1 day and
   2 hours before; event_reminders prevents duplicates; per-user
   toggle.
F17 Emergency contacts page: helpline, hospitals, ambulance,
   police, office bearers, blood donors. Cached offline.
F18 Lost and found / help board: types lost, found, help; manager
   approval; auto-expire after 14 days; max 3 active posts per
   user; mark resolved.
F19 Welcome tour: 4-5 animated slides on first approved login
   (lotus-open animation), skip and replay.
F20 Global search: RPC search_all(q) over members (public
   fields), firms, events, notices, quick links. pg_trgm +
   full text. Works in en/gu/hi. Names stored in English and
   local script so either finds the person.
F21 Gallery by year: past event photos grouped by year, swipe
   lightbox, pinch zoom, download/share.
F22 Notice read count: notice_reads; managers see totals and
   percent; admin sees names.
F23 Festival banner: text en/gu/hi, optional image, start/end,
   dismissible per day, manager managed.
F24 Quick links page (manager editable, opens system browser).
F25 Wadi rules and rates page: editable content per language
   (sanitized markdown), linked from calendar, also public.
F26 Font size setting: Small / Default / Large / Extra large
   (rem based). Verify no layout break in all 3 languages.
F27 PWA install prompt (web only, never inside Capacitor).
F28 Haptics (toggle in settings) and pull to refresh / swipe
   gestures (ignore swipes starting within 20 px of screen
   edge, respect reduced motion).

ADMIN TOOLS
F29 Admin dashboard: pending approvals, counts per group, open
   complaints, upcoming events, wadi month, storage usage with
   warning at 70 percent.
F30 Bulk import (admin): Excel/CSV template, upload, preview
   with errors and duplicate warnings, dry run, confirm, error
   report. Max 2000 rows. Creates unclaimed person records.
F31 Duplicate detection: normalized phone exact + name
   similarity (pg_trgm). Warns, never auto-blocks. Admin merge
   RPC. Phone unique across accounts.
F32 Directory export (admin/manager): PDF booklet or Excel with
   filters. Hidden phones excluded unless admin ticks override.
   PDF embeds Poppins, Noto Sans Gujarati and Devanagari fonts.
F33 Backup export (admin): ZIP of CSV/JSON via Edge Function,
   excluding auth secrets. Weekly GitHub Action database dump as
   private artifact. docs/RESTORE.md.
F34 Admin activity log: audit_log written by SECURITY DEFINER
   triggers; append-only; /admin/activity with filters. Private
   field values are never logged (field names only).
F35 Forced app update: app_settings min_version, latest_version,
   apk_url, message. Below min = blocking screen. Fail open if
   offline.

NATIVE BEHAVIOR (must match Nammooru Bus)
N1 Android back button: close overlay (sheet/modal/lightbox)
   first, else router back, else on Home double-press to exit,
   non-Home root tab goes to Home. Login/signup/pending: back
   exits app. After logout history is cleared. Unsaved forms
   confirm before leaving.
N2 Camera cutout and safe areas: viewport-fit=cover, env()
   insets on header, tab bar, sheets, floating buttons;
   edge-to-edge with transparent status bar; displayCutoutMode
   shortEdges; bottom tab bar clears the gesture bar; landscape
   safe.
N3 Dark / Light / System theme: CSS variables, applied before
   React mounts (no flash), status bar and navigation bar and
   splash sync, WCAG AA contrast in both themes, every screen
   (tree, calendar, QR card) checked in both.

PUBLIC WEBSITE (SEO)
P1 Pages: Home, About the Samaj, Events (public only), Event
   detail, Gallery (public events), Wadi info and rules,
   Committee (names and posts only, no phones unless the
   manager marks them public), Contact, Download app, Privacy,
   Terms.
P2 No member, family, or firm personal data on public pages.
P3 Manager marks which events/photos/committee entries are
   public (is_public).

6. ROUTES
PUBLIC (indexable, prerendered, per language)
 / (en)  /gu/  /hi/  then: about, events, events/:slug,
 gallery, wadi, committee, contact, download, privacy, terms
 Example: /gu/events/navratri-2026
PRIVATE (noindex)
 /login /signup /pending
 /app (home) /app/members /app/members/:id /app/groups/:id
 /app/family /app/family/:id /app/events /app/events/:id
 /app/wadi /app/wadi/rules /app/businesses /app/gallery
 /app/links /app/search /app/emergency /app/board
 /app/board/new /app/complaints /app/complaints/new
 /app/id-card /app/scan /app/profile /app/settings
STAFF PANEL (noindex, hidden base path STAFF_BASE_PATH from
VITE_STAFF_PATH, default /hpc-staff, role guarded + RLS; returns
standard 404 to unauthorized users; excluded from sitemap and
robots.txt)
 <STAFF_BASE_PATH> and subroutes: users, groups, events, notices,
 wadi, complaints, banners, links, pages, import, export, backup,
 activity, app-version, public-content, invites, settings
Capacitor app opens at /app (skip the public site).

7. BRAND AND DESIGN SYSTEM

7.1 BRAND ASSETS (source files in /brand)
- brand/app-icon-1024.png: square app icon (burgundy rounded
  square, white temple arch, red-orange lotus, magenta circle
  with white Om, gold open hands).
- brand/logo-horizontal.png: icon + wordmark "Hubli Patidar"
  (dark burgundy) over "Connect" (magenta) with gold underline.
- brand/brand-board.png: reference for palette and icons.
- Wordmark is always two lines: "Hubli Patidar" in #3B0B22 and
  "Connect" in #C81E6B, Poppins Bold/SemiBold. Gold underline or
  dashes may be used as a divider.
- Create clean SVG versions of the icon mark and wordmark in
  src/assets/brand (trace or rebuild; keep the PNGs as source of
  truth). Provide: mark-only, horizontal logo, stacked logo,
  monochrome white (for dark surfaces).
- Logo clear space = height of the Om circle. Never recolor,
  stretch, or place on busy photos without a burgundy scrim.

7.2 COLOR TOKENS (light theme)
- --color-ink:        #3B0B22  primary text, headers
- --color-brand:      #5C1031  brand burgundy: icon, app bar,
                               surfaces, selected states
- --color-magenta:    #C81E6B  buttons, links, active accents
- --color-gold:       #F5A623  icons, highlights, dividers
- --color-bg:         #FFF8FB  page background, cards
- Derived (generate with tints/shades, check contrast):
  --color-surface #FFFFFF, --color-surface-alt #F8E9F0 (soft pink
  tint for tiles), --color-border #EBD3DE, --color-muted #7A5568
  (secondary text), magenta-hover #A8175A, brand-hover #7A1740.
- Lotus accent gradient (illustrations, hero, empty states only):
  red #D91F3A to orange #F26B2A.
- Semantic: success #1F8A4C, warning #F5A623 (icon only), error
  #D32F2F, info #5C1031.
- Wadi calendar states: free = success green, booked = magenta,
  unavailable = muted burgundy-grey (#9C7A8B) with a hatch pattern
  (color alone is never the only signal).
- Contrast rules (WCAG AA): body text uses ink on bg. White text on
  magenta and on brand burgundy is allowed. GOLD IS NEVER USED AS
  TEXT ON LIGHT BACKGROUNDS (about 2:1); gold text is allowed only
  on brand burgundy/dark surfaces.

7.3 DARK THEME TOKENS
- --color-bg #1A0610, surface #2A0B1B, surface-alt #3B0B22,
  border #4D1B33, ink #FFF8FB, muted #D9B8C8.
- magenta lifts to #E0408A on dark for contrast; gold stays
  #F5A623; brand burgundy #5C1031 is used for hero bars, cards
  with emphasis, and the app icon background.
- Shadows become subtle glows. Logo on dark uses the icon as-is
  (its burgundy square already works) or the monochrome white
  wordmark.
- Verify AA on every screen in both themes.

7.4 TYPOGRAPHY
- Poppins (Regular 400, Medium 500, SemiBold 600, Bold 700) for
  Latin and Devanagari (Hindi). Gujarati falls back to Noto Sans
  Gujarati, matched weights. Font stack:
  Poppins, "Noto Sans Gujarati", "Noto Sans Devanagari",
  system-ui, sans-serif.
- Self-host and subset (latin, devanagari, gujarati) with
  unicode-range, font-display swap, preload only the latin 400
  and 600 files.
- Scale (rem): 0.75, 0.875, 1, 1.125, 1.25, 1.5, 1.875, 2.25.
  Headings Poppins SemiBold/Bold in ink; Gujarati line-height at
  least 1.6 so matras are not clipped.

7.5 ICONOGRAPHY
- Module icons follow the brand board style: duotone line icons
  with magenta + gold on a soft pink rounded tile (#F8E9F0),
  2px rounded strokes, burgundy outlines:
  Members, Family Tree, Events, Wadi Calendar, Businesses,
  Notices (also: Complaints, Gallery, Search, Emergency, Board,
  Links, ID Card in the same style).
- Build a single Icon component. Use lucide only for generic UI
  (chevrons, close, menu). Provide the 6 module icons as custom
  SVGs in src/assets/icons, themeable via CSS variables so they
  adapt to dark mode.

7.6 SHAPE, MOTION, LAYOUT
- Radius: tiles and cards 20px, buttons 14px, chips full, app
  icon style 28 percent corner. Soft elevation with burgundy-tinted
  shadow (rgba(92,16,49,0.12)).
- Decorative background: brand "wave" shapes from the brand board
  (burgundy, magenta, gold sweeping curves) in the top-left and
  bottom-right corners of auth screens, splash, onboarding tour,
  empty states, and public hero sections. SVG, lightweight, not on
  data-heavy screens.
- Home screen: grid of 6 module tiles (the icons above) plus
  banner, next event, wadi status, pinned notice.
- Bottom tab bar: Home, Members, Family, Events, More. Active tab
  uses magenta icon + label with a gold dot indicator; bar is
  surface color with top border.
- Primary button: magenta, white text, 14px radius, pressed state
  scales 0.98. Secondary: burgundy outline. Destructive: error.
- Motion: Framer Motion page transitions, staggered tiles,
  bottom sheets, skeleton loaders (pink-tinted shimmer), animated
  calendar cells, tree node expand, lotus-open animation on the
  splash and welcome tour (Om mark scales in, petals fade in).
  Respect reduced motion.
- Every list: skeleton, empty (with lotus/hands illustration),
  and error state.

7.7 PLATFORM BRANDING
- Android launcher icon: adaptive icon. Background #5C1031 solid,
  foreground = arch + lotus + Om + hands kept inside the central
  66 percent safe zone. Also monochrome (themed) icon layer using
  the Om-lotus silhouette. Export all mipmap densities and the
  512x512 listing icon. Generate with @capacitor/assets.
- Splash screen: #5C1031 background, centered mark, small
  "Hubli Patidar Connect" wordmark in white/gold below; dark and
  light versions identical. Matches status bar.
- Status bar and navigation bar: burgundy #5C1031 with light
  icons in light theme header; follows theme in dark.
- Web: favicon set (SVG + 32, 180 apple-touch, 192, 512 PNG),
  manifest theme_color #5C1031, background_color #FFF8FB.
- Notification icon: white Om-lotus silhouette (Android
  requirement: monochrome), accent color #C81E6B.
- Share/OG images 1200x630: brand wave background, logo, page
  title; per-language variants generated at build.
- PDF exports and ID card: burgundy header with logo, gold rule,
  Poppins + Noto fonts embedded.
- Member ID card: burgundy card with gold accent, lotus watermark
  at 8 percent opacity, QR on white tile.

8. DATABASE (coder writes migrations; describe only)
families: id, code (unique), name, head_profile_id, status
persons: id, family_id, full_name, full_name_local, gender,
  father_id, mother_id, spouse_id, group_id, photo_url,
  is_alive, area, blood_group, is_blood_donor, occupation,
  claimed_profile_id (nullable)
person_contacts: person_id, phone (normalized), hide_phone, email
person_private: person_id, dob, anniversary, address, notes
profiles: id (auth uid), person_id, family_id, role, status,
  is_family_head, language, theme, font_scale, tour_seen,
  must_change_password, haptics_on, reminders_on
device_tokens: profile_id, token, platform, updated_at
groups: id, name_en, name_gu, name_hi, is_fixed (4 seeded rows)
subgroups: id, group_id, name_en, name_gu, name_hi
subgroup_members: subgroup_id, person_id, role_title
group_posts: id, group_id, subgroup_id, post_title, person_id,
  sort_order, term_start, term_end
firms: id, person_id, firm_name, firm_type, address, phone,
  logo_url
events: id, slug, title_en/gu/hi, desc_en/gu/hi, starts_at,
  ends_at, venue, cover_url, is_public, created_by
event_photos: id, event_id, url, thumb_url, sort_order, is_public
event_reminders: event_id, type, sent_at
wadi_dates: id, date (unique), status, reason, created_by
complaints: id, profile_id, type, subject, message, anonymous,
  status, reply, replied_by, created_at
notices: id, title/body per language, pinned, expires_at
notice_reads: notice_id, profile_id, read_at
banners, quick_links, pages (rules, about, privacy, terms) with
  per-language content
emergency_contacts: id, category, name, phone, note, sort_order
board_posts: id, profile_id, type, title, description,
  photo_url, status, expires_at, resolved
import_jobs: id, admin_id, status, summary, errors
audit_log: id, actor_id, action, entity, entity_id, before,
  after, created_at (append-only)
app_settings: key, value (manager contact, min_version,
  latest_version, apk_url, site texts, deploy hook state)
Storage buckets: avatars, event-photos, firm-logos, board
Indexes: all foreign keys, pg_trgm GIN on names and firm names,
  group_id, family_id, starts_at, wadi date.

9. SECURITY
- RLS enabled on every table. Helper functions (SECURITY
  DEFINER, fixed search_path): is_admin, is_manager_or_admin,
  is_approved, my_family_id, is_my_family_head. Roles are read
  from profiles, never from user-editable JWT metadata.
- Users can never change their own role, status, family_id,
  is_family_head. Changes only through RPCs that check caller.
- persons / person_contacts / person_private separation:
  private table has no policy for other families. hide_phone
  enforced in the database.
- Service-role key exists only in Edge Function secrets. Never
  in React, VITE_ vars, Capacitor, APK, or git. Only anon key in
  client.
- Fixed groups cannot be inserted/deleted by API roles.
  Managers manage subgroups, members, posts only.
- Offline cache and tokens wiped on logout, account switch,
  suspension, 401. Persisted cache keyed by user id. Private
  data and complaints never cached.
- Storage policies: own folder uploads; event-photos manager
  only. Upload limits enforced client and server.
- Rate limits on signup, family code lookup, staff invite code
  redemption (5/hour), password reset, board posts.
- staff_invites: hashes stored only (never plaintext); zero access
  for anon or normal users; admins only; failed redemptions
  audited.
- Staff session safety: 30-min idle auto sign-out; optional aal2
  MFA check inside is_admin / is_manager_or_admin when
  require_staff_mfa is enabled.
- Audit log is append-only; no update/delete policy.
- Sanitize all rich text. No raw HTML.
- Security headers on Vercel (CSP, X-Content-Type-Options,
  Referrer-Policy, frame-ancestors none).

10. SEO (public website)
Goal: rank for Hubli Patidar Samaj, Hubballi Patidar Samaj,
Patidar samaj Hubli wadi, Hubli Patidar Connect, plus Gujarati
and Hindi equivalents.
- Prerender all public routes at build time (HTML contains
  real content, not an empty div). Dynamic public data (events,
  gallery) is baked in at build; a Vercel deploy hook is
  triggered by an Edge Function when a manager publishes or
  edits public content, plus a nightly GitHub Action rebuild.
- Separate URL per language: / , /gu/ , /hi/ with hreflang
  tags (en, gu, hi, x-default) and self-referencing canonical.
- Unique title (under 60 chars) and meta description (under
  160) per page and language, from a central seo config.
- Open Graph and Twitter tags with the branded 1200x630 share
  image per page. Favicon set and theme-color #5C1031 per 7.7.
  Header logo has descriptive alt text "Hubli Patidar Connect
  logo".
- JSON-LD: Organization (name, logo = absolute URL of the 512x512
  app icon PNG, address Hubballi Karnataka India, sameAs),
  WebSite, BreadcrumbList, Event for public events, Place for the
  samaj wadi (if address public). Validate with the Rich Results
  test.
- sitemap.xml (all languages, lastmod from data), robots.txt
  (allow public, Disallow /app /admin /login /signup), noindex
  meta on private routes. Sitemap generated at build.
- One h1 per page, semantic HTML, descriptive alt text, clean
  slugs, internal links between pages, 404 page that returns a
  real 404 status.
- Performance targets on public pages (Lighthouse mobile):
  SEO 100, Accessibility at least 95, Best Practices at least
  95, Performance at least 90; LCP under 2.5 s, CLS under 0.1,
  INP under 200 ms. Self-hosted subset fonts, preload LCP image,
  responsive WebP/AVIF, no render-blocking scripts, code split
  the private app so public pages stay light.
- Lighthouse CI runs in GitHub Actions and fails the build if
  budgets are missed. Link checker in CI.
- Manual steps the owner does (documented in docs/SEO.md):
  verify the site in Google Search Console and Bing Webmaster,
  submit sitemap, create a Google Business Profile for the
  samaj wadi/office, add the site link to the samaj WhatsApp
  groups and social pages, ask related local sites to link.
- Custom domain recommended (a .in or .com domain is the only
  paid item; the free vercel.app domain works but ranks worse
  for brand trust). The project works without it.

11. SCALE AND PERFORMANCE (about 1000 users)
- Cursor pagination (infinite scroll) on every list. Never
  select * on large tables. Select only needed columns.
- TanStack Query caching with sensible stale times. No realtime
  subscriptions except where essential.
- Client-side image compression before upload: avatars 512 px
  WebP under 80 KB; event photos 1600 px WebP under 300 KB plus
  a 400 px thumbnail; max 40 photos per event. Use thumbnails in
  lists to protect egress.
- Lazy load routes, the family tree library, PDF and Excel
  libraries, and the QR scanner.
- Keep-alive GitHub Action pings Supabase every 3 days.
- Load test script (k6 or autocannon) simulating 200 concurrent
  users on directory, search, events; results saved in
  docs/LOADTEST.md.
- Admin dashboard shows DB size and storage usage.

12. TESTING AND CI
- Vitest + RTL: components, hooks, i18n key parity across en,
  gu, hi, overlay stack logic, .ics output, safe-area tokens,
  color-token contrast (every text/background pair AA in both
  themes; fail if gold is used as text on light).
- Playwright E2E: signup + pending, admin approval, family code
  join + head approval (and denial for other families), claim
  of imported record, wadi calendar, complaints, board, search
  in 3 languages, back button order, theme switch with no flash,
  font size extremes, logout wipes cache, public pages contain
  expected title/description/canonical/hreflang/JSON-LD.
- Playwright screenshot tests: Home, Login, Wadi calendar, a list
  screen in light and dark, en/gu/hi.
- RLS test suite: every table, for each of: anon, pending,
  approved user, other-family user, family head, manager, admin.
  CI fails if any denied case succeeds. Include persons_private
  isolation, family head scope, fixed groups, audit_log
  immutability, edge function admin checks.
- GitHub Actions: lint, typecheck, unit, supabase local stack,
  RLS tests, E2E, Lighthouse CI, link check, build APK debug.
- Seed data script for dev and CI only (never production).

13. CAPACITOR / ANDROID
- appId com.hubli.patidarconnect, appName Hubli Patidar Connect.
- App icon, adaptive icon, splash, status bar and notification
  icon follow section 7.7.
- Handle back button, safe areas, splash, status bar, network
  banner, deep links, FCM channel.
- Release: signed APK published on GitHub Releases, linked from
  /download and app_settings.apk_url. Keystore stored outside
  the repo; instructions in docs/ANDROID_RELEASE.md. (Play Store
  is optional and not free.)

14. PHASES
Phase 0 Environment, repo, backend connection, CI skeleton,
  brand assets and fonts in place
Phase 1 Foundation: brand design system, i18n, theme, safe
  areas, back button, auth, verification, RLS core, audit log
  base, public site skeleton with prerender + SEO plumbing
Phase 2 Members, groups, posts, firms, search, duplicates
Phase 3 Family tree
Phase 4 Events, gallery, wadi, notices, banner, links, pages,
  public website content
Phase 5 Complaints, board, emergency, push, reminders, admin
  tools (dashboard, import, export, backup, activity, app
  version)
Phase 6 ID card, PWA, haptics, gestures, tour, performance and
  load test, Lighthouse, accessibility pass, APK release, SEO
  launch checklist

15. AI CONTEXT (standing rules for every phase)
- Read PRD.md fully before each phase. Do not add features
  outside it. Ask nothing; choose the safest default and note it
  in docs/DECISIONS.md.
- Follow section 7 for every visual decision. Never reintroduce
  other colors or fonts.
- TypeScript strict, no any. Every user-facing string through
  i18next with en, gu, hi.
- Every list has skeleton, empty, error states.
- No secrets in git. .env.example only.
- Write tests for everything built. Run lint, typecheck, unit,
  RLS, E2E before finishing and fix failures.
- Keep docs/STATUS.md updated: done, pending, manual steps.
- Every new table, view, sequence, and function exposed through
  the API must have explicit GRANTs in its own migration. Grant
  only what each role needs (e.g. SELECT/INSERT/UPDATE/DELETE per
  table) and rely on RLS for row access. Never grant anything to
  anon unless a public page needs it. Private tables get no anon
  grants. Revoke EXECUTE from public on SECURITY DEFINER
  functions and grant it only to the roles that need it.