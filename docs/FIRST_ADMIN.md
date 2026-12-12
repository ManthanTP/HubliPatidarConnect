# Promoting the First Admin Account

> **Note for Phase 0:** The `profiles` table is created in **Phase 1**. Follow these steps once Phase 1 migrations have been pushed and you have signed up your first account.

## Why Manual SQL Promotion?

Per PRD Section 9, users can **never** elevate their own `role`, `status`, or `is_family_head` via client APIs or JWT metadata. RLS and database triggers block self-promotion. The very first `admin` account must therefore be promoted directly in the **Supabase SQL Editor** (which runs as a privileged Postgres role).

## Steps

1. Sign up normally in the app (`/signup`) using your email or phone number. Your account will start with `status = 'pending'` and `role = 'user'`.
2. Open the **Supabase Dashboard → SQL Editor** for your project.
3. Locate your user ID in `auth.users`:
   ```sql
   SELECT id, email, created_at
   FROM auth.users
   ORDER BY created_at ASC
   LIMIT 10;
   ```
4. Replace `<USER_UUID>` below with your `id` from step 3 and run inside a transaction to promote the account safely:
   ```sql
   BEGIN;

   UPDATE public.profiles
   SET
     role = 'admin',
     status = 'approved',
     is_family_head = true
   WHERE id = '<USER_UUID>';

   -- Also approve the initial family created during signup (if applicable)
   UPDATE public.families
   SET status = 'approved'
   WHERE head_profile_id = '<USER_UUID>';

   COMMIT;
   ```
5. Verify the update:
   ```sql
   SELECT id, role, status, is_family_head, family_id
   FROM public.profiles
   WHERE id = '<USER_UUID>';
   ```
6. Sign out and sign back in (or refresh `/app`) to load the admin navigation and `/admin` routes.

## Subsequent Admins

Once the first admin is active, additional admins or managers should be promoted through the `/admin/users` interface (backed by audited admin RPCs) rather than direct SQL edits.
