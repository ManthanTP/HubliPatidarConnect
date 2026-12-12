# Manual End-to-End Test Plan (`Hubli Patidar Connect`)

Execute this verification checklist across devices, roles, themes, and languages before launch.

## A. Roles & Access Matrix

1. **Anonymous Visitor (`anon`)**:
   - Can visit public pages (`/`, `/about`, `/events`, `/gallery`, `/wadi`, `/committee`, `/contact`, `/download`, `/privacy`, `/terms`) and `/gu/...`, `/hi/...`.
   - Zero member personal data, phone numbers, family trees, or private firms visible on public pages.
   - Navigating to `/app`, `/app/members`, or `VITE_STAFF_PATH` (`/hpc-staff`) never exposes private screens (`STAFF_BASE_PATH` returns standard 404).
2. **Pending User (`status = 'pending'`)**:
   - After new-family or join-code or claim-by-phone signup, redirects strictly to `/pending` (displays family code).
   - Cannot access `/app/**` or execute member RPCs.
3. **Regular Approved Member (`role = 'user'`)**:
   - Sees Welcome Tour (`F19`) on first login; skip/finish persists across reloads; can replay in Settings.
   - Can access `/app/**`, search in `en`/`gu`/`hi`, browse directory/firms/donors/events/gallery/wadi/notices/board/emergency/id-card.
   - Sees NO "Staff panel" link anywhere in desktop sidebar or mobile More drawer; visiting `/hpc-staff` returns 404.
   - Cannot access `staff_invites`, cannot add/edit family tree directly (submits Edit Request to head instead).
4. **Family Head (`is_family_head = true`)**:
   - Can approve/reject pending members who joined with their family code (`/app/family-approvals`).
   - Can add/edit/link nodes (`father`, `mother`, `spouse`, private dates/address/notes) inside own family tree (`/app/family`).
   - Viewing ANOTHER family's tree (`/app/family/:otherId`) displays `publicViewNotice` and ZERO rows/fields from `person_private` or hidden contacts.
5. **Manager (`role = 'manager'`)**:
   - Redeems single-use `HPC-M-XXXX-XXXX` invite code in Settings; gains "Staff panel" entry.
   - Anonymous complaints show `"Anonymous"` instead of complainant name (`Complaints & Board` tab).
   - Can assign member fixed groups, manage subgroups/office bearers, create/edit events + upload photos (max 40), update wadi dates, post notices/banners/quick links, verify member QR ID tokens (`/app/scan`).
   - CANNOT view `staff_invites`, promote users, demote admins, or run admin-only bulk import / ZIP backup.
   - Inactive for 30 minutes -> auto signed out (`StaffIdleWatcher`).
6. **Admin (`role = 'admin'`)**:
   - Approves pending new-family signups, changes roles/statuses, resets temporary passwords (forces `/change-password` on next login), generates/revokes manager invite codes, toggles `require_staff_mfa` (`aal2`), runs bulk import dry-run/confirm, exports Directory PDF (including optional hidden phone override) & Excel & ZIP Backup, merges duplicate persons, views Audit Log, edits Forced App Version.

## B. Feature, Theme, Language & Native Checks

- **Themes (`N3`)**: Switch Light -> Dark -> System on every page (especially Family Tree, Wadi Calendar, Member ID QR Card, Login, Health). Reload page and verify zero white/dark flash.
- **Languages & Font Scales (`F26`)**: Test `English`, `ગુજરાતી`, and `हिन्दी` at `Small`, `Default`, `Large`, and `Extra Large` font sizes; confirm zero button/card clipping or broken Gujarati/Devanagari glyph rendering (including exported Directory PDF).
- **Hide Phone Privacy (`F1`)**: Toggle `hide_phone` ON in Profile/Settings -> confirm phone shows `"Phone hidden"` to other families, while remaining visible to own family, managers, and admins.
- **Android Native (`N1`, `N2`)**:
  - Camera cutout / notch (`shortEdges` + `env(safe-area-inset-*)`) clears status bar & bottom gesture bar cleanly in portrait and landscape.
  - Back button closes modals/sheets/lightbox first -> router back -> returns non-Home root tabs to `/app` -> double-press exits from `/app` -> clears history on logout.
- **Offline & Logout Cache Wipe (`F12`, `F17`)**:
  - Visit Emergency Contacts / Events -> go offline -> confirm cached items display along with offline banner -> Log out -> confirm `localStorage`/`sessionStorage` user caches are cleared (`hpc-theme`, `hpc-lang`, `hpc-font-scale` preserved).
- **Forced App Update (`F35`)**:
  - Set `min_version` above current app version in Staff panel -> confirm blocking update modal appears; go offline -> confirm fail-open behavior does not lock out users without internet.
