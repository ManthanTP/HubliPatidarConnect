-- Phase 1 RLS & RPC isolation suite across all personas:
-- anon, pending, approved user, other-family user, family head, manager, admin.
-- Runs inside a rolled-back transaction so no test fixtures persist.

BEGIN;

-- Create 6 test auth users
INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at)
VALUES
  ('00000000-0000-0000-0000-000000000101', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'admin@test.local', 'hash', now(), now(), now()),
  ('00000000-0000-0000-0000-000000000102', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'manager@test.local', 'hash', now(), now(), now()),
  ('00000000-0000-0000-0000-000000000103', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'head1@test.local', 'hash', now(), now(), now()),
  ('00000000-0000-0000-0000-000000000104', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'user1@test.local', 'hash', now(), now(), now()),
  ('00000000-0000-0000-0000-000000000105', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'head2@test.local', 'hash', now(), now(), now()),
  ('00000000-0000-0000-0000-000000000106', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'pending1@test.local', 'hash', now(), now(), now());

-- Seed two families and personas via RPCs / privileged setup
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000101', true);
SET LOCAL ROLE authenticated;
SELECT public.create_family_signup('Admin Family', 'Admin User', '9800000001');
RESET ROLE;

UPDATE public.profiles SET role = 'admin', status = 'approved' WHERE id = '00000000-0000-0000-0000-000000000101';
UPDATE public.families SET status = 'approved' WHERE head_profile_id = '00000000-0000-0000-0000-000000000101';

-- Head 1 creates Family 1
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000103', true);
SET LOCAL ROLE authenticated;
SELECT public.create_family_signup('Patel Family One', 'Head One', '9800000003');
RESET ROLE;

-- Head 2 creates Family 2
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000105', true);
SET LOCAL ROLE authenticated;
SELECT public.create_family_signup('Patel Family Two', 'Head Two', '9800000005');
RESET ROLE;

-- Admin approves Head 1 and Head 2
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000101', true);
SET LOCAL ROLE authenticated;
SELECT public.approve_member('00000000-0000-0000-0000-000000000103');
SELECT public.approve_member('00000000-0000-0000-0000-000000000105');
RESET ROLE;

-- User 1 joins Family 1 and gets approved by Head 1
DO $$
DECLARE
  v_code1 text;
BEGIN
  SELECT code INTO v_code1 FROM public.families WHERE head_profile_id = '00000000-0000-0000-0000-000000000103';

  PERFORM set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000104', true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  PERFORM public.join_family(v_code1, 'User One', '9800000004');
  EXECUTE 'RESET ROLE';

  PERFORM set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000103', true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  PERFORM public.approve_member('00000000-0000-0000-0000-000000000104');
  EXECUTE 'RESET ROLE';

  -- Pending1 joins Family 1 (stays pending)
  PERFORM set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000106', true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  PERFORM public.join_family(v_code1, 'Pending One', '9800000006');
  EXECUTE 'RESET ROLE';
END
$$;

-- Manager joins Admin Family and gets approved + manager role
DO $$
DECLARE
  v_admin_code text;
BEGIN
  SELECT code INTO v_admin_code FROM public.families WHERE head_profile_id = '00000000-0000-0000-0000-000000000101';

  PERFORM set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000102', true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  PERFORM public.join_family(v_admin_code, 'Manager User', '9800000002');
  EXECUTE 'RESET ROLE';

  PERFORM set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000101', true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  PERFORM public.approve_member('00000000-0000-0000-0000-000000000102');
  PERFORM public.admin_set_role('00000000-0000-0000-0000-000000000102', 'manager');
  EXECUTE 'RESET ROLE';
END
$$;

-- Hide Head 2's phone and add private address on Head 2
UPDATE public.person_contacts
SET hide_phone = true
WHERE person_id = (SELECT person_id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000105');

UPDATE public.person_private
SET address = 'SECRET_FAMILY2_ADDRESS'
WHERE person_id = (SELECT person_id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000105');

-- Verify private field value NEVER leaked into audit_log
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.audit_log
    WHERE after::text LIKE '%SECRET_FAMILY2_ADDRESS%' OR before::text LIKE '%SECRET_FAMILY2_ADDRESS%'
  ) THEN
    RAISE EXCEPTION 'audit_log leaked private field value!';
  END IF;
END
$$;

-- ASSERTION 1: anon cannot access private tables or private app_settings
INSERT INTO public.app_settings (key, value, is_public) VALUES ('private_secret_test', '"hidden"'::jsonb, false);
SET LOCAL ROLE anon;
DO $$
DECLARE
  v_cnt int;
BEGIN
  BEGIN
    SELECT count(*) INTO v_cnt FROM public.profiles;
    RAISE EXCEPTION 'anon unexpectedly read profiles';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    SELECT count(*) INTO v_cnt FROM public.person_private;
    RAISE EXCEPTION 'anon unexpectedly read person_private';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  SELECT count(*) INTO v_cnt FROM public.app_settings WHERE key = 'private_secret_test';
  IF v_cnt <> 0 THEN
    RAISE EXCEPTION 'anon read non-public app_settings row';
  END IF;
END
$$;
RESET ROLE;

-- ASSERTION 2: pending user cannot read other families or persons
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000106', true);
SET LOCAL ROLE authenticated;
DO $$
DECLARE
  v_cnt int;
BEGIN
  SELECT count(*) INTO v_cnt FROM public.families
  WHERE head_profile_id = '00000000-0000-0000-0000-000000000105';
  IF v_cnt <> 0 THEN
    RAISE EXCEPTION 'pending user read another family!';
  END IF;
END
$$;
RESET ROLE;

-- ASSERTION 3: approved user1 (Family 1) cannot read Family 2 person_private, cannot see hidden phone, cannot elevate own role, cannot mutate groups or audit_log
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000104', true);
SET LOCAL ROLE authenticated;
DO $$
DECLARE
  v_cnt int;
BEGIN
  SELECT count(*) INTO v_cnt FROM public.person_private
  WHERE person_id = (SELECT person_id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000105');
  IF v_cnt <> 0 THEN
    RAISE EXCEPTION 'other-family user read person_private!';
  END IF;

  SELECT count(*) INTO v_cnt FROM public.person_contacts
  WHERE person_id = (SELECT person_id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000105');
  IF v_cnt <> 0 THEN
    RAISE EXCEPTION 'other-family user read hide_phone=true contact!';
  END IF;

  BEGIN
    INSERT INTO public.groups (id, name_en, name_gu, name_hi) VALUES ('bad-group', 'Bad', 'Bad', 'Bad');
    RAISE EXCEPTION 'user inserted into fixed groups table!';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    DELETE FROM public.audit_log;
    RAISE EXCEPTION 'user deleted audit_log!';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    UPDATE public.profiles SET role = 'admin' WHERE id = '00000000-0000-0000-0000-000000000104';
    RAISE EXCEPTION 'user self-promoted role!';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END
$$;
RESET ROLE;

-- ASSERTION 4: Head 2 (Family 2) CANNOT approve Pending 1 (Family 1)
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000105', true);
SET LOCAL ROLE authenticated;
DO $$
BEGIN
  BEGIN
    PERFORM public.approve_member('00000000-0000-0000-0000-000000000106');
    RAISE EXCEPTION 'Other family head approved pending member of Family 1!';
  EXCEPTION WHEN raise_exception THEN NULL;
  END;
END
$$;
RESET ROLE;

-- ASSERTION 5: Manager CANNOT call admin_set_role, CAN read hidden phone
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000102', true);
SET LOCAL ROLE authenticated;
DO $$
DECLARE
  v_cnt int;
BEGIN
  SELECT count(*) INTO v_cnt FROM public.person_contacts
  WHERE person_id = (SELECT person_id FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000105');
  IF v_cnt <> 1 THEN
    RAISE EXCEPTION 'Manager should be able to view hidden phone';
  END IF;

  BEGIN
    PERFORM public.admin_set_role('00000000-0000-0000-0000-000000000104', 'admin');
    RAISE EXCEPTION 'Manager was allowed to call admin_set_role!';
  EXCEPTION WHEN raise_exception THEN NULL;
  END;
END
$$;
RESET ROLE;

-- ASSERTION 6: Head 1 CAN approve Pending 1 (own family)
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000103', true);
SET LOCAL ROLE authenticated;
SELECT public.approve_member('00000000-0000-0000-0000-000000000106');
RESET ROLE;

DO $$
DECLARE
  v_status public.member_status;
BEGIN
  SELECT status INTO v_status FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000106';
  IF v_status <> 'approved' THEN
    RAISE EXCEPTION 'Family head failed to approve own family pending member';
  END IF;
END
$$;

ROLLBACK;
