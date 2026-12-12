-- Phase 2 Migration: Subgroups, Office Bearers, Firms, Storage Buckets, Trigram Search, Duplicate Detection & Merge

-- 1. Tables
CREATE TABLE IF NOT EXISTS public.subgroups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id text NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  name_en text NOT NULL,
  name_gu text NOT NULL,
  name_hi text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.subgroup_members (
  subgroup_id uuid NOT NULL REFERENCES public.subgroups(id) ON DELETE CASCADE,
  person_id uuid NOT NULL REFERENCES public.persons(id) ON DELETE CASCADE,
  role_title text,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (subgroup_id, person_id)
);

CREATE TABLE IF NOT EXISTS public.group_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id text NOT NULL REFERENCES public.groups(id) ON DELETE CASCADE,
  subgroup_id uuid REFERENCES public.subgroups(id) ON DELETE CASCADE,
  post_title text NOT NULL,
  person_id uuid NOT NULL REFERENCES public.persons(id) ON DELETE CASCADE,
  sort_order integer NOT NULL DEFAULT 0,
  term_start date,
  term_end date,
  is_public boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.firms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id uuid NOT NULL REFERENCES public.persons(id) ON DELETE CASCADE,
  firm_name text NOT NULL,
  firm_type text NOT NULL,
  address text,
  phone text,
  logo_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Indexes (including pg_trgm GIN for search & duplicate detection)
CREATE INDEX IF NOT EXISTS idx_subgroups_group_id ON public.subgroups(group_id);
CREATE INDEX IF NOT EXISTS idx_subgroup_members_person_id ON public.subgroup_members(person_id);
CREATE INDEX IF NOT EXISTS idx_group_posts_group_id ON public.group_posts(group_id);
CREATE INDEX IF NOT EXISTS idx_group_posts_sort_order ON public.group_posts(sort_order);
CREATE INDEX IF NOT EXISTS idx_firms_person_id ON public.firms(person_id);
CREATE INDEX IF NOT EXISTS idx_firms_firm_type ON public.firms(firm_type);
CREATE INDEX IF NOT EXISTS idx_persons_blood_donor ON public.persons(is_blood_donor, blood_group);
CREATE INDEX IF NOT EXISTS idx_persons_area ON public.persons(area);
CREATE INDEX IF NOT EXISTS idx_persons_full_name_local_trgm ON public.persons USING gin (full_name_local extensions.gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_firms_firm_name_trgm ON public.firms USING gin (firm_name extensions.gin_trgm_ops);

-- 3. Storage buckets & policies (avatars + firm-logos)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('avatars', 'avatars', true, 102400, ARRAY['image/webp', 'image/jpeg', 'image/png']),
  ('firm-logos', 'firm-logos', true, 153600, ARRAY['image/webp', 'image/jpeg', 'image/png'])
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "avatars_public_read" ON storage.objects;
CREATE POLICY "avatars_public_read"
  ON storage.objects FOR SELECT TO public
  USING (bucket_id IN ('avatars', 'firm-logos'));

DROP POLICY IF EXISTS "avatars_own_insert" ON storage.objects;
CREATE POLICY "avatars_own_insert"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id IN ('avatars', 'firm-logos')
    AND public.is_approved()
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "avatars_own_update" ON storage.objects;
CREATE POLICY "avatars_own_update"
  ON storage.objects FOR UPDATE TO authenticated
  USING (
    bucket_id IN ('avatars', 'firm-logos')
    AND public.is_approved()
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "avatars_own_delete" ON storage.objects;
CREATE POLICY "avatars_own_delete"
  ON storage.objects FOR DELETE TO authenticated
  USING (
    bucket_id IN ('avatars', 'firm-logos')
    AND public.is_approved()
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- 4. RLS & Policies
ALTER TABLE public.subgroups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subgroup_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.group_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.firms ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "subgroups_read" ON public.subgroups;
CREATE POLICY "subgroups_read"
  ON public.subgroups FOR SELECT TO authenticated
  USING (public.is_approved());

DROP POLICY IF EXISTS "subgroups_staff_write" ON public.subgroups;
CREATE POLICY "subgroups_staff_write"
  ON public.subgroups FOR ALL TO authenticated
  USING (public.is_manager_or_admin())
  WITH CHECK (public.is_manager_or_admin());

DROP POLICY IF EXISTS "subgroup_members_read" ON public.subgroup_members;
CREATE POLICY "subgroup_members_read"
  ON public.subgroup_members FOR SELECT TO authenticated
  USING (public.is_approved());

DROP POLICY IF EXISTS "subgroup_members_staff_write" ON public.subgroup_members;
CREATE POLICY "subgroup_members_staff_write"
  ON public.subgroup_members FOR ALL TO authenticated
  USING (public.is_manager_or_admin())
  WITH CHECK (public.is_manager_or_admin());

DROP POLICY IF EXISTS "group_posts_read" ON public.group_posts;
CREATE POLICY "group_posts_read"
  ON public.group_posts FOR SELECT TO authenticated
  USING (public.is_approved());

DROP POLICY IF EXISTS "group_posts_staff_write" ON public.group_posts;
CREATE POLICY "group_posts_staff_write"
  ON public.group_posts FOR ALL TO authenticated
  USING (public.is_manager_or_admin())
  WITH CHECK (public.is_manager_or_admin());

DROP POLICY IF EXISTS "firms_read" ON public.firms;
CREATE POLICY "firms_read"
  ON public.firms FOR SELECT TO authenticated
  USING (public.is_approved());

DROP POLICY IF EXISTS "firms_member_write" ON public.firms;
CREATE POLICY "firms_member_write"
  ON public.firms FOR ALL TO authenticated
  USING (
    public.is_manager_or_admin()
    OR (
      public.is_approved()
      AND person_id IN (
        SELECT id FROM public.persons
        WHERE claimed_profile_id = auth.uid()
           OR (family_id = public.my_family_id() AND public.is_my_family_head())
      )
    )
  )
  WITH CHECK (
    public.is_manager_or_admin()
    OR (
      public.is_approved()
      AND person_id IN (
        SELECT id FROM public.persons
        WHERE claimed_profile_id = auth.uid()
           OR (family_id = public.my_family_id() AND public.is_my_family_head())
      )
    )
  );

-- Allow approved members to update own non-sensitive profile attributes on persons & person_contacts
DROP POLICY IF EXISTS "persons_own_update" ON public.persons;
CREATE POLICY "persons_own_update"
  ON public.persons FOR UPDATE TO authenticated
  USING (
    public.is_manager_or_admin()
    OR (public.is_approved() AND claimed_profile_id = auth.uid())
  )
  WITH CHECK (
    public.is_manager_or_admin()
    OR (public.is_approved() AND claimed_profile_id = auth.uid())
  );

DROP POLICY IF EXISTS "person_contacts_own_update" ON public.person_contacts;
CREATE POLICY "person_contacts_own_update"
  ON public.person_contacts FOR UPDATE TO authenticated
  USING (
    public.is_manager_or_admin()
    OR (
      public.is_approved()
      AND person_id IN (SELECT id FROM public.persons WHERE claimed_profile_id = auth.uid())
    )
  )
  WITH CHECK (
    public.is_manager_or_admin()
    OR (
      public.is_approved()
      AND person_id IN (SELECT id FROM public.persons WHERE claimed_profile_id = auth.uid())
    )
  );

-- 5. Triggers (updated_at + audit_log)
DROP TRIGGER IF EXISTS trg_touch_firms ON public.firms;
CREATE TRIGGER trg_touch_firms
  BEFORE UPDATE ON public.firms FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_audit_subgroups ON public.subgroups;
CREATE TRIGGER trg_audit_subgroups
  AFTER INSERT OR UPDATE OR DELETE ON public.subgroups FOR EACH ROW EXECUTE FUNCTION public.audit_table_changes();

DROP TRIGGER IF EXISTS trg_audit_group_posts ON public.group_posts;
CREATE TRIGGER trg_audit_group_posts
  AFTER INSERT OR UPDATE OR DELETE ON public.group_posts FOR EACH ROW EXECUTE FUNCTION public.audit_table_changes();

DROP TRIGGER IF EXISTS trg_audit_firms ON public.firms;
CREATE TRIGGER trg_audit_firms
  AFTER INSERT OR UPDATE OR DELETE ON public.firms FOR EACH ROW EXECUTE FUNCTION public.audit_table_changes();

-- 6. RPCs: Group Assignment, Global Search (en/gu/hi), Duplicate Detection, Admin Merge
CREATE OR REPLACE FUNCTION public.staff_assign_person_group(p_person_id uuid, p_group_id text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF NOT public.is_manager_or_admin() THEN
    RAISE EXCEPTION 'Only managers or admins can assign member groups';
  END IF;

  IF p_group_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.groups WHERE id = p_group_id) THEN
    RAISE EXCEPTION 'Invalid fixed group';
  END IF;

  UPDATE public.persons
  SET group_id = p_group_id
  WHERE id = p_person_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Person not found';
  END IF;

  RETURN jsonb_build_object('person_id', p_person_id, 'group_id', p_group_id);
END;
$$;

CREATE OR REPLACE FUNCTION public.search_all(p_query text, p_limit integer DEFAULT 20)
RETURNS TABLE (
  entity_type text,
  entity_id text,
  title text,
  subtitle text,
  meta text,
  score real
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_q text := trim(COALESCE(p_query, ''));
  v_lim integer := GREATEST(1, LEAST(COALESCE(p_limit, 20), 50));
BEGIN
  IF NOT public.is_approved() THEN
    RAISE EXCEPTION 'Approved membership required';
  END IF;

  IF length(v_q) < 1 THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT * FROM (
    SELECT
      'person'::text AS entity_type,
      p.id::text AS entity_id,
      p.full_name AS title,
      COALESCE(p.full_name_local, p.area, '') AS subtitle,
      COALESCE(p.group_id, '') AS meta,
      GREATEST(
        extensions.similarity(p.full_name, v_q),
        extensions.similarity(COALESCE(p.full_name_local, ''), v_q),
        CASE WHEN p.full_name ILIKE '%' || v_q || '%' OR COALESCE(p.full_name_local, '') ILIKE '%' || v_q || '%' THEN 0.8 ELSE 0 END
      )::real AS score
    FROM public.persons p
    JOIN public.families f ON f.id = p.family_id
    WHERE f.status = 'approved'
      AND (
        p.full_name ILIKE '%' || v_q || '%'
        OR COALESCE(p.full_name_local, '') ILIKE '%' || v_q || '%'
        OR extensions.similarity(p.full_name, v_q) > 0.25
        OR extensions.similarity(COALESCE(p.full_name_local, ''), v_q) > 0.25
      )

    UNION ALL

    SELECT
      'firm'::text AS entity_type,
      fm.id::text AS entity_id,
      fm.firm_name AS title,
      fm.firm_type AS subtitle,
      fm.person_id::text AS meta,
      GREATEST(
        extensions.similarity(fm.firm_name, v_q),
        CASE WHEN fm.firm_name ILIKE '%' || v_q || '%' THEN 0.8 ELSE 0 END
      )::real AS score
    FROM public.firms fm
    WHERE fm.firm_name ILIKE '%' || v_q || '%'
       OR fm.firm_type ILIKE '%' || v_q || '%'
       OR extensions.similarity(fm.firm_name, v_q) > 0.25

    UNION ALL

    SELECT
      'group'::text AS entity_type,
      g.id::text AS entity_id,
      g.name_en AS title,
      g.name_gu || ' / ' || g.name_hi AS subtitle,
      g.id AS meta,
      0.9::real AS score
    FROM public.groups g
    WHERE g.name_en ILIKE '%' || v_q || '%'
       OR g.name_gu ILIKE '%' || v_q || '%'
       OR g.name_hi ILIKE '%' || v_q || '%'
  ) combined
  ORDER BY combined.score DESC, combined.title ASC
  LIMIT v_lim;
END;
$$;

CREATE OR REPLACE FUNCTION public.detect_duplicate_persons(
  p_full_name text,
  p_phone text DEFAULT NULL
)
RETURNS TABLE (
  person_id uuid,
  full_name text,
  family_id uuid,
  phone_match boolean,
  name_similarity real
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_norm_phone text := public.normalize_phone(p_phone);
  v_name text := trim(COALESCE(p_full_name, ''));
BEGIN
  IF NOT public.is_manager_or_admin() THEN
    RAISE EXCEPTION 'Staff permission required';
  END IF;

  RETURN QUERY
  SELECT
    p.id AS person_id,
    p.full_name,
    p.family_id,
    (v_norm_phone IS NOT NULL AND pc.phone = v_norm_phone) AS phone_match,
    extensions.similarity(p.full_name, v_name)::real AS name_similarity
  FROM public.persons p
  LEFT JOIN public.person_contacts pc ON pc.person_id = p.id
  WHERE (v_norm_phone IS NOT NULL AND pc.phone = v_norm_phone)
     OR (length(v_name) >= 2 AND extensions.similarity(p.full_name, v_name) >= 0.4)
  ORDER BY phone_match DESC, name_similarity DESC
  LIMIT 15;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_merge_persons(
  p_source_person_id uuid,
  p_target_person_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_caller uuid := auth.uid();
  v_source public.persons%ROWTYPE;
  v_target public.persons%ROWTYPE;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only approved admins can merge persons';
  END IF;

  IF p_source_person_id = p_target_person_id THEN
    RAISE EXCEPTION 'Source and target person must be different';
  END IF;

  SELECT * INTO v_source FROM public.persons WHERE id = p_source_person_id;
  SELECT * INTO v_target FROM public.persons WHERE id = p_target_person_id;
  IF v_source.id IS NULL OR v_target.id IS NULL THEN
    RAISE EXCEPTION 'Person not found';
  END IF;

  UPDATE public.firms SET person_id = p_target_person_id WHERE person_id = p_source_person_id;
  UPDATE public.group_posts SET person_id = p_target_person_id WHERE person_id = p_source_person_id;

  INSERT INTO public.subgroup_members (subgroup_id, person_id, role_title)
  SELECT subgroup_id, p_target_person_id, role_title
  FROM public.subgroup_members
  WHERE person_id = p_source_person_id
  ON CONFLICT (subgroup_id, person_id) DO NOTHING;

  DELETE FROM public.subgroup_members WHERE person_id = p_source_person_id;

  UPDATE public.persons SET father_id = p_target_person_id WHERE father_id = p_source_person_id;
  UPDATE public.persons SET mother_id = p_target_person_id WHERE mother_id = p_source_person_id;
  UPDATE public.persons SET spouse_id = p_target_person_id WHERE spouse_id = p_source_person_id;

  IF v_target.claimed_profile_id IS NULL AND v_source.claimed_profile_id IS NOT NULL THEN
    PERFORM set_config('app.bypass_profile_guard', 'on', true);
    UPDATE public.profiles SET person_id = p_target_person_id WHERE id = v_source.claimed_profile_id;
    UPDATE public.persons SET claimed_profile_id = v_source.claimed_profile_id WHERE id = p_target_person_id;
  END IF;

  DELETE FROM public.persons WHERE id = p_source_person_id;

  INSERT INTO public.audit_log (actor_id, action, entity, entity_id, before, after)
  VALUES (
    v_caller,
    'admin_merge_persons',
    'persons',
    p_target_person_id::text,
    jsonb_build_object('merged_from', p_source_person_id),
    jsonb_build_object('merged_into', p_target_person_id)
  );

  RETURN jsonb_build_object('merged_from', p_source_person_id, 'merged_into', p_target_person_id);
END;
$$;

-- 7. Explicit GRANTs & REVOKEs
REVOKE ALL ON TABLE public.subgroups FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.subgroups TO authenticated;

REVOKE ALL ON TABLE public.subgroup_members FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.subgroup_members TO authenticated;

REVOKE ALL ON TABLE public.group_posts FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.group_posts TO authenticated;

REVOKE ALL ON TABLE public.firms FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.firms TO authenticated;

-- Column-restricted UPDATE on persons & person_contacts for own profile editing
GRANT UPDATE (full_name_local, photo_url, area, blood_group, is_blood_donor, occupation) ON TABLE public.persons TO authenticated;
GRANT UPDATE (hide_phone, email) ON TABLE public.person_contacts TO authenticated;

REVOKE ALL ON FUNCTION public.staff_assign_person_group(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.staff_assign_person_group(uuid, text) TO authenticated;

REVOKE ALL ON FUNCTION public.search_all(text, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.search_all(text, integer) TO authenticated;

REVOKE ALL ON FUNCTION public.detect_duplicate_persons(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.detect_duplicate_persons(text, text) TO authenticated;

REVOKE ALL ON FUNCTION public.admin_merge_persons(uuid, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_merge_persons(uuid, uuid) TO authenticated;
