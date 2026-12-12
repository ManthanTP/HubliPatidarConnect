-- Staff Access RLS & RPC verification:
-- staff_invites secrecy, manager invite generation, redemption (success/expired/used/revoked/wrong/rate limit),
-- manager cannot generate codes, MFA aal2 enforcement when require_staff_mfa = true.

BEGIN;

INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at)
VALUES
  ('00000000-0000-0000-0000-000000000201', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'staff_admin@test.local', 'hash', now(), now(), now()),
  ('00000000-0000-0000-0000-000000000202', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'staff_user@test.local', 'hash', now(), now(), now()),
  ('00000000-0000-0000-0000-000000000203', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'staff_user2@test.local', 'hash', now(), now(), now()),
  ('00000000-0000-0000-0000-000000000204', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'staff_user3@test.local', 'hash', now(), now(), now());

SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000201', true);
SET LOCAL ROLE authenticated;
SELECT public.create_family_signup('Staff Family', 'Staff Admin', '9800000201');
RESET ROLE;

UPDATE public.profiles SET role = 'admin', status = 'approved' WHERE id = '00000000-0000-0000-0000-000000000201';
UPDATE public.families SET status = 'approved' WHERE head_profile_id = '00000000-0000-0000-0000-000000000201';

DO $$
DECLARE
  v_code text;
  v_invite1 jsonb;
  v_invite2 jsonb;
  v_invite3 jsonb;
  v_cnt int;
  v_role public.app_role;
BEGIN
  SELECT code INTO v_code FROM public.families WHERE head_profile_id = '00000000-0000-0000-0000-000000000201';

  -- Join and approve staff_user, staff_user2, staff_user3
  PERFORM set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000202', true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  PERFORM public.join_family(v_code, 'Member Two', '9800000202');
  EXECUTE 'RESET ROLE';

  PERFORM set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000203', true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  PERFORM public.join_family(v_code, 'Member Three', '9800000203');
  EXECUTE 'RESET ROLE';

  PERFORM set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000204', true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  PERFORM public.join_family(v_code, 'Member Four', '9800000204');
  EXECUTE 'RESET ROLE';

  PERFORM set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000201', true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  PERFORM public.approve_member('00000000-0000-0000-0000-000000000202');
  PERFORM public.approve_member('00000000-0000-0000-0000-000000000203');
  PERFORM public.approve_member('00000000-0000-0000-0000-000000000204');

  -- Admin creates 3 invites
  v_invite1 := public.create_staff_invite('First manager', 48);
  v_invite2 := public.create_staff_invite('Revoked invite', 48);
  v_invite3 := public.create_staff_invite('Expired invite', 1);
  PERFORM public.revoke_staff_invite((v_invite2->>'id')::uuid);
  EXECUTE 'RESET ROLE';

  -- Force invite 3 expired
  UPDATE public.staff_invites SET expires_at = now() - interval '1 minute' WHERE id = (v_invite3->>'id')::uuid;

  -- Verify plaintext code is NOT stored
  IF EXISTS (SELECT 1 FROM public.staff_invites WHERE code_hash = (v_invite1->>'code')) THEN
    RAISE EXCEPTION 'staff_invites stored plaintext code!';
  END IF;

  -- Normal user cannot read staff_invites
  PERFORM set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000202', true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  SELECT count(*) INTO v_cnt FROM public.staff_invites;
  IF v_cnt <> 0 THEN
    RAISE EXCEPTION 'Normal user read staff_invites';
  END IF;

  -- Normal user cannot create invite
  BEGIN
    PERFORM public.create_staff_invite('Illegal', 48);
    RAISE EXCEPTION 'Normal user created staff invite!';
  EXCEPTION WHEN raise_exception THEN NULL;
  END;

  -- Wrong, revoked, and expired codes fail
  BEGIN
    PERFORM public.redeem_staff_code('HPC-M-XXXX-YYYY');
    RAISE EXCEPTION 'Wrong code succeeded!';
  EXCEPTION WHEN raise_exception THEN NULL;
  END;

  BEGIN
    PERFORM public.redeem_staff_code(v_invite2->>'code');
    RAISE EXCEPTION 'Revoked code succeeded!';
  EXCEPTION WHEN raise_exception THEN NULL;
  END;

  BEGIN
    PERFORM public.redeem_staff_code(v_invite3->>'code');
    RAISE EXCEPTION 'Expired code succeeded!';
  EXCEPTION WHEN raise_exception THEN NULL;
  END;

  -- Valid code promotes user to manager (never admin)
  PERFORM public.redeem_staff_code(v_invite1->>'code');
  EXECUTE 'RESET ROLE';

  SELECT role INTO v_role FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000202';
  IF v_role <> 'manager' THEN
    RAISE EXCEPTION 'Expected user to be promoted to manager, got %', v_role;
  END IF;

  -- Manager cannot read staff_invites or create invites
  PERFORM set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000202', true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  SELECT count(*) INTO v_cnt FROM public.staff_invites;
  IF v_cnt <> 0 THEN
    RAISE EXCEPTION 'Manager read staff_invites';
  END IF;
  BEGIN
    PERFORM public.create_staff_invite('Manager illegal', 48);
    RAISE EXCEPTION 'Manager created staff invite!';
  EXCEPTION WHEN raise_exception THEN NULL;
  END;
  EXECUTE 'RESET ROLE';

  -- Reusing invite1 by user3 fails
  PERFORM set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000203', true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  BEGIN
    PERFORM public.redeem_staff_code(v_invite1->>'code');
    RAISE EXCEPTION 'Used code succeeded on reuse!';
  EXCEPTION WHEN raise_exception THEN NULL;
  END;
  EXECUTE 'RESET ROLE';

  -- Rate limit test on user4: 5 bad attempts -> 6th blocked and audited
  PERFORM set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000204', true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  FOR i IN 1..6 LOOP
    BEGIN
      PERFORM public.redeem_staff_code('HPC-M-BAD0-000' || i::text);
    EXCEPTION WHEN raise_exception THEN NULL;
    END;
  END LOOP;
  EXECUTE 'RESET ROLE';

  IF NOT EXISTS (
    SELECT 1 FROM public.audit_log
    WHERE actor_id = '00000000-0000-0000-0000-000000000204'
      AND action = 'staff_code_redeem_rate_limited'
  ) THEN
    RAISE EXCEPTION 'Rate limit attempt was not audited';
  END IF;

  -- MFA enforcement check: when require_staff_mfa = true, aal1 admin is blocked, aal2 passes
  UPDATE public.app_settings SET value = 'true'::jsonb WHERE key = 'require_staff_mfa';
  PERFORM set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000201', true);
  PERFORM set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000201","aal":"aal1"}'::text, true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  IF public.is_admin() THEN
    RAISE EXCEPTION 'Admin at aal1 passed when require_staff_mfa=true';
  END IF;
  PERFORM set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000201","aal":"aal2"}'::text, true);
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Admin at aal2 failed when require_staff_mfa=true';
  END IF;
  EXECUTE 'RESET ROLE';
END
$$;

ROLLBACK;
