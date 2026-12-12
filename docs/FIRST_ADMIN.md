# Promoting the First Admin Account

Per PRD Section 9, users can **never** elevate their own `role`, `status`, or `is_family_head` via client APIs, RLS, or JWT metadata. Column-level `GRANT`s and triggers block direct updates to protected columns. Promote your first admin account directly in the **Supabase SQL Editor**.

## Steps

1. Start the app (`npm run dev`), open `/signup`, and register under **New Family** (using your mobile number or email).
2. After submitting, you will land on `/pending` with your generated family code (`HPC-xxxx`).
3. Open **Supabase Dashboard → SQL Editor**.
4. Find your user ID in `auth.users`:
   ```sql
   SELECT id, email, created_at
   FROM auth.users
   ORDER BY created_at ASC
   LIMIT 10;
   ```
5. Replace `<USER_UUID>` below with your `id` from step 4 and run inside a transaction:
   ```sql
   BEGIN;

   UPDATE public.profiles
   SET
     role = 'admin',
     status = 'approved',
     is_family_head = true
   WHERE id = '<USER_UUID>';

   UPDATE public.families
   SET status = 'approved'
   WHERE head_profile_id = '<USER_UUID>';

   COMMIT;
   ```
6. Verify the result:
   ```sql
   SELECT id, role, status, is_family_head, family_id
   FROM public.profiles
   WHERE id = '<USER_UUID>';
   ```
7. Return to `/pending` and click **Refresh Status** (or sign out and sign back in) to access `/app` and `/admin`.

## Subsequent Admins & Managers

Once the first admin is active:

- Promote additional **managers** by generating a single-use 48-hour invite code (`HPC-M-XXXX-XXXX`) in the **Staff panel → Manager Invites** tab, or via `admin_set_role`.
- Promote another **admin** only via `admin_set_role` in the Staff panel (never via invite codes).

## Recovering Staff 2FA (If You Lose Your Authenticator Phone)

If `require_staff_mfa` is enabled and you lose access to your TOTP authenticator device, recover access safely via **Supabase Dashboard → SQL Editor**:

1. Look up your `id` in `auth.users` by email or phone.
2. Remove your enrolled TOTP factors (and optionally disable `require_staff_mfa` temporarily):
   ```sql
   BEGIN;

   DELETE FROM auth.mfa_factors
   WHERE user_id = '<USER_UUID>';

   -- Optional: only if no backup admin has 2FA active
   UPDATE public.app_settings
   SET value = 'false'::jsonb
   WHERE key = 'require_staff_mfa';

   COMMIT;
   ```
3. Sign out and sign back in, re-enroll a new authenticator app in **Settings → Two-Factor Authentication (TOTP)**, and re-enable `require_staff_mfa` if desired.
