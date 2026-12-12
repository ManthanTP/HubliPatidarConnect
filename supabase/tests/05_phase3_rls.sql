-- Phase 3 RLS & Privacy Isolation Tests (Family Tree, Edit Requests, Private Isolation, Celebrations)
BEGIN;

SELECT plan(8);

DO $$
DECLARE
  v_fam1_id uuid := 'f3000000-0000-0000-0000-000000000001';
  v_fam2_id uuid := 'f3000000-0000-0000-0000-000000000002';
  v_head1_uid uuid := '31111111-1111-1111-1111-111111111111';
  v_mem1_uid uuid := '32222222-2222-2222-2222-222222222222';
  v_other_uid uuid := '33333333-3333-3333-3333-333333333333';
  v_p_head1 uuid := '41111111-1111-1111-1111-111111111111';
  v_p_mem1 uuid := '42222222-2222-2222-2222-222222222222';
  v_p_other uuid := '43333333-3333-3333-3333-333333333333';
BEGIN
  INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, aud, role)
  VALUES
    (v_head1_uid, 'head1@test.local', 'x', now(), '{"provider":"email","providers":["email"]}', '{}', 'authenticated', 'authenticated'),
    (v_mem1_uid, 'mem1@test.local', 'x', now(), '{"provider":"email","providers":["email"]}', '{}', 'authenticated', 'authenticated'),
    (v_other_uid, 'other3@test.local', 'x', now(), '{"provider":"email","providers":["email"]}', '{}', 'authenticated', 'authenticated')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.families (id, name, code, status, head_profile_id) VALUES
    (v_fam1_id, 'Tree Family 1', 'HPC-TF01', 'approved', v_head1_uid),
    (v_fam2_id, 'Tree Family 2', 'HPC-TF02', 'approved', v_other_uid)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.persons (id, family_id, full_name, gender, claimed_profile_id) VALUES
    (v_p_head1, v_fam1_id, 'Head Person 1', 'male', v_head1_uid),
    (v_p_mem1, v_fam1_id, 'Member Person 1', 'female', v_mem1_uid),
    (v_p_other, v_fam2_id, 'Other Family Person', 'male', v_other_uid)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.person_contacts (person_id, phone, hide_phone) VALUES
    (v_p_head1, '919800000001', true),
    (v_p_other, '919800000002', true)
  ON CONFLICT (person_id) DO NOTHING;

  INSERT INTO public.person_private (person_id, dob, anniversary, address, notes) VALUES
    (v_p_head1, (current_date - interval '30 years' + interval '3 days')::date, NULL, 'Secret Street 1', 'Private note 1'),
    (v_p_other, (current_date - interval '25 years' + interval '4 days')::date, NULL, 'Secret Street 2', 'Private note 2')
  ON CONFLICT (person_id) DO NOTHING;

  PERFORM set_config('app.bypass_profile_guard', 'on', true);
  UPDATE public.profiles SET status = 'approved', role = 'user', family_id = v_fam1_id, person_id = v_p_head1, is_family_head = true WHERE id = v_head1_uid;
  UPDATE public.profiles SET status = 'approved', role = 'user', family_id = v_fam1_id, person_id = v_p_mem1, is_family_head = false WHERE id = v_mem1_uid;
  UPDATE public.profiles SET status = 'approved', role = 'user', family_id = v_fam2_id, person_id = v_p_other, is_family_head = true WHERE id = v_other_uid;
  PERFORM set_config('app.bypass_profile_guard', 'off', true);
END;
$$;

-- Switch to other-family approved user
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);

-- 1. Other-family user sees ZERO rows from family 1 person_private
SELECT is(
  (SELECT count(*)::int FROM public.person_private WHERE person_id = '41111111-1111-1111-1111-111111111111'),
  0,
  'Other-family user gets zero rows from person_private'
);

-- 2. Other-family user sees ZERO rows from family 1 hidden person_contacts
SELECT is(
  (SELECT count(*)::int FROM public.person_contacts WHERE person_id = '41111111-1111-1111-1111-111111111111'),
  0,
  'Other-family user gets zero rows when hide_phone is true'
);

-- 3. Other-family user CAN see public fields in family 1 persons (for family tree viewing)
SELECT is(
  (SELECT full_name FROM public.persons WHERE id = '41111111-1111-1111-1111-111111111111'),
  'Head Person 1',
  'Other-family user can view another family tree public person fields'
);

-- 4. Celebrations RPC returns month_day without exposing birth year or private columns
SELECT ok(
  EXISTS (
    SELECT 1 FROM public.get_upcoming_celebrations(30)
    WHERE person_id = '41111111-1111-1111-1111-111111111111'
      AND length(month_day) = 5
  ),
  'get_upcoming_celebrations returns MM-DD without birth year'
);

-- 5. Other-family user CANNOT add person into family 1
SELECT throws_ok(
  $$SELECT public.add_family_person('f3000000-0000-0000-0000-000000000001'::uuid, 'Intruder')$$,
  NULL,
  NULL,
  'Other-family user blocked from add_family_person on another family'
);

-- Switch to non-head member in Family 1
SELECT set_config('request.jwt.claims', '{"sub":"32222222-2222-2222-2222-222222222222","role":"authenticated"}', true);

-- 6. Regular family member sees own family person_private
SELECT is(
  (SELECT count(*)::int FROM public.person_private WHERE person_id = '41111111-1111-1111-1111-111111111111'),
  1,
  'Own family member can read family person_private'
);

-- 7. Regular family member cannot call add_family_person directly
SELECT throws_ok(
  $$SELECT public.add_family_person('f3000000-0000-0000-0000-000000000001'::uuid, 'Child Member')$$,
  NULL,
  NULL,
  'Non-head member blocked from add_family_person'
);

-- Switch to Family 1 head
SELECT set_config('request.jwt.claims', '{"sub":"31111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

-- 8. Family head CAN add a child person atomically
SELECT ok(
  (public.add_family_person('f3000000-0000-0000-0000-000000000001'::uuid, 'Child Member 1', NULL, 'male'::public.gender_type, '41111111-1111-1111-1111-111111111111'::uuid) ->> 'person_id') IS NOT NULL,
  'Family head can add person to own family via add_family_person'
);

RESET ROLE;

SELECT * FROM finish();
ROLLBACK;
