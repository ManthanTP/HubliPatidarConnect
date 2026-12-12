# Hubli Patidar Connect — Manual Setup Steps

Run these steps **in order** after pulling Phase 0.

## 1. Local Environment Variables

1. Confirm `.env.local` exists in the repository root (it is gitignored) and contains:
   - `VITE_SUPABASE_URL` (your Supabase Project URL)
   - `VITE_SUPABASE_ANON_KEY` (your Supabase anon/publishable key)
2. Never put `SUPABASE_SERVICE_ROLE_KEY` in `.env`, `.env.local`, or any `VITE_` variable.

## 2. Supabase CLI Login, Link, and First Migration

1. Log in to the Supabase CLI:
   ```bash
   npx supabase login
   ```
2. Link this repository to your Supabase project (`ap-south-1` Mumbai):
   ```bash
   npx supabase link --project-ref fhxsegockpiwoplupbry
   ```
   _(Enter your database password when prompted.)_
3. Push the Phase 0 migration (`extensions`, helper enums, and `health_check` table):
   ```bash
   npx supabase db push
   ```
4. Regenerate TypeScript database types from the linked database:
   ```bash
   npm run types:supabase
   ```

## 3. Verify Local Connection

1. Start the dev server:
   ```bash
   npm run dev
   ```
2. Open `http://localhost:5173/health` in your browser.
3. Confirm it displays **Connected** and reads the seeded `health_check` row (`status: ok`).

## 4. Configure GitHub Repository Secrets

In your GitHub repository **Settings → Secrets and variables → Actions**, add:

- `SUPABASE_URL` — your Supabase project URL (`https://fhxsegockpiwoplupbry.supabase.co`)
- `SUPABASE_ANON_KEY` — your Supabase anon/publishable key

_(Used by `.github/workflows/keep-alive.yml` to ping `health_check` every 3 days so the free-tier project does not pause.)_

Optionally, under **Variables → Actions**, add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` for CI build verification.

## 5. Configure Vercel Environment Variables

In your Vercel project **Settings → Environment Variables** (for Production and Preview):

- `VITE_SUPABASE_URL` = your Supabase project URL
- `VITE_SUPABASE_ANON_KEY` = your Supabase anon/publishable key

Do **not** add the service-role key to Vercel client environment variables.

## 6. Android Build Prerequisites (When Ready to Build APK)

1. Install Android Studio / Android SDK + JDK 17+ locally.
2. Build and sync Capacitor assets:
   ```bash
   npm run build:android
   ```
3. Open Android Studio to run on an emulator or device:
   ```bash
   npx cap open android
   ```
