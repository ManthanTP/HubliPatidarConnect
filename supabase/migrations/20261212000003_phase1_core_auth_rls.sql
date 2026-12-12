-- Phase 1 Migration: Core schema, helper SECURITY DEFINER functions, RLS, explicit GRANTs, triggers, and auth RPCs

-- Private schema for internal rate limiting (never exposed to PostgREST API)
CREATE SCHEMA IF NOT EXISTS app_private;
REVOKE ALL ON SCHEMA app_private FROM PUBLIC, anon, authenticated;

CREATE TABLE IF NOT EXISTS app_private.join_rate_limits (
  actor_id uuid PRIMARY KEY,
  attempts integer NOT NULL DEFAULT 0,
  window_started_at timestamptz NOT NULL DEFAULT now()
);

-- 1. Core tables
CREATE TABLE IF NOT EXISTS public.families (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  name text NOT NULL,
  head_profile_id uuid,
  status public.member_status NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.groups (
  id text PRIMARY KEY,
  name_en text NOT NULL,
  name_gu text NOT NULL,
  name_hi text NOT NULL,
  is_fixed boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0
);

INSERT INTO public.groups (id, name_en, name_gu, name_hi, is_fixed, sort_order)
VALUES
  ('moti-samaj', 'Moti Samaj', 'મોટી સમાજ', 'मोटी समाज', true, 1),
  ('mahila-mandal', 'Mahila Mandal', 'મહિલા મંડળ', 'महिला मंडल', true, 2),
  ('yuvak-mandal', 'Yuvak Mandal', 'યુવક મંડળ', 'युवक मंडल', true, 3),
  ('yuvti-mandal', 'Yuvti Mandal', 'યુવતી મંડળ', 'युवती मंडल', true, 4)
ON CONFLICT (id) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.persons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES public.families(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  full_name_local text,
  gender public.gender_type,
  father_id uuid REFERENCES public.persons(id) ON DELETE SET NULL,
  mother_id uuid REFERENCES public.persons(id) ON DELETE SET NULL,
  spouse_id uuid REFERENCES public.persons(id) ON DELETE SET NULL,
  group_id text REFERENCES public.groups(id),
  photo_url text,
  is_alive boolean NOT NULL DEFAULT true,
  area text,
  blood_group text,
  is_blood_donor boolean NOT NULL DEFAULT false,
  occupation text,
  claimed_profile_id uuid UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.person_contacts (
  person_id uuid PRIMARY KEY REFERENCES public.persons(id) ON DELETE CASCADE,
  phone text UNIQUE,
  hide_phone boolean NOT NULL DEFAULT false,
  email text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.person_private (
  person_id uuid PRIMARY KEY REFERENCES public.persons(id) ON DELETE CASCADE,
  dob date,
  anniversary date,
  address text,
  notes text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  person_id uuid UNIQUE REFERENCES public.persons(id) ON DELETE SET NULL,
  family_id uuid REFERENCES public.families(id) ON DELETE SET NULL,
  role public.app_role NOT NULL DEFAULT 'user',
  status public.member_status NOT NULL DEFAULT 'pending',
  is_family_head boolean NOT NULL DEFAULT false,
  language public.app_language NOT NULL DEFAULT 'en',
  theme public.app_theme NOT NULL DEFAULT 'system',
  font_scale text NOT NULL DEFAULT 'md',
  tour_seen boolean NOT NULL DEFAULT false,
  must_change_password boolean NOT NULL DEFAULT false,
  haptics_on boolean NOT NULL DEFAULT true,
  reminders_on boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT profiles_font_scale_check CHECK (font_scale IN ('sm', 'md', 'lg', 'xl'))
);

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'families_head_profile_id_fkey'
  ) THEN
    ALTER TABLE public.families
      ADD CONSTRAINT families_head_profile_id_fkey
      FOREIGN KEY (head_profile_id) REFERENCES public.profiles(id) ON DELETE SET NULL;
  END IF;
END
$$;

CREATE TABLE IF NOT EXISTS public.device_tokens (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  token text NOT NULL,
  platform text NOT NULL DEFAULT 'android',
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (profile_id, token)
);

CREATE TABLE IF NOT EXISTS public.app_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  is_public boolean NOT NULL DEFAULT false,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.app_settings (key, value, is_public)
VALUES
  ('min_version', '"0.1.0"'::jsonb, true),
  ('latest_version', '"0.1.0"'::jsonb, true),
  ('apk_url', '""'::jsonb, true),
  ('update_message', '"A newer version of Hubli Patidar Connect is available."'::jsonb, true)
ON CONFLICT (key) DO NOTHING;

CREATE TABLE IF NOT EXISTS public.audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  action text NOT NULL,
  entity text NOT NULL,
  entity_id text,
  before jsonb,
  after jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_persons_family_id ON public.persons(family_id);
CREATE INDEX IF NOT EXISTS idx_persons_group_id ON public.persons(group_id);
CREATE INDEX IF NOT EXISTS idx_profiles_family_id ON public.profiles(family_id);
CREATE INDEX IF NOT EXISTS idx_profiles_status ON public.profiles(status);
CREATE INDEX IF NOT EXISTS idx_audit_log_created_at ON public.audit_log(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_persons_full_name_trgm ON public.persons USING gin (full_name extensions.gin_trgm_ops);

-- 2. Utility & Helper SECURITY DEFINER functions (fixed search_path)
CREATE OR REPLACE FUNCTION public.normalize_phone(p_raw text)
RETURNS text
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public, pg_temp
AS $$
DECLARE
  v_digits text;
BEGIN
  IF p_raw IS NULL THEN
    RETURN NULL;
  END IF;
  v_digits := regexp_replace(p_raw, '\D', '', 'g');
  IF length(v_digits) = 10 THEN
    RETURN '91' || v_digits;
  ELSIF length(v_digits) = 11 AND left(v_digits, 1) = '0' THEN
    RETURN '91' || substr(v_digits, 2);
  ELSIF length(v_digits) >= 10 THEN
    RETURN v_digits;
  END IF;
  RETURN NULL;
END;
$$;

CREATE OR REPLACE FUNCTION public.is_approved()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND status = 'approved'
  );
$$;

CREATE OR REPLACE FUNCTION public.my_role()
RETURNS public.app_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT role
  FROM public.profiles
  WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND status = 'approved'
      AND role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.is_manager_or_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND status = 'approved'
      AND role IN ('manager', 'admin')
  );
$$;

CREATE OR REPLACE FUNCTION public.my_family_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT family_id
  FROM public.profiles
  WHERE id = auth.uid();
$$;

CREATE OR REPLACE FUNCTION public.is_my_family_head()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND status = 'approved'
      AND is_family_head = true
  );
$$;

-- 3. Triggers: updated_at, profile creation on signup, sensitive column guard, audit log
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public, pg_temp
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  INSERT INTO public.profiles (id)
  VALUES (NEW.id)
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

CREATE OR REPLACE FUNCTION public.guard_profile_sensitive_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF current_setting('app.bypass_profile_guard', true) IS DISTINCT FROM 'on'
     AND current_user NOT IN ('postgres', 'supabase_admin', 'service_role') THEN
    IF NEW.role IS DISTINCT FROM OLD.role
       OR NEW.status IS DISTINCT FROM OLD.status
       OR NEW.family_id IS DISTINCT FROM OLD.family_id
       OR NEW.person_id IS DISTINCT FROM OLD.person_id
       OR NEW.is_family_head IS DISTINCT FROM OLD.is_family_head
       OR NEW.must_change_password IS DISTINCT FROM OLD.must_change_password THEN
      RAISE EXCEPTION 'Cannot update protected profile columns directly';
    END IF;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_profile_sensitive_columns ON public.profiles;
CREATE TRIGGER trg_guard_profile_sensitive_columns
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_profile_sensitive_columns();

-- Audit triggers (PRD F34: private field values are never logged — field names only)
CREATE OR REPLACE FUNCTION public.audit_table_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_entity_id text;
  v_before jsonb;
  v_after jsonb;
  v_changed_fields text[];
  v_key text;
BEGIN
  IF TG_OP = 'INSERT' THEN
    v_entity_id := COALESCE(to_jsonb(NEW)->>'id', to_jsonb(NEW)->>'person_id', to_jsonb(NEW)->>'key');
  ELSE
    v_entity_id := COALESCE(to_jsonb(OLD)->>'id', to_jsonb(OLD)->>'person_id', to_jsonb(OLD)->>'key');
  END IF;

  IF TG_TABLE_NAME IN ('person_private', 'person_contacts') THEN
    IF TG_OP = 'UPDATE' THEN
      v_changed_fields := ARRAY[]::text[];
      FOR v_key IN SELECT jsonb_object_keys(to_jsonb(NEW))
      LOOP
        IF v_key NOT IN ('updated_at', 'person_id')
           AND (to_jsonb(NEW)->v_key) IS DISTINCT FROM (to_jsonb(OLD)->v_key) THEN
          v_changed_fields := array_append(v_changed_fields, v_key);
        END IF;
      END LOOP;
      v_before := NULL;
      v_after := jsonb_build_object('changed_fields', v_changed_fields);
    ELSE
      v_before := NULL;
      v_after := jsonb_build_object('event', TG_OP);
    END IF;
  ELSE
    v_before := CASE WHEN TG_OP IN ('UPDATE', 'DELETE') THEN to_jsonb(OLD) ELSE NULL END;
    v_after := CASE WHEN TG_OP IN ('INSERT', 'UPDATE') THEN to_jsonb(NEW) ELSE NULL END;
  END IF;

  INSERT INTO public.audit_log (actor_id, action, entity, entity_id, before, after)
  VALUES (auth.uid(), lower(TG_OP), TG_TABLE_NAME, v_entity_id, v_before, v_after);

  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_families ON public.families;
CREATE TRIGGER trg_audit_families
  AFTER INSERT OR UPDATE OR DELETE ON public.families
  FOR EACH ROW EXECUTE FUNCTION public.audit_table_changes();

DROP TRIGGER IF EXISTS trg_audit_persons ON public.persons;
CREATE TRIGGER trg_audit_persons
  AFTER INSERT OR UPDATE OR DELETE ON public.persons
  FOR EACH ROW EXECUTE FUNCTION public.audit_table_changes();

DROP TRIGGER IF EXISTS trg_audit_profiles ON public.profiles;
CREATE TRIGGER trg_audit_profiles
  AFTER UPDATE OR DELETE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.audit_table_changes();

DROP TRIGGER IF EXISTS trg_audit_person_private ON public.person_private;
CREATE TRIGGER trg_audit_person_private
  AFTER INSERT OR UPDATE OR DELETE ON public.person_private
  FOR EACH ROW EXECUTE FUNCTION public.audit_table_changes();

DROP TRIGGER IF EXISTS trg_audit_person_contacts ON public.person_contacts;
CREATE TRIGGER trg_audit_person_contacts
  AFTER INSERT OR UPDATE OR DELETE ON public.person_contacts
  FOR EACH ROW EXECUTE FUNCTION public.audit_table_changes();

DROP TRIGGER IF EXISTS trg_touch_families ON public.families;
CREATE TRIGGER trg_touch_families
  BEFORE UPDATE ON public.families FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_touch_persons ON public.persons;
CREATE TRIGGER trg_touch_persons
  BEFORE UPDATE ON public.persons FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_touch_person_contacts ON public.person_contacts;
CREATE TRIGGER trg_touch_person_contacts
  BEFORE UPDATE ON public.person_contacts FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_touch_person_private ON public.person_private;
CREATE TRIGGER trg_touch_person_private
  BEFORE UPDATE ON public.person_private FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- 4. Enable RLS on all public tables
ALTER TABLE public.families ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.persons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.person_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.person_private ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.device_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_log ENABLE ROW LEVEL SECURITY;

-- 5. RLS Policies
-- families
DROP POLICY IF EXISTS "families_read_policy" ON public.families;
CREATE POLICY "families_read_policy"
  ON public.families FOR SELECT TO authenticated
  USING (
    (status = 'approved' AND public.is_approved())
    OR id = public.my_family_id()
    OR public.is_manager_or_admin()
  );

-- groups (fixed 4 groups: read-only for authenticated users)
DROP POLICY IF EXISTS "groups_read_policy" ON public.groups;
CREATE POLICY "groups_read_policy"
  ON public.groups FOR SELECT TO authenticated
  USING (true);

-- persons
DROP POLICY IF EXISTS "persons_read_policy" ON public.persons;
CREATE POLICY "persons_read_policy"
  ON public.persons FOR SELECT TO authenticated
  USING (
    (public.is_approved() AND EXISTS (
      SELECT 1 FROM public.families f WHERE f.id = family_id AND f.status = 'approved'
    ))
    OR claimed_profile_id = auth.uid()
    OR family_id = public.my_family_id()
    OR public.is_manager_or_admin()
  );

-- person_contacts (hide_phone enforced in DB)
DROP POLICY IF EXISTS "person_contacts_read_policy" ON public.person_contacts;
CREATE POLICY "person_contacts_read_policy"
  ON public.person_contacts FOR SELECT TO authenticated
  USING (
    public.is_manager_or_admin()
    OR person_id IN (
      SELECT id FROM public.persons
      WHERE claimed_profile_id = auth.uid()
         OR family_id = public.my_family_id()
    )
    OR (
      public.is_approved()
      AND NOT hide_phone
      AND person_id IN (
        SELECT p.id FROM public.persons p
        JOIN public.families f ON f.id = p.family_id
        WHERE f.status = 'approved'
      )
    )
  );

-- person_private (strictly own family, manager, or admin — never other families)
DROP POLICY IF EXISTS "person_private_read_policy" ON public.person_private;
CREATE POLICY "person_private_read_policy"
  ON public.person_private FOR SELECT TO authenticated
  USING (
    (public.is_approved() AND person_id IN (
      SELECT id FROM public.persons WHERE family_id = public.my_family_id()
    ))
    OR public.is_manager_or_admin()
  );

DROP POLICY IF EXISTS "person_private_update_policy" ON public.person_private;
CREATE POLICY "person_private_update_policy"
  ON public.person_private FOR UPDATE TO authenticated
  USING (
    (public.is_approved() AND person_id IN (
      SELECT id FROM public.persons
      WHERE claimed_profile_id = auth.uid()
         OR (family_id = public.my_family_id() AND public.is_my_family_head())
    ))
    OR public.is_admin()
  )
  WITH CHECK (
    (public.is_approved() AND person_id IN (
      SELECT id FROM public.persons
      WHERE claimed_profile_id = auth.uid()
         OR (family_id = public.my_family_id() AND public.is_my_family_head())
    ))
    OR public.is_admin()
  );

-- profiles
DROP POLICY IF EXISTS "profiles_read_policy" ON public.profiles;
CREATE POLICY "profiles_read_policy"
  ON public.profiles FOR SELECT TO authenticated
  USING (
    id = auth.uid()
    OR (public.is_approved() AND public.is_my_family_head() AND family_id = public.my_family_id())
    OR public.is_manager_or_admin()
  );

DROP POLICY IF EXISTS "profiles_update_own_preferences" ON public.profiles;
CREATE POLICY "profiles_update_own_preferences"
  ON public.profiles FOR UPDATE TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- device_tokens
DROP POLICY IF EXISTS "device_tokens_own_select" ON public.device_tokens;
CREATE POLICY "device_tokens_own_select"
  ON public.device_tokens FOR SELECT TO authenticated
  USING (profile_id = auth.uid());

DROP POLICY IF EXISTS "device_tokens_own_insert" ON public.device_tokens;
CREATE POLICY "device_tokens_own_insert"
  ON public.device_tokens FOR INSERT TO authenticated
  WITH CHECK (profile_id = auth.uid() AND public.is_approved());

DROP POLICY IF EXISTS "device_tokens_own_update" ON public.device_tokens;
CREATE POLICY "device_tokens_own_update"
  ON public.device_tokens FOR UPDATE TO authenticated
  USING (profile_id = auth.uid())
  WITH CHECK (profile_id = auth.uid());

DROP POLICY IF EXISTS "device_tokens_own_delete" ON public.device_tokens;
CREATE POLICY "device_tokens_own_delete"
  ON public.device_tokens FOR DELETE TO authenticated
  USING (profile_id = auth.uid());

-- app_settings
DROP POLICY IF EXISTS "app_settings_public_read" ON public.app_settings;
CREATE POLICY "app_settings_public_read"
  ON public.app_settings FOR SELECT TO anon, authenticated
  USING (is_public = true OR public.is_admin());

DROP POLICY IF EXISTS "app_settings_admin_insert" ON public.app_settings;
CREATE POLICY "app_settings_admin_insert"
  ON public.app_settings FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "app_settings_admin_update" ON public.app_settings;
CREATE POLICY "app_settings_admin_update"
  ON public.app_settings FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "app_settings_admin_delete" ON public.app_settings;
CREATE POLICY "app_settings_admin_delete"
  ON public.app_settings FOR DELETE TO authenticated
  USING (public.is_admin());

-- audit_log (append-only, read by admins only)
DROP POLICY IF EXISTS "audit_log_admin_read" ON public.audit_log;
CREATE POLICY "audit_log_admin_read"
  ON public.audit_log FOR SELECT TO authenticated
  USING (public.is_admin());

-- 6. RPCs (SECURITY DEFINER, fixed search_path)
CREATE OR REPLACE FUNCTION public.create_family_signup(
  p_family_name text,
  p_full_name text,
  p_phone text,
  p_email text DEFAULT NULL,
  p_full_name_local text DEFAULT NULL,
  p_gender public.gender_type DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_existing_family uuid;
  v_family_id uuid;
  v_person_id uuid;
  v_code text;
  v_phone text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT family_id INTO v_existing_family FROM public.profiles WHERE id = v_uid;
  IF v_existing_family IS NOT NULL THEN
    RAISE EXCEPTION 'Account is already linked to a family';
  END IF;

  IF length(trim(COALESCE(p_family_name, ''))) < 2 OR length(trim(COALESCE(p_full_name, ''))) < 2 THEN
    RAISE EXCEPTION 'Family name and full name are required';
  END IF;

  v_phone := public.normalize_phone(p_phone);
  IF v_phone IS NULL THEN
    RAISE EXCEPTION 'A valid 10-digit phone number is required';
  END IF;

  -- Generate unique HPC-XXXX code
  LOOP
    v_code := 'HPC-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 4));
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.families WHERE code = v_code);
  END LOOP;

  INSERT INTO public.families (code, name, head_profile_id, status)
  VALUES (v_code, trim(p_family_name), v_uid, 'pending')
  RETURNING id INTO v_family_id;

  INSERT INTO public.persons (family_id, full_name, full_name_local, gender, claimed_profile_id)
  VALUES (v_family_id, trim(p_full_name), NULLIF(trim(COALESCE(p_full_name_local, '')), ''), p_gender, v_uid)
  RETURNING id INTO v_person_id;

  INSERT INTO public.person_contacts (person_id, phone, email)
  VALUES (v_person_id, v_phone, NULLIF(trim(COALESCE(p_email, '')), ''));

  INSERT INTO public.person_private (person_id)
  VALUES (v_person_id);

  PERFORM set_config('app.bypass_profile_guard', 'on', true);
  UPDATE public.profiles
  SET family_id = v_family_id,
      person_id = v_person_id,
      is_family_head = true,
      status = 'pending'
  WHERE id = v_uid;

  INSERT INTO public.audit_log (actor_id, action, entity, entity_id, after)
  VALUES (
    v_uid,
    'create_family_signup',
    'families',
    v_family_id::text,
    jsonb_build_object('code', v_code, 'family_name', trim(p_family_name))
  );

  RETURN jsonb_build_object(
    'family_id', v_family_id,
    'family_code', v_code,
    'person_id', v_person_id,
    'status', 'pending'
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.join_family(
  p_family_code text,
  p_full_name text,
  p_phone text,
  p_email text DEFAULT NULL,
  p_full_name_local text DEFAULT NULL,
  p_gender public.gender_type DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, app_private, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_existing_family uuid;
  v_family public.families%ROWTYPE;
  v_person_id uuid;
  v_phone text;
  v_rate app_private.join_rate_limits%ROWTYPE;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  -- Rate limit: max 5 join attempts per 15 minutes per account
  SELECT * INTO v_rate FROM app_private.join_rate_limits WHERE actor_id = v_uid;
  IF FOUND AND v_rate.window_started_at > now() - interval '15 minutes' AND v_rate.attempts >= 5 THEN
    RAISE EXCEPTION 'Too many attempts. Please wait and try again later.';
  END IF;

  INSERT INTO app_private.join_rate_limits (actor_id, attempts, window_started_at)
  VALUES (v_uid, 1, now())
  ON CONFLICT (actor_id) DO UPDATE
  SET attempts = CASE
        WHEN app_private.join_rate_limits.window_started_at <= now() - interval '15 minutes' THEN 1
        ELSE app_private.join_rate_limits.attempts + 1
      END,
      window_started_at = CASE
        WHEN app_private.join_rate_limits.window_started_at <= now() - interval '15 minutes' THEN now()
        ELSE app_private.join_rate_limits.window_started_at
      END;

  SELECT family_id INTO v_existing_family FROM public.profiles WHERE id = v_uid;
  IF v_existing_family IS NOT NULL THEN
    RAISE EXCEPTION 'Request could not be completed. Please contact an administrator.';
  END IF;

  IF length(trim(COALESCE(p_full_name, ''))) < 2 THEN
    RAISE EXCEPTION 'Full name is required';
  END IF;

  v_phone := public.normalize_phone(p_phone);
  IF v_phone IS NULL THEN
    RAISE EXCEPTION 'A valid 10-digit phone number is required';
  END IF;

  -- Generic lookup failure message so callers cannot enumerate whether a family code exists
  SELECT * INTO v_family
  FROM public.families
  WHERE code = upper(trim(COALESCE(p_family_code, '')))
    AND status IN ('approved', 'pending');

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Request could not be completed. Please verify your details or contact an administrator.';
  END IF;

  INSERT INTO public.persons (family_id, full_name, full_name_local, gender, claimed_profile_id)
  VALUES (v_family.id, trim(p_full_name), NULLIF(trim(COALESCE(p_full_name_local, '')), ''), p_gender, v_uid)
  RETURNING id INTO v_person_id;

  INSERT INTO public.person_contacts (person_id, phone, email)
  VALUES (v_person_id, v_phone, NULLIF(trim(COALESCE(p_email, '')), ''));

  INSERT INTO public.person_private (person_id)
  VALUES (v_person_id);

  PERFORM set_config('app.bypass_profile_guard', 'on', true);
  UPDATE public.profiles
  SET family_id = v_family.id,
      person_id = v_person_id,
      is_family_head = false,
      status = 'pending'
  WHERE id = v_uid;

  INSERT INTO public.audit_log (actor_id, action, entity, entity_id, after)
  VALUES (
    v_uid,
    'join_family_requested',
    'profiles',
    v_uid::text,
    jsonb_build_object('family_id', v_family.id)
  );

  RETURN jsonb_build_object(
    'status', 'pending',
    'person_id', v_person_id
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.approve_member(p_profile_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_caller uuid := auth.uid();
  v_target public.profiles%ROWTYPE;
BEGIN
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_target FROM public.profiles WHERE id = p_profile_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Member profile not found';
  END IF;

  IF NOT public.is_admin() THEN
    IF NOT (
      public.is_my_family_head()
      AND v_target.family_id IS NOT NULL
      AND v_target.family_id = public.my_family_id()
      AND v_target.status = 'pending'
      AND v_target.id <> v_caller
    ) THEN
      RAISE EXCEPTION 'Insufficient permissions to approve this member';
    END IF;
  END IF;

  PERFORM set_config('app.bypass_profile_guard', 'on', true);
  UPDATE public.profiles
  SET status = 'approved'
  WHERE id = p_profile_id;

  IF public.is_admin() AND v_target.family_id IS NOT NULL AND v_target.is_family_head THEN
    UPDATE public.families
    SET status = 'approved'
    WHERE id = v_target.family_id;
  END IF;

  INSERT INTO public.audit_log (actor_id, action, entity, entity_id, after)
  VALUES (
    v_caller,
    'approve_member',
    'profiles',
    p_profile_id::text,
    jsonb_build_object('status', 'approved')
  );

  RETURN jsonb_build_object('profile_id', p_profile_id, 'status', 'approved');
END;
$$;

CREATE OR REPLACE FUNCTION public.reject_member(p_profile_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_caller uuid := auth.uid();
  v_target public.profiles%ROWTYPE;
BEGIN
  IF v_caller IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO v_target FROM public.profiles WHERE id = p_profile_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Member profile not found';
  END IF;

  IF v_target.id = v_caller THEN
    RAISE EXCEPTION 'Cannot reject your own account';
  END IF;

  IF NOT public.is_admin() THEN
    IF NOT (
      public.is_my_family_head()
      AND v_target.family_id IS NOT NULL
      AND v_target.family_id = public.my_family_id()
      AND v_target.status = 'pending'
    ) THEN
      RAISE EXCEPTION 'Insufficient permissions to reject this member';
    END IF;
  END IF;

  PERFORM set_config('app.bypass_profile_guard', 'on', true);
  UPDATE public.profiles
  SET status = 'rejected'
  WHERE id = p_profile_id;

  IF public.is_admin() AND v_target.family_id IS NOT NULL AND v_target.is_family_head THEN
    UPDATE public.families
    SET status = 'rejected'
    WHERE id = v_target.family_id;
  END IF;

  INSERT INTO public.audit_log (actor_id, action, entity, entity_id, after)
  VALUES (
    v_caller,
    'reject_member',
    'profiles',
    p_profile_id::text,
    jsonb_build_object('status', 'rejected')
  );

  RETURN jsonb_build_object('profile_id', p_profile_id, 'status', 'rejected');
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_set_role(p_profile_id uuid, p_role public.app_role)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_caller uuid := auth.uid();
  v_old_role public.app_role;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only approved admins can change roles';
  END IF;

  SELECT role INTO v_old_role FROM public.profiles WHERE id = p_profile_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Profile not found';
  END IF;

  IF p_profile_id = v_caller AND p_role <> 'admin' THEN
    RAISE EXCEPTION 'Admins cannot demote themselves';
  END IF;

  PERFORM set_config('app.bypass_profile_guard', 'on', true);
  UPDATE public.profiles
  SET role = p_role
  WHERE id = p_profile_id;

  INSERT INTO public.audit_log (actor_id, action, entity, entity_id, before, after)
  VALUES (
    v_caller,
    'admin_set_role',
    'profiles',
    p_profile_id::text,
    jsonb_build_object('role', v_old_role),
    jsonb_build_object('role', p_role)
  );

  RETURN jsonb_build_object('profile_id', p_profile_id, 'role', p_role);
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_set_status(p_profile_id uuid, p_status public.member_status)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_caller uuid := auth.uid();
  v_target public.profiles%ROWTYPE;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only approved admins can change account status';
  END IF;

  SELECT * INTO v_target FROM public.profiles WHERE id = p_profile_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Profile not found';
  END IF;

  IF p_profile_id = v_caller AND p_status <> 'approved' THEN
    RAISE EXCEPTION 'Admins cannot suspend or reject their own account';
  END IF;

  PERFORM set_config('app.bypass_profile_guard', 'on', true);
  UPDATE public.profiles
  SET status = p_status
  WHERE id = p_profile_id;

  IF v_target.family_id IS NOT NULL AND v_target.is_family_head AND p_status IN ('approved', 'rejected', 'suspended') THEN
    UPDATE public.families
    SET status = p_status
    WHERE id = v_target.family_id;
  END IF;

  INSERT INTO public.audit_log (actor_id, action, entity, entity_id, before, after)
  VALUES (
    v_caller,
    'admin_set_status',
    'profiles',
    p_profile_id::text,
    jsonb_build_object('status', v_target.status),
    jsonb_build_object('status', p_status)
  );

  RETURN jsonb_build_object('profile_id', p_profile_id, 'status', p_status);
END;
$$;

CREATE OR REPLACE FUNCTION public.complete_password_change()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  PERFORM set_config('app.bypass_profile_guard', 'on', true);
  UPDATE public.profiles
  SET must_change_password = false
  WHERE id = v_uid;

  INSERT INTO public.audit_log (actor_id, action, entity, entity_id, after)
  VALUES (
    v_uid,
    'complete_password_change',
    'profiles',
    v_uid::text,
    jsonb_build_object('must_change_password', false)
  );
END;
$$;

-- 7. Explicit Table & Function GRANTs / REVOKEs (PRE-NOTE 4)
REVOKE ALL ON TABLE public.families FROM anon, authenticated;
GRANT SELECT ON TABLE public.families TO authenticated;

REVOKE ALL ON TABLE public.groups FROM anon, authenticated;
GRANT SELECT ON TABLE public.groups TO authenticated;

REVOKE ALL ON TABLE public.persons FROM anon, authenticated;
GRANT SELECT ON TABLE public.persons TO authenticated;

REVOKE ALL ON TABLE public.person_contacts FROM anon, authenticated;
GRANT SELECT ON TABLE public.person_contacts TO authenticated;

REVOKE ALL ON TABLE public.person_private FROM anon, authenticated;
GRANT SELECT, UPDATE ON TABLE public.person_private TO authenticated;

REVOKE ALL ON TABLE public.profiles FROM anon, authenticated;
GRANT SELECT ON TABLE public.profiles TO authenticated;
GRANT UPDATE (language, theme, font_scale, tour_seen, haptics_on, reminders_on) ON TABLE public.profiles TO authenticated;

REVOKE ALL ON TABLE public.device_tokens FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.device_tokens TO authenticated;

REVOKE ALL ON TABLE public.app_settings FROM anon, authenticated;
GRANT SELECT ON TABLE public.app_settings TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.app_settings TO authenticated;

REVOKE ALL ON TABLE public.audit_log FROM anon, authenticated;
GRANT SELECT ON TABLE public.audit_log TO authenticated;

-- Revoke public EXECUTE on SECURITY DEFINER functions & grant only to needed roles
REVOKE ALL ON FUNCTION public.normalize_phone(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.normalize_phone(text) TO authenticated;

REVOKE ALL ON FUNCTION public.is_approved() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_approved() TO authenticated;

REVOKE ALL ON FUNCTION public.my_role() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.my_role() TO authenticated;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

REVOKE ALL ON FUNCTION public.is_manager_or_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_manager_or_admin() TO authenticated;

REVOKE ALL ON FUNCTION public.my_family_id() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.my_family_id() TO authenticated;

REVOKE ALL ON FUNCTION public.is_my_family_head() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_my_family_head() TO authenticated;

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.guard_profile_sensitive_columns() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.audit_table_changes() FROM PUBLIC;

REVOKE ALL ON FUNCTION public.create_family_signup(text, text, text, text, text, public.gender_type) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_family_signup(text, text, text, text, text, public.gender_type) TO authenticated;

REVOKE ALL ON FUNCTION public.join_family(text, text, text, text, text, public.gender_type) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.join_family(text, text, text, text, text, public.gender_type) TO authenticated;

REVOKE ALL ON FUNCTION public.approve_member(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.approve_member(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.reject_member(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.reject_member(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.admin_set_role(uuid, public.app_role) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_set_role(uuid, public.app_role) TO authenticated;

REVOKE ALL ON FUNCTION public.admin_set_status(uuid, public.member_status) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_set_status(uuid, public.member_status) TO authenticated;

REVOKE ALL ON FUNCTION public.complete_password_change() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.complete_password_change() TO authenticated;
