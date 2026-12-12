-- Phase 5 RLS Tests: Complaints anonymity (hidden from managers, visible to admin),
-- Board 3-post limit + approval + expiry, Emergency Contacts, Admin-only Bulk Import
BEGIN;

SELECT plan(8);

DO $$
DECLARE
  v_user1_uid uuid := '55111111-1111-1111-1111-111111111111';
  v_mgr_uid uuid := '55222222-2222-2222-2222-222222222222';
  v_admin_uid uuid := '55333333-3333-3333-3333-333333333333';
  v_fam_id uuid := 'f5000000-0000-0000-0000-000000000001';
  v_p_user1 uuid := '65111111-1111-1111-1111-111111111111';
BEGIN
  INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, aud, role)
  VALUES
    (v_user1_uid, 'u5@test.local', 'x', now(), '{"provider":"email","providers":["email"]}', '{}', 'authenticated', 'authenticated'),
    (v_mgr_uid, 'm5@test.local', 'x', now(), '{"provider":"email","providers":["email"]}', '{}', 'authenticated', 'authenticated'),
    (v_admin_uid, 'a5@test.local', 'x', now(), '{"provider":"email","providers":["email"]}', '{}', 'authenticated', 'authenticated')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.families (id, name, code, status, head_profile_id)
  VALUES (v_fam_id, 'Phase5 Family', 'HPC-P501', 'approved', v_user1_uid)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.persons (id, family_id, full_name, claimed_profile_id)
  VALUES (v_p_user1, v_fam_id, 'Author Real Name', v_user1_uid)
  ON CONFLICT (id) DO NOTHING;

  PERFORM set_config('app.bypass_profile_guard', 'on', true);
  UPDATE public.profiles SET status = 'approved', role = 'user', family_id = v_fam_id, person_id = v_p_user1 WHERE id = v_user1_uid;
  UPDATE public.profiles SET status = 'approved', role = 'manager' WHERE id = v_mgr_uid;
  UPDATE public.profiles SET status = 'approved', role = 'admin' WHERE id = v_admin_uid;
  PERFORM set_config('app.bypass_profile_guard', 'off', true);
END;
$$;

-- User1 submits anonymous complaint and 3 active board posts
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"55111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

INSERT INTO public.complaints (author_id, type, subject, message, is_anonymous)
VALUES ('55111111-1111-1111-1111-111111111111'::uuid, 'complaint', 'Water Leak', 'Hall tap needs fix', true);

INSERT INTO public.board_posts (author_id, type, title, description) VALUES
  ('55111111-1111-1111-1111-111111111111'::uuid, 'help', 'Post 1', 'Desc 1'),
  ('55111111-1111-1111-1111-111111111111'::uuid, 'help', 'Post 2', 'Desc 2'),
  ('55111111-1111-1111-1111-111111111111'::uuid, 'lost', 'Post 3', 'Desc 3');

-- 1. 4th active board post rejected by max-3 limit
SELECT throws_ok(
  $$INSERT INTO public.board_posts (author_id, type, title, description) VALUES ('55111111-1111-1111-1111-111111111111'::uuid, 'found', 'Post 4', 'Desc 4')$$,
  NULL,
  'Maximum 3 active board posts allowed per member',
  'Enforces max 3 active board posts per user'
);

-- 2. Regular user sees emergency contacts
SELECT ok(
  (SELECT count(*)::int FROM public.emergency_contacts) >= 4,
  'Approved user can read emergency contacts'
);

-- 3. Regular user rejected by admin_bulk_import_persons
SELECT throws_ok(
  $$SELECT public.admin_bulk_import_persons('test.csv', '[{"full_name":"X","family_name":"Y"}]'::jsonb, true)$$,
  NULL,
  'Approved admin required',
  'Non-admin blocked from bulk import RPC'
);

-- Manager context checks
SELECT set_config('request.jwt.claims', '{"sub":"55222222-2222-2222-2222-222222222222","role":"authenticated"}', true);

-- 4. Manager cannot read raw complaints table directly (anonymity protection)
SELECT is(
  (SELECT count(*)::int FROM public.complaints WHERE subject = 'Water Leak'),
  0,
  'Manager gets zero rows querying raw complaints table directly'
);

-- 5. Manager gets 'Anonymous' from staff_list_complaints for anonymous submission
SELECT is(
  (SELECT author_name FROM public.staff_list_complaints(20) WHERE subject = 'Water Leak'),
  'Anonymous',
  'Manager sees Anonymous author_name for anonymous complaint'
);

-- 6. Manager also blocked from admin_bulk_import_persons
SELECT throws_ok(
  $$SELECT public.admin_bulk_import_persons('test.csv', '[{"full_name":"X","family_name":"Y"}]'::jsonb, true)$$,
  NULL,
  'Approved admin required',
  'Manager blocked from admin-only bulk import RPC'
);

-- Admin context checks
SELECT set_config('request.jwt.claims', '{"sub":"55333333-3333-3333-3333-333333333333","role":"authenticated"}', true);

-- 7. Admin DOES see real author name even for anonymous complaints
SELECT is(
  (SELECT author_name FROM public.staff_list_complaints(20) WHERE subject = 'Water Leak'),
  'Author Real Name',
  'Admin sees real author name on anonymous complaints'
);

-- 8. Admin can run dry-run bulk import
SELECT ok(
  ((public.admin_bulk_import_persons('test.csv', '[{"full_name":"Imported Patidar","family_name":"Imported Family"}]'::jsonb, true)) ->> 'created')::int = 1,
  'Admin can execute bulk import dry run'
);

RESET ROLE;

SELECT * FROM finish();
ROLLBACK;
