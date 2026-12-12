-- Live Postgres RLS, table grants, and SECURITY DEFINER function privilege allowlist check.
-- Fails if any public table lacks RLS, has no grants, or grants unexpected privileges to anon/authenticated.

DO $$
DECLARE
  v_table record;
  v_grant record;
  v_fn record;
  v_allowed_anon text[];
  v_allowed_auth text[];
  v_actual_anon text[];
  v_actual_auth text[];
  v_grant_count int;
BEGIN
  -- 1. Verify schema usage for API roles
  IF NOT has_schema_privilege('anon', 'public', 'USAGE') THEN
    RAISE EXCEPTION 'Schema public missing USAGE privilege for anon';
  END IF;
  IF NOT has_schema_privilege('authenticated', 'public', 'USAGE') THEN
    RAISE EXCEPTION 'Schema public missing USAGE privilege for authenticated';
  END IF;

  -- 2. Check every table in public schema
  FOR v_table IN
    SELECT t.tablename, c.relrowsecurity
    FROM pg_tables t
    JOIN pg_class c ON c.relname = t.tablename
    JOIN pg_namespace n ON n.oid = c.relnamespace AND n.nspname = t.schemaname
    WHERE t.schemaname = 'public'
    ORDER BY t.tablename
  LOOP
    IF NOT v_table.relrowsecurity THEN
      RAISE EXCEPTION 'Table public.% does not have RLS enabled', v_table.tablename;
    END IF;

    CASE v_table.tablename
      WHEN 'health_check' THEN
        v_allowed_anon := ARRAY['SELECT'];
        v_allowed_auth := ARRAY['SELECT'];
      WHEN 'app_settings' THEN
        v_allowed_anon := ARRAY['SELECT'];
        v_allowed_auth := ARRAY['DELETE', 'INSERT', 'SELECT', 'UPDATE'];
      WHEN 'audit_log' THEN
        v_allowed_anon := ARRAY[]::text[];
        v_allowed_auth := ARRAY['SELECT'];
      WHEN 'device_tokens' THEN
        v_allowed_anon := ARRAY[]::text[];
        v_allowed_auth := ARRAY['DELETE', 'INSERT', 'SELECT', 'UPDATE'];
      WHEN 'families' THEN
        v_allowed_anon := ARRAY[]::text[];
        v_allowed_auth := ARRAY['SELECT'];
      WHEN 'groups' THEN
        v_allowed_anon := ARRAY[]::text[];
        v_allowed_auth := ARRAY['SELECT'];
      WHEN 'person_contacts' THEN
        v_allowed_anon := ARRAY[]::text[];
        v_allowed_auth := ARRAY['SELECT', 'UPDATE'];
      WHEN 'person_private' THEN
        v_allowed_anon := ARRAY[]::text[];
        v_allowed_auth := ARRAY['SELECT', 'UPDATE'];
      WHEN 'persons' THEN
        v_allowed_anon := ARRAY[]::text[];
        v_allowed_auth := ARRAY['SELECT', 'UPDATE'];
      WHEN 'profiles' THEN
        v_allowed_anon := ARRAY[]::text[];
        v_allowed_auth := ARRAY['SELECT', 'UPDATE'];
      WHEN 'staff_invites' THEN
        v_allowed_anon := ARRAY[]::text[];
        v_allowed_auth := ARRAY['SELECT'];
      WHEN 'firms' THEN
        v_allowed_anon := ARRAY[]::text[];
        v_allowed_auth := ARRAY['DELETE', 'INSERT', 'SELECT', 'UPDATE'];
      WHEN 'group_posts' THEN
        v_allowed_anon := ARRAY[]::text[];
        v_allowed_auth := ARRAY['DELETE', 'INSERT', 'SELECT', 'UPDATE'];
      WHEN 'subgroup_members' THEN
        v_allowed_anon := ARRAY[]::text[];
        v_allowed_auth := ARRAY['DELETE', 'INSERT', 'SELECT', 'UPDATE'];
      WHEN 'subgroups' THEN
        v_allowed_anon := ARRAY[]::text[];
        v_allowed_auth := ARRAY['DELETE', 'INSERT', 'SELECT', 'UPDATE'];
      WHEN 'family_edit_requests' THEN
        v_allowed_anon := ARRAY[]::text[];
        v_allowed_auth := ARRAY['INSERT', 'SELECT', 'UPDATE'];
      WHEN 'events' THEN
        v_allowed_anon := ARRAY['SELECT'];
        v_allowed_auth := ARRAY['DELETE', 'INSERT', 'SELECT', 'UPDATE'];
      WHEN 'event_photos' THEN
        v_allowed_anon := ARRAY['SELECT'];
        v_allowed_auth := ARRAY['DELETE', 'INSERT', 'SELECT', 'UPDATE'];
      WHEN 'pages' THEN
        v_allowed_anon := ARRAY['SELECT'];
        v_allowed_auth := ARRAY['DELETE', 'INSERT', 'SELECT', 'UPDATE'];
      WHEN 'wadi_dates' THEN
        v_allowed_anon := ARRAY[]::text[];
        v_allowed_auth := ARRAY['DELETE', 'INSERT', 'SELECT', 'UPDATE'];
      WHEN 'notices' THEN
        v_allowed_anon := ARRAY[]::text[];
        v_allowed_auth := ARRAY['DELETE', 'INSERT', 'SELECT', 'UPDATE'];
      WHEN 'notice_reads' THEN
        v_allowed_anon := ARRAY[]::text[];
        v_allowed_auth := ARRAY['DELETE', 'INSERT', 'SELECT'];
      WHEN 'banners' THEN
        v_allowed_anon := ARRAY[]::text[];
        v_allowed_auth := ARRAY['DELETE', 'INSERT', 'SELECT', 'UPDATE'];
      WHEN 'quick_links' THEN
        v_allowed_anon := ARRAY[]::text[];
        v_allowed_auth := ARRAY['DELETE', 'INSERT', 'SELECT', 'UPDATE'];
      WHEN 'complaints' THEN
        v_allowed_anon := ARRAY[]::text[];
        v_allowed_auth := ARRAY['INSERT', 'SELECT'];
      WHEN 'board_posts' THEN
        v_allowed_anon := ARRAY[]::text[];
        v_allowed_auth := ARRAY['DELETE', 'INSERT', 'SELECT', 'UPDATE'];
      WHEN 'emergency_contacts' THEN
        v_allowed_anon := ARRAY[]::text[];
        v_allowed_auth := ARRAY['DELETE', 'INSERT', 'SELECT', 'UPDATE'];
      WHEN 'event_reminders' THEN
        v_allowed_anon := ARRAY[]::text[];
        v_allowed_auth := ARRAY['SELECT'];
      WHEN 'import_jobs' THEN
        v_allowed_anon := ARRAY[]::text[];
        v_allowed_auth := ARRAY['SELECT'];
      ELSE
        RAISE EXCEPTION 'Table public.% is not in the grants allowlist (supabase/tests/01_grants_and_rls.sql)', v_table.tablename;
    END CASE;

    SELECT count(*)
    INTO v_grant_count
    FROM information_schema.role_table_grants g
    WHERE g.table_schema = 'public'
      AND g.table_name = v_table.tablename
      AND g.grantee IN ('anon', 'authenticated');

    IF v_grant_count = 0 THEN
      RAISE EXCEPTION 'Table public.% has no grants for anon or authenticated', v_table.tablename;
    END IF;

    SELECT COALESCE(array_agg(DISTINCT g.privilege_type::text ORDER BY g.privilege_type::text), ARRAY[]::text[])
    INTO v_actual_anon
    FROM information_schema.role_table_grants g
    WHERE g.table_schema = 'public'
      AND g.table_name = v_table.tablename
      AND g.grantee = 'anon';

    -- Include column-level UPDATE privileges on profiles via column_privileges
    SELECT COALESCE(
      array_agg(DISTINCT priv ORDER BY priv),
      ARRAY[]::text[]
    )
    INTO v_actual_auth
    FROM (
      SELECT g.privilege_type::text AS priv
      FROM information_schema.role_table_grants g
      WHERE g.table_schema = 'public'
        AND g.table_name = v_table.tablename
        AND g.grantee = 'authenticated'
      UNION
      SELECT c.privilege_type::text AS priv
      FROM information_schema.column_privileges c
      WHERE c.table_schema = 'public'
        AND c.table_name = v_table.tablename
        AND c.grantee = 'authenticated'
    ) s;

    FOR v_grant IN
      SELECT unnest(v_actual_anon) AS priv EXCEPT SELECT unnest(v_allowed_anon) AS priv
    LOOP
      RAISE EXCEPTION 'Unexpected anon grant % on public.%', v_grant.priv, v_table.tablename;
    END LOOP;

    FOR v_grant IN
      SELECT unnest(v_allowed_anon) AS priv EXCEPT SELECT unnest(v_actual_anon) AS priv
    LOOP
      RAISE EXCEPTION 'Missing expected anon grant % on public.%', v_grant.priv, v_table.tablename;
    END LOOP;

    FOR v_grant IN
      SELECT unnest(v_actual_auth) AS priv EXCEPT SELECT unnest(v_allowed_auth) AS priv
    LOOP
      RAISE EXCEPTION 'Unexpected authenticated grant % on public.%', v_grant.priv, v_table.tablename;
    END LOOP;

    FOR v_grant IN
      SELECT unnest(v_allowed_auth) AS priv EXCEPT SELECT unnest(v_actual_auth) AS priv
    LOOP
      RAISE EXCEPTION 'Missing expected authenticated grant % on public.%', v_grant.priv, v_table.tablename;
    END LOOP;
  END LOOP;

  -- 3. Ensure profiles UPDATE is restricted strictly to safe preference columns
  IF EXISTS (
    SELECT 1
    FROM information_schema.column_privileges
    WHERE table_schema = 'public'
      AND table_name = 'profiles'
      AND grantee = 'authenticated'
      AND privilege_type = 'UPDATE'
      AND column_name IN ('role', 'status', 'family_id', 'person_id', 'is_family_head', 'must_change_password')
  ) THEN
    RAISE EXCEPTION 'Protected column on public.profiles has direct authenticated UPDATE privilege';
  END IF;

  -- 4. Ensure all public SECURITY DEFINER functions revoke PUBLIC and anon EXECUTE
  FOR v_fn IN
    SELECT p.oid, p.proname
    FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public'
      AND p.prosecdef = true
  LOOP
    IF has_function_privilege('anon', v_fn.oid, 'EXECUTE') THEN
      RAISE EXCEPTION 'SECURITY DEFINER function public.% unexpectedly grants EXECUTE to anon', v_fn.proname;
    END IF;
    IF has_function_privilege('public', v_fn.oid, 'EXECUTE') THEN
      RAISE EXCEPTION 'SECURITY DEFINER function public.% unexpectedly grants EXECUTE to PUBLIC', v_fn.proname;
    END IF;
  END LOOP;
END
$$;
