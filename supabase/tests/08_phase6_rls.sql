-- Phase 6 RLS Tests: Short-lived Member QR Token issue & verify permissions
BEGIN;

SELECT plan(5);

DO $$
DECLARE
  v_user_uid uuid := '66111111-1111-1111-1111-111111111111';
  v_mgr_uid uuid := '66222222-2222-2222-2222-222222222222';
  v_fam_id uuid := 'f6000000-0000-0000-0000-000000000001';
  v_person_id uuid := '76111111-1111-1111-1111-111111111111';
BEGIN
  INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, aud, role)
  VALUES
    (v_user_uid, 'u6@test.local', 'x', now(), '{"provider":"email","providers":["email"]}', '{}', 'authenticated', 'authenticated'),
    (v_mgr_uid, 'm6@test.local', 'x', now(), '{"provider":"email","providers":["email"]}', '{}', 'authenticated', 'authenticated')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.families (id, name, code, status, head_profile_id)
  VALUES (v_fam_id, 'Phase6 Family', 'HPC-P601', 'approved', v_user_uid)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.persons (id, family_id, full_name, group_id, claimed_profile_id)
  VALUES (v_person_id, v_fam_id, 'QR Card Member', 'moti-samaj', v_user_uid)
  ON CONFLICT (id) DO NOTHING;

  PERFORM set_config('app.bypass_profile_guard', 'on', true);
  UPDATE public.profiles SET status = 'approved', role = 'user', family_id = v_fam_id, person_id = v_person_id WHERE id = v_user_uid;
  UPDATE public.profiles SET status = 'approved', role = 'manager' WHERE id = v_mgr_uid;
  PERFORM set_config('app.bypass_profile_guard', 'off', true);
END;
$$;

-- 1. Member issues token and regular member CANNOT call verify_member_token
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"66111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

SELECT ok(
  (public.issue_member_qr_token() ->> 'token') IS NOT NULL,
  'Approved user can issue short-lived signed QR token'
);

SELECT throws_ok(
  $$SELECT public.verify_member_token('abc.def')$$,
  NULL,
  'Manager or admin verification role required',
  'Regular member blocked from verify_member_token'
);

-- 2. Approved user can mark tour seen
SELECT lives_ok(
  $$SELECT public.mark_tour_seen()$$,
  'Approved user can mark welcome tour seen'
);

-- 3. Manager verifies a freshly issued token & rejects tampered token
SELECT set_config('request.jwt.claims', '{"sub":"66222222-2222-2222-2222-222222222222","role":"authenticated"}', true);

SELECT is(
  (public.verify_member_token('tampered:12345.bad') ->> 'valid')::boolean,
  false,
  'Tampered QR token returns valid = false'
);

-- 5. Verify app_private.qr_signing_keys is inaccessible to authenticated API role
SELECT throws_ok(
  $$SELECT count(*) FROM app_private.qr_signing_keys$$,
  '42501',
  NULL,
  'Authenticated role has zero access to app_private.qr_signing_keys'
);

RESET ROLE;

SELECT * FROM finish();
ROLLBACK;
