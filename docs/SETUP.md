# Hubli Patidar Connect — Manual Setup Steps

Docker is not required locally; run all database pushes, type generation, and Edge Function deployments against the remote Supabase project (`--remote`).

## 1. Local Environment Variables

1. Confirm `.env.local` exists in the repository root (gitignored) with:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY` (your `sb_publishable_...` key)
   - `VITE_ALLOW_INDEXING=false` (keep `false` until Phase 4 public launch)
2. Never put `SUPABASE_SERVICE_ROLE_KEY` in `.env`, `.env.local`, or any `VITE_` variable.

## 2. Supabase Auth Dashboard Setting

1. Open **Supabase Dashboard → Authentication → Providers → Email**.
2. Turn **Confirm email OFF** (required for mobile-number login mapping and instant `pending` registration status per PRD Section 4).

## 3. Push Phase 1 Migration & Generate Types (`--remote`)

1. Log in to the Supabase CLI (if not already logged in):
   ```bash
   npx supabase login
   ```
2. Link this repository to your project (if not already linked):
   ```bash
   npx supabase link --project-ref fhxsegockpiwoplupbry
   ```
3. Push all migrations to the remote database:
   ```bash
   npx supabase db push --remote
   ```
4. Regenerate TypeScript database types from the remote database:
   ```bash
   npm run types:supabase
   ```

## 4. Set Edge Function Secrets & Deploy Functions

The client uses `sb_publishable_` keys, so Edge Functions are deployed with `--no-verify-jwt` and explicitly verify the caller's `Authorization: Bearer <token>` via `supabase.auth.getUser(token)` plus `profiles.role` and `profiles.status`.

1. Set required Edge Function secrets (paste your real values only in your terminal, never in git):
   ```bash
   npx supabase secrets set SUPABASE_SERVICE_ROLE_KEY="<your-service-role-key>"
   ```
2. Deploy `reset-user-password` with `--no-verify-jwt`:
   ```bash
   npx supabase functions deploy reset-user-password --no-verify-jwt
   ```

## 5. Promote Your First Admin Account

1. Sign up in the app (`/signup`) using **New Family**. You will land on `/pending`.
2. Follow [docs/FIRST_ADMIN.md](./FIRST_ADMIN.md) to promote that account to `admin` and `approved` in the Supabase SQL Editor.

## 6. GitHub Secrets & Variables

In GitHub **Settings → Secrets and variables → Actions**:

- **Secrets** (for `keep-alive.yml` every 3 days):
  - `SUPABASE_URL` = your Supabase project URL
  - `SUPABASE_ANON_KEY` = your `sb_publishable_...` / anon key
- **Variables** (optional for CI build verification):
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`

## 7. Vercel Environment Variables

In Vercel **Settings → Environment Variables** (Production & Preview):

- `VITE_SUPABASE_URL` = your Supabase project URL
- `VITE_SUPABASE_ANON_KEY` = your `sb_publishable_...` / anon key
- `VITE_ALLOW_INDEXING` = `false` (until Phase 4 public launch; also keep `X-Robots-Tag: noindex, nofollow` in `vercel.json` until launch)

## 8. Android Build & Sync

1. Build web bundle and sync Android assets/plugins:
   ```bash
   npm run build:android
   ```
2. Open Android Studio to run or build APK:
   ```bash
   npx cap open android
   ```
