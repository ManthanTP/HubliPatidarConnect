-- Live Postgres RLS & table grants verification against the project allowlist.
-- Run against local Supabase or CI Postgres via `npm run test:rls`.

DO $$
DECLARE
  v_table record;
  v_grant record;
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
    -- Every public table must have RLS enabled
    IF NOT v_table.relrowsecurity THEN
      RAISE EXCEPTION 'Table public.% does not have RLS enabled', v_table.tablename;
    END IF;

    -- Define explicit allowlist per table
    CASE v_table.tablename
      WHEN 'health_check' THEN
        v_allowed_anon := ARRAY['SELECT'];
        v_allowed_auth := ARRAY['SELECT'];
      ELSE
        RAISE EXCEPTION 'Table public.% is not in the grants allowlist (supabase/tests/01_grants_and_rls.sql)', v_table.tablename;
    END CASE;

    -- Fail if table has zero grants for API roles
    SELECT count(*)
    INTO v_grant_count
    FROM information_schema.role_table_grants g
    WHERE g.table_schema = 'public'
      AND g.table_name = v_table.tablename
      AND g.grantee IN ('anon', 'authenticated');

    IF v_grant_count = 0 THEN
      RAISE EXCEPTION 'Table public.% has no grants for anon or authenticated', v_table.tablename;
    END IF;

    -- Collect actual grants for anon and authenticated
    SELECT COALESCE(array_agg(g.privilege_type::text ORDER BY g.privilege_type), ARRAY[]::text[])
    INTO v_actual_anon
    FROM information_schema.role_table_grants g
    WHERE g.table_schema = 'public'
      AND g.table_name = v_table.tablename
      AND g.grantee = 'anon';

    SELECT COALESCE(array_agg(g.privilege_type::text ORDER BY g.privilege_type), ARRAY[]::text[])
    INTO v_actual_auth
    FROM information_schema.role_table_grants g
    WHERE g.table_schema = 'public'
      AND g.table_name = v_table.tablename
      AND g.grantee = 'authenticated';

    -- Check for unexpected anon grants
    FOR v_grant IN
      SELECT unnest(v_actual_anon) AS priv
      EXCEPT
      SELECT unnest(v_allowed_anon) AS priv
    LOOP
      RAISE EXCEPTION 'Unexpected anon grant % on public.%', v_grant.priv, v_table.tablename;
    END LOOP;

    -- Check for missing expected anon grants
    FOR v_grant IN
      SELECT unnest(v_allowed_anon) AS priv
      EXCEPT
      SELECT unnest(v_actual_anon) AS priv
    LOOP
      RAISE EXCEPTION 'Missing expected anon grant % on public.%', v_grant.priv, v_table.tablename;
    END LOOP;

    -- Check for unexpected authenticated grants
    FOR v_grant IN
      SELECT unnest(v_actual_auth) AS priv
      EXCEPT
      SELECT unnest(v_allowed_auth) AS priv
    LOOP
      RAISE EXCEPTION 'Unexpected authenticated grant % on public.%', v_grant.priv, v_table.tablename;
    END LOOP;

    -- Check for missing expected authenticated grants
    FOR v_grant IN
      SELECT unnest(v_allowed_auth) AS priv
      EXCEPT
      SELECT unnest(v_actual_auth) AS priv
    LOOP
      RAISE EXCEPTION 'Missing expected authenticated grant % on public.%', v_grant.priv, v_table.tablename;
    END LOOP;
  END LOOP;
END
$$;

-- 3. Runtime RLS & privilege check as anon on health_check
BEGIN;
SET LOCAL ROLE anon;

DO $$
DECLARE
  v_status text;
BEGIN
  SELECT status INTO v_status FROM public.health_check LIMIT 1;
  IF v_status IS DISTINCT FROM 'ok' THEN
    RAISE EXCEPTION 'Expected anon to read health_check status=ok, got %', v_status;
  END IF;

  BEGIN
    INSERT INTO public.health_check (id, status) VALUES (999, 'bad');
    RAISE EXCEPTION 'Expected anon INSERT on health_check to fail';
  EXCEPTION
    WHEN insufficient_privilege THEN
      NULL;
  END;
END
$$;

ROLLBACK;
