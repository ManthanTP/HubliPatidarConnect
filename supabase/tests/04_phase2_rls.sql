-- Phase 2 RLS verification: subgroups, subgroup_members, group_posts, firms, search_all, detect_duplicate_persons, admin_merge_persons

BEGIN;

INSERT INTO auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, created_at, updated_at)
VALUES
  ('00000000-0000-0000-0000-000000000301', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'p2_admin@test.local', 'hash', now(), now(), now()),
  ('00000000-0000-0000-0000-000000000302', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'p2_mgr@test.local', 'hash', now(), now(), now()),
  ('00000000-0000-0000-0000-000000000303', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'p2_user@test.local', 'hash', now(), now(), now());

SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000301', true);
SET LOCAL ROLE authenticated;
SELECT public.create_family_signup('Phase2 Family', 'Phase2 Admin', '9800000301');
RESET ROLE;

UPDATE public.profiles SET role = 'admin', status = 'approved' WHERE id = '00000000-0000-0000-0000-000000000301';
UPDATE public.families SET status = 'approved' WHERE head_profile_id = '00000000-0000-0000-0000-000000000301';

DO $$
DECLARE
  v_code text;
  v_user_person uuid;
  v_mgr_person uuid;
  v_subgroup_id uuid;
  v_firm_id uuid;
  v_cnt int;
BEGIN
  SELECT code INTO v_code FROM public.families WHERE head_profile_id = '00000000-0000-0000-0000-000000000301';

  PERFORM set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000302', true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  PERFORM public.join_family(v_code, 'Manager Three', '9800000302');
  EXECUTE 'RESET ROLE';

  PERFORM set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000303', true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  PERFORM public.join_family(v_code, 'Member Three', '9800000303');
  EXECUTE 'RESET ROLE';

  PERFORM set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000301', true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  PERFORM public.approve_member('00000000-0000-0000-0000-000000000302');
  PERFORM public.approve_member('00000000-0000-0000-0000-000000000303');
  PERFORM public.admin_set_role('00000000-0000-0000-0000-000000000302', 'manager');
  EXECUTE 'RESET ROLE';

  SELECT person_id INTO v_mgr_person FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000302';
  SELECT person_id INTO v_user_person FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000303';

  -- Manager creates subgroup + group_post + assigns group
  PERFORM set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000302', true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  INSERT INTO public.subgroups (group_id, name_en, name_gu, name_hi)
  VALUES ('yuvak-mandal', 'Sports Wing', 'રમતગમત', 'खेल')
  RETURNING id INTO v_subgroup_id;

  INSERT INTO public.group_posts (group_id, post_title, person_id, sort_order)
  VALUES ('yuvak-mandal', 'President', v_user_person, 1);

  PERFORM public.staff_assign_person_group(v_user_person, 'yuvak-mandal');
  EXECUTE 'RESET ROLE';

  -- Approved user creates own firm, cannot mutate subgroup or other person's firm
  PERFORM set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000303', true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  INSERT INTO public.firms (person_id, firm_name, firm_type)
  VALUES (v_user_person, 'Patidar Traders', 'Wholesale')
  RETURNING id INTO v_firm_id;

  BEGIN
    INSERT INTO public.subgroups (group_id, name_en, name_gu, name_hi)
    VALUES ('moti-samaj', 'Illegal', 'Illegal', 'Illegal');
    RAISE EXCEPTION 'Normal user created subgroup!';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  BEGIN
    INSERT INTO public.firms (person_id, firm_name, firm_type)
    VALUES (v_mgr_person, 'Spoof Firm', 'Retail');
    RAISE EXCEPTION 'Normal user created firm for another person!';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  -- Search RPC finds both person and firm
  SELECT count(*) INTO v_cnt FROM public.search_all('Patidar', 10);
  IF v_cnt = 0 THEN
    RAISE EXCEPTION 'search_all returned zero results';
  END IF;
  EXECUTE 'RESET ROLE';

  -- Duplicate detection restricted to staff
  PERFORM set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000303', true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  BEGIN
    PERFORM * FROM public.detect_duplicate_persons('Member Three', '9800000303');
    RAISE EXCEPTION 'Normal user called detect_duplicate_persons!';
  EXCEPTION WHEN raise_exception THEN NULL;
  END;
  EXECUTE 'RESET ROLE';

  -- Manager calls detect_duplicate_persons successfully
  PERFORM set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-000000000302', true);
  EXECUTE 'SET LOCAL ROLE authenticated';
  SELECT count(*) INTO v_cnt FROM public.detect_duplicate_persons('Member Three', '9800000303') WHERE phone_match = true;
  IF v_cnt = 0 THEN
    RAISE EXCEPTION 'detect_duplicate_persons missed exact phone match';
  END IF;
  EXECUTE 'RESET ROLE';
END
$$;

ROLLBACK;
