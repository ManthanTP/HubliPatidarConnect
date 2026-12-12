# Manual Setup & Deployment Steps (`Hubli Patidar Connect`)

Follow these exact steps **in order** after pulling the repository.

## 1. Link Supabase & Push All Migrations Remotely

Docker is not required locally. Run against your remote project:

```bash
npx supabase login
npx supabase link --project-ref fhxsegockpiwoplupbry
npx supabase db push --remote
```

_(Applies migrations `20261212000001` through `20261212000009`.)_

Verify TypeScript types match your remote DB:

```bash
npm run types:supabase
```

## 2. Configure Supabase Auth Settings

In **Supabase Dashboard -> Authentication -> Providers -> Email**:

1. Disable **Confirm email** (so mobile-number-derived phone accounts sign in and claim immediately without external email verification).
2. Confirm **Site URL** matches your Vercel production domain (and add `http://localhost:5173/**` to Redirect URLs for local dev).

In **Supabase Dashboard -> Database -> Extensions**:

- Enable `pg_cron` (used for optional scheduled maintenance like the daily Lost/Found/Help board expiration job in migration `000008`).

## 3. Set Edge Function Secrets (`--remote` / Project Secrets)

Never use `SUPABASE_` prefixed custom secret names. Set only:

```bash
# Public Vercel SSG rebuild webhook (get URL from Vercel -> Settings -> Git -> Deploy Hooks)
npx supabase secrets set DEPLOY_HOOK_URL="https://api.vercel.com/v1/integrations/deploy/..."

# Firebase Cloud Messaging Service Account JSON (for Android push notifications)
npx supabase secrets set FCM_SERVICE_ACCOUNT='{"type":"service_account",...}'

# Shared secret for scheduled reminder cron calls to send-event-reminders
npx supabase secrets set REMINDER_CRON_SECRET="<random-32-char-secret>"
```

## 4. Deploy All 5 Edge Functions (`--no-verify-jwt`)

Because the client uses new-style `sb_publishable_` keys, every Edge Function explicitly validates `Authorization: Bearer <token>` via `auth.getUser(token)` and verifies `profiles.role` / `profiles.status`. Deploy all five with `--no-verify-jwt`:

```bash
npx supabase functions deploy reset-user-password --no-verify-jwt
npx supabase functions deploy trigger-deploy-hook --no-verify-jwt
npx supabase functions deploy send-push --no-verify-jwt
npx supabase functions deploy send-event-reminders --no-verify-jwt
npx supabase functions deploy export-backup --no-verify-jwt
```

## 5. Promote Your First Account to Admin

1. Sign up on `/signup` with your mobile number & family details.
2. Open **Supabase Dashboard -> SQL Editor** and follow [FIRST_ADMIN.md](./FIRST_ADMIN.md) to set `role = 'admin'`, `status = 'approved'`, `is_family_head = true` for your user UUID.

## 6. Configure Vercel Environment Variables & Deploy Hook

In **Vercel -> Project Settings -> Environment Variables**:

- `VITE_SUPABASE_URL` = `https://fhxsegockpiwoplupbry.supabase.co`
- `VITE_SUPABASE_ANON_KEY` = `sb_publishable_3OFL0T1ugcKJMus-xfT0FA_7ImZOWAE`
- `VITE_ALLOW_INDEXING` = `false` _(flip to `true` only at public launch per [SEO.md](./SEO.md))_
- `VITE_STAFF_PATH` = `/hpc-staff` _(or your preferred secret staff path slug)_
- `VITE_SITE_URL` = `https://your-production-domain.vercel.app`

Also create a **Deploy Hook** in Vercel for branch `main` and store its URL in `DEPLOY_HOOK_URL` (Step 3) and `VERCEL_DEPLOY_HOOK_URL` (Step 7).

## 7. Configure GitHub Actions Secrets & Variables

In **GitHub -> Repository Settings -> Secrets and variables -> Actions**:

- **Secrets**:
  - `SUPABASE_URL`: `https://fhxsegockpiwoplupbry.supabase.co`
  - `SUPABASE_ANON_KEY`: `sb_publishable_3OFL0T1ugcKJMus-xfT0FA_7ImZOWAE`
  - `SUPABASE_DB_URL`: Direct Postgres connection string (Settings -> Database -> Connection String) for weekly `pg_dump` backups
  - `VERCEL_DEPLOY_HOOK_URL`: Vercel Deploy Hook URL for nightly SSG public website rebuilds
- **Variables** (optional for CI builds):
  - `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`

## 8. Firebase Setup (Android Push Notifications)

1. Create a Firebase project for **Hubli Patidar Connect** (`com.hubli.patidarconnect`).
2. Add an Android app with package `com.hubli.patidarconnect` and download `google-services.json` into `android/app/google-services.json`.
3. Generate a Firebase Admin Service Account JSON under **Project Settings -> Service Accounts**, and set it in `FCM_SERVICE_ACCOUNT` (Step 3).

## 9. First-Run Verification Checks

1. Visit `/login`, sign in as your promoted admin, and open your hidden staff path (`VITE_STAFF_PATH`, e.g., `/hpc-staff`).
2. Confirm `/app/members`, `/app/family`, `/app/wadi`, `/app/events`, `/app/notices`, `/app/board`, `/app/complaints`, `/app/emergency`, and `/app/id-card` load cleanly.
3. Run the 200-concurrent-user load test (`LOADTEST_BEARER_TOKEN="<jwt>" npm run loadtest` — see [LOADTEST.md](./LOADTEST.md)).
4. Review [TEST_PLAN.md](./TEST_PLAN.md) and [SEO.md](./SEO.md) before switching `VITE_ALLOW_INDEXING=true`.
