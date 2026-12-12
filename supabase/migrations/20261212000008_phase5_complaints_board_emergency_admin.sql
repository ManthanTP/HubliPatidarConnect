-- Phase 5: Complaints (anonymous to managers), Lost/Found/Help Board (14d expiry, 3 max),
-- Emergency Contacts, Event Reminders, Bulk Import + Claim-by-Phone, Admin Dashboard Stats, and pg_cron jobs.
-- Migration timestamp: 20261212000008

-- 1. Complaints / Feedback / Suggestions
CREATE TABLE IF NOT EXISTS public.complaints (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type public.complaint_type NOT NULL DEFAULT 'complaint',
  subject text NOT NULL,
  message text NOT NULL,
  is_anonymous boolean NOT NULL DEFAULT false,
  status public.complaint_status NOT NULL DEFAULT 'open',
  manager_reply text,
  replied_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  replied_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_complaints_status_created ON public.complaints (status, created_at DESC);

DROP TRIGGER IF EXISTS trg_complaints_updated_at ON public.complaints;
CREATE TRIGGER trg_complaints_updated_at
  BEFORE UPDATE ON public.complaints
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- 2. Lost & Found / Help Board
CREATE TABLE IF NOT EXISTS public.board_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type public.board_post_type NOT NULL DEFAULT 'help',
  title text NOT NULL,
  description text NOT NULL,
  contact_note text,
  status public.board_post_status NOT NULL DEFAULT 'pending',
  is_resolved boolean NOT NULL DEFAULT false,
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '14 days'),
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_board_posts_active ON public.board_posts (status, is_resolved, expires_at DESC, created_at DESC);

DROP TRIGGER IF EXISTS trg_board_posts_updated_at ON public.board_posts;
CREATE TRIGGER trg_board_posts_updated_at
  BEFORE UPDATE ON public.board_posts
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE OR REPLACE FUNCTION public.enforce_board_post_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_active int;
BEGIN
  SELECT count(*)::int INTO v_active
  FROM public.board_posts
  WHERE author_id = NEW.author_id
    AND is_resolved = false
    AND expires_at > now()
    AND status IN ('pending', 'approved');

  IF v_active >= 3 THEN
    RAISE EXCEPTION 'Maximum 3 active board posts allowed per member';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_board_post_limit() FROM PUBLIC;

DROP TRIGGER IF EXISTS trg_board_post_limit ON public.board_posts;
CREATE TRIGGER trg_board_post_limit
  BEFORE INSERT ON public.board_posts
  FOR EACH ROW EXECUTE FUNCTION public.enforce_board_post_limit();

-- 3. Emergency Contacts (Hubballi local helplines seeded)
CREATE TABLE IF NOT EXISTS public.emergency_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL CHECK (category IN ('helpline', 'hospital', 'ambulance', 'police', 'other')),
  name_en text NOT NULL,
  name_gu text NOT NULL,
  name_hi text NOT NULL,
  phone text NOT NULL,
  address text,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.emergency_contacts (id, category, name_en, name_gu, name_hi, phone, address, sort_order)
VALUES
  ('ec000000-0000-0000-0000-000000000001', 'police', 'Emergency Police Helpline', 'કટોકટી પોલીસ હેલ્પલાઇન', 'आपातकालीन पुलिस हेल्पलाइन', '112', 'Hubballi-Dharwad Police', 1),
  ('ec000000-0000-0000-0000-000000000002', 'ambulance', '108 Medical Ambulance', '૧૦૮ મેડિકલ એમ્બ્યુલન્સ', '108 मेडिकल एम्बुलेंस', '108', 'Karnataka Emergency Ambulance Service', 2),
  ('ec000000-0000-0000-0000-000000000003', 'hospital', 'KIMS Hospital Hubballi', 'કિમ્સ હોસ્પિટલ હુબલી', 'किम्स अस्पताल हुबली', '08362372244', 'Vidyanagar, Hubballi, Karnataka', 3),
  ('ec000000-0000-0000-0000-000000000004', 'helpline', 'Women & Senior Citizen Helpline', 'મહિલા અને વરિષ્ઠ નાગરિક હેલ્પલાઇન', 'महिला एवं वरिष्ठ नागरिक हेल्पलाइन', '1091', 'Hubballi', 4)
ON CONFLICT (id) DO NOTHING;

-- 4. Event Reminders (duplicate-notification guard) & Bulk Import Jobs
CREATE TABLE IF NOT EXISTS public.event_reminders (
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  window_key text NOT NULL CHECK (window_key IN ('24h', '2h')),
  sent_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (event_id, window_key)
);

CREATE TABLE IF NOT EXISTS public.import_jobs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  filename text NOT NULL,
  total_rows int NOT NULL,
  created_persons int NOT NULL DEFAULT 0,
  skipped_rows int NOT NULL DEFAULT 0,
  error_report jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 5. RLS & Explicit GRANTs
ALTER TABLE public.complaints ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.board_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.emergency_contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_reminders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.import_jobs ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.complaints FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.board_posts FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.emergency_contacts FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.event_reminders FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.import_jobs FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT ON public.complaints TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.board_posts TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.emergency_contacts TO authenticated;
GRANT SELECT ON public.event_reminders TO authenticated;
GRANT SELECT ON public.import_jobs TO authenticated;

-- Complaints policies: author sees own; ONLY admin reads table directly (managers use staff_list_complaints which masks anonymous authors)
DROP POLICY IF EXISTS "complaints_select_author_or_admin" ON public.complaints;
CREATE POLICY "complaints_select_author_or_admin"
  ON public.complaints FOR SELECT TO authenticated
  USING (author_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "complaints_insert_own" ON public.complaints;
CREATE POLICY "complaints_insert_own"
  ON public.complaints FOR INSERT TO authenticated
  WITH CHECK (author_id = auth.uid() AND public.is_approved());

-- Board posts policies
DROP POLICY IF EXISTS "board_posts_read" ON public.board_posts;
CREATE POLICY "board_posts_read"
  ON public.board_posts FOR SELECT TO authenticated
  USING (
    (public.is_approved() AND status = 'approved' AND is_resolved = false AND expires_at > now())
    OR author_id = auth.uid()
    OR public.is_manager_or_admin()
  );

DROP POLICY IF EXISTS "board_posts_insert" ON public.board_posts;
CREATE POLICY "board_posts_insert"
  ON public.board_posts FOR INSERT TO authenticated
  WITH CHECK (author_id = auth.uid() AND public.is_approved() AND status = 'pending');

DROP POLICY IF EXISTS "board_posts_update" ON public.board_posts;
CREATE POLICY "board_posts_update"
  ON public.board_posts FOR UPDATE TO authenticated
  USING (author_id = auth.uid() OR public.is_manager_or_admin())
  WITH CHECK (
    (author_id = auth.uid() AND status IN ('pending', 'approved'))
    OR public.is_manager_or_admin()
  );

DROP POLICY IF EXISTS "board_posts_delete" ON public.board_posts;
CREATE POLICY "board_posts_delete"
  ON public.board_posts FOR DELETE TO authenticated
  USING (author_id = auth.uid() OR public.is_manager_or_admin());

-- Emergency contacts policies
DROP POLICY IF EXISTS "emergency_contacts_read" ON public.emergency_contacts;
CREATE POLICY "emergency_contacts_read"
  ON public.emergency_contacts FOR SELECT TO authenticated
  USING (public.is_approved() OR public.is_manager_or_admin());

DROP POLICY IF EXISTS "emergency_contacts_staff_insert" ON public.emergency_contacts;
CREATE POLICY "emergency_contacts_staff_insert"
  ON public.emergency_contacts FOR INSERT TO authenticated
  WITH CHECK (public.is_manager_or_admin());

DROP POLICY IF EXISTS "emergency_contacts_staff_update" ON public.emergency_contacts;
CREATE POLICY "emergency_contacts_staff_update"
  ON public.emergency_contacts FOR UPDATE TO authenticated
  USING (public.is_manager_or_admin())
  WITH CHECK (public.is_manager_or_admin());

DROP POLICY IF EXISTS "emergency_contacts_staff_delete" ON public.emergency_contacts;
CREATE POLICY "emergency_contacts_staff_delete"
  ON public.emergency_contacts FOR DELETE TO authenticated
  USING (public.is_manager_or_admin());

-- Admin-only event_reminders & import_jobs read
DROP POLICY IF EXISTS "event_reminders_admin_read" ON public.event_reminders;
CREATE POLICY "event_reminders_admin_read"
  ON public.event_reminders FOR SELECT TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS "import_jobs_admin_read" ON public.import_jobs;
CREATE POLICY "import_jobs_admin_read"
  ON public.import_jobs FOR SELECT TO authenticated
  USING (public.is_admin());

-- Audit triggers
DROP TRIGGER IF EXISTS trg_audit_complaints ON public.complaints;
CREATE TRIGGER trg_audit_complaints
  AFTER INSERT OR UPDATE OR DELETE ON public.complaints
  FOR EACH ROW EXECUTE FUNCTION public.audit_table_changes();

DROP TRIGGER IF EXISTS trg_audit_board_posts ON public.board_posts;
CREATE TRIGGER trg_audit_board_posts
  AFTER INSERT OR UPDATE OR DELETE ON public.board_posts
  FOR EACH ROW EXECUTE FUNCTION public.audit_table_changes();

DROP TRIGGER IF EXISTS trg_audit_emergency_contacts ON public.emergency_contacts;
CREATE TRIGGER trg_audit_emergency_contacts
  AFTER INSERT OR UPDATE OR DELETE ON public.emergency_contacts
  FOR EACH ROW EXECUTE FUNCTION public.audit_table_changes();

-- 6. RPCs: Privacy-safe Complaint listing & reply
CREATE OR REPLACE FUNCTION public.staff_list_complaints(p_limit int DEFAULT 30)
RETURNS TABLE (
  id uuid,
  type public.complaint_type,
  subject text,
  message text,
  is_anonymous boolean,
  status public.complaint_status,
  manager_reply text,
  replied_at timestamptz,
  created_at timestamptz,
  author_name text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_is_admin boolean := public.is_admin();
  v_limit int := LEAST(GREATEST(COALESCE(p_limit, 30), 1), 100);
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_manager_or_admin() THEN
    RAISE EXCEPTION 'Manager or admin access required';
  END IF;

  RETURN QUERY
  SELECT
    c.id,
    c.type,
    c.subject,
    c.message,
    c.is_anonymous,
    c.status,
    c.manager_reply,
    c.replied_at,
    c.created_at,
    CASE
      WHEN c.is_anonymous AND NOT v_is_admin THEN 'Anonymous'
      ELSE COALESCE(p.full_name, 'Member')
    END AS author_name
  FROM public.complaints c
  LEFT JOIN public.persons p ON p.claimed_profile_id = c.author_id
  ORDER BY c.created_at DESC
  LIMIT v_limit;
END;
$$;

REVOKE ALL ON FUNCTION public.staff_list_complaints(int) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.staff_list_complaints(int) TO authenticated;

CREATE OR REPLACE FUNCTION public.staff_reply_complaint(
  p_complaint_id uuid,
  p_status public.complaint_status,
  p_reply text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_author uuid;
BEGIN
  IF v_uid IS NULL OR NOT public.is_manager_or_admin() THEN
    RAISE EXCEPTION 'Manager or admin access required';
  END IF;

  UPDATE public.complaints
  SET status = p_status,
      manager_reply = COALESCE(NULLIF(trim(COALESCE(p_reply, '')), ''), manager_reply),
      replied_by = v_uid,
      replied_at = now()
  WHERE id = p_complaint_id
  RETURNING author_id INTO v_author;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Complaint not found';
  END IF;

  RETURN jsonb_build_object('id', p_complaint_id, 'status', p_status, 'author_id', v_author);
END;
$$;

REVOKE ALL ON FUNCTION public.staff_reply_complaint(uuid, public.complaint_status, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.staff_reply_complaint(uuid, public.complaint_status, text) TO authenticated;

-- 7. Admin Dashboard Stats RPC (counts, DB size, storage bytes with 70% threshold check)
CREATE OR REPLACE FUNCTION public.admin_dashboard_stats()
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, storage, pg_temp
AS $$
DECLARE
  v_pending_approvals int;
  v_approved_members int;
  v_open_complaints int;
  v_upcoming_events int;
  v_wadi_month_booked int;
  v_db_bytes bigint;
  v_storage_bytes bigint;
  v_group_counts jsonb;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_manager_or_admin() THEN
    RAISE EXCEPTION 'Manager or admin access required';
  END IF;

  SELECT count(*)::int INTO v_pending_approvals FROM public.profiles WHERE status = 'pending';
  SELECT count(*)::int INTO v_approved_members FROM public.profiles WHERE status = 'approved';
  SELECT count(*)::int INTO v_open_complaints FROM public.complaints WHERE status IN ('open', 'in_review');
  SELECT count(*)::int INTO v_upcoming_events FROM public.events WHERE starts_at >= now();
  SELECT count(*)::int INTO v_wadi_month_booked
  FROM public.wadi_dates
  WHERE date >= date_trunc('month', current_date)::date
    AND date < (date_trunc('month', current_date) + interval '1 month')::date
    AND status = 'booked';

  SELECT COALESCE(jsonb_agg(jsonb_build_object('group_id', g.id, 'name_en', g.name_en, 'count', COALESCE(cnt.c, 0)) ORDER BY g.sort_order), '[]'::jsonb)
  INTO v_group_counts
  FROM public.groups g
  LEFT JOIN (
    SELECT group_id, count(*)::int AS c FROM public.persons GROUP BY group_id
  ) cnt ON cnt.group_id = g.id;

  SELECT pg_database_size(current_database()) INTO v_db_bytes;
  SELECT COALESCE(sum((metadata->>'size')::bigint), 0) INTO v_storage_bytes FROM storage.objects;

  RETURN jsonb_build_object(
    'pending_approvals', v_pending_approvals,
    'approved_members', v_approved_members,
    'open_complaints', v_open_complaints,
    'upcoming_events', v_upcoming_events,
    'wadi_month_booked', v_wadi_month_booked,
    'group_counts', v_group_counts,
    'db_bytes', v_db_bytes,
    'storage_bytes', v_storage_bytes
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_dashboard_stats() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_dashboard_stats() TO authenticated;

-- 8. Bulk Import RPC (max 2000 rows, dry-run validation + duplicate detection + unclaimed person creation)
CREATE OR REPLACE FUNCTION public.admin_bulk_import_persons(
  p_filename text,
  p_rows jsonb,
  p_dry_run boolean DEFAULT true
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_row jsonb;
  v_idx int := 0;
  v_total int;
  v_created int := 0;
  v_skipped int := 0;
  v_errors jsonb := '[]'::jsonb;
  v_warnings jsonb := '[]'::jsonb;
  v_full_name text;
  v_family_name text;
  v_phone text;
  v_group_id text;
  v_family_id uuid;
  v_person_id uuid;
  v_code text;
BEGIN
  IF v_uid IS NULL OR NOT public.is_admin() THEN
    RAISE EXCEPTION 'Approved admin required';
  END IF;

  IF jsonb_typeof(p_rows) <> 'array' THEN
    RAISE EXCEPTION 'p_rows must be a JSON array';
  END IF;

  v_total := jsonb_array_length(p_rows);
  IF v_total > 2000 THEN
    RAISE EXCEPTION 'Maximum 2000 rows per import batch';
  END IF;

  FOR v_row IN SELECT * FROM jsonb_array_elements(p_rows)
  LOOP
    v_idx := v_idx + 1;
    v_full_name := trim(COALESCE(v_row->>'full_name', ''));
    v_family_name := trim(COALESCE(v_row->>'family_name', ''));
    v_phone := public.normalize_phone(v_row->>'phone');
    v_group_id := NULLIF(trim(COALESCE(v_row->>'group_id', '')), '');

    IF length(v_full_name) < 2 OR length(v_family_name) < 2 THEN
      v_skipped := v_skipped + 1;
      v_errors := v_errors || jsonb_build_object('row', v_idx, 'error', 'Missing full_name or family_name');
      CONTINUE;
    END IF;

    IF v_phone IS NOT NULL AND EXISTS (SELECT 1 FROM public.person_contacts WHERE phone = v_phone) THEN
      v_warnings := v_warnings || jsonb_build_object('row', v_idx, 'full_name', v_full_name, 'warning', 'Phone already exists');
      IF p_dry_run THEN
        CONTINUE;
      END IF;
    END IF;

    IF p_dry_run THEN
      v_created := v_created + 1;
      CONTINUE;
    END IF;

    SELECT id INTO v_family_id FROM public.families WHERE lower(name) = lower(v_family_name) LIMIT 1;
    IF v_family_id IS NULL THEN
      LOOP
        v_code := 'HPC-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 4));
        EXIT WHEN NOT EXISTS (SELECT 1 FROM public.families WHERE code = v_code);
      END LOOP;
      INSERT INTO public.families (name, code, status)
      VALUES (v_family_name, v_code, 'approved')
      RETURNING id INTO v_family_id;
    END IF;

    IF v_group_id IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.groups WHERE id = v_group_id) THEN
      v_group_id := NULL;
    END IF;

    INSERT INTO public.persons (
      family_id,
      full_name,
      full_name_local,
      group_id,
      area,
      blood_group,
      is_blood_donor,
      occupation
    ) VALUES (
      v_family_id,
      v_full_name,
      NULLIF(trim(COALESCE(v_row->>'full_name_local', '')), ''),
      v_group_id,
      NULLIF(trim(COALESCE(v_row->>'area', '')), ''),
      NULLIF(trim(COALESCE(v_row->>'blood_group', '')), ''),
      COALESCE((v_row->>'is_blood_donor')::boolean, false),
      NULLIF(trim(COALESCE(v_row->>'occupation', '')), '')
    )
    RETURNING id INTO v_person_id;

    INSERT INTO public.person_contacts (person_id, phone, email, hide_phone)
    VALUES (
      v_person_id,
      v_phone,
      NULLIF(trim(COALESCE(v_row->>'email', '')), ''),
      COALESCE((v_row->>'hide_phone')::boolean, false)
    );

    INSERT INTO public.person_private (person_id) VALUES (v_person_id);
    v_created := v_created + 1;
  END LOOP;

  IF NOT p_dry_run THEN
    INSERT INTO public.import_jobs (created_by, filename, total_rows, created_persons, skipped_rows, error_report)
    VALUES (v_uid, COALESCE(NULLIF(trim(p_filename), ''), 'import.csv'), v_total, v_created, v_skipped, v_errors);

    INSERT INTO public.audit_log (actor_id, action, entity, entity_id, after)
    VALUES (v_uid, 'bulk_import_persons', 'import_jobs', p_filename, jsonb_build_object('total', v_total, 'created', v_created, 'skipped', v_skipped));
  END IF;

  RETURN jsonb_build_object(
    'dry_run', p_dry_run,
    'total', v_total,
    'created', v_created,
    'skipped', v_skipped,
    'errors', v_errors,
    'warnings', v_warnings
  );
END;
$$;

REVOKE ALL ON FUNCTION public.admin_bulk_import_persons(text, jsonb, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_bulk_import_persons(text, jsonb, boolean) TO authenticated;

-- 9. RPC: Claim imported unclaimed person record by phone during onboarding
CREATE OR REPLACE FUNCTION public.claim_imported_person_by_phone(p_phone text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_phone text := public.normalize_phone(p_phone);
  v_match record;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  IF v_phone IS NULL THEN
    RAISE EXCEPTION 'Valid 10-digit phone number required';
  END IF;

  IF EXISTS (SELECT 1 FROM public.profiles WHERE id = v_uid AND person_id IS NOT NULL) THEN
    RAISE EXCEPTION 'Profile is already linked to a member record';
  END IF;

  SELECT p.id AS person_id, p.family_id, f.code AS family_code
  INTO v_match
  FROM public.person_contacts pc
  JOIN public.persons p ON p.id = pc.person_id
  JOIN public.families f ON f.id = p.family_id
  WHERE pc.phone = v_phone
    AND p.claimed_profile_id IS NULL
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'No unclaimed member record found for this mobile number';
  END IF;

  PERFORM set_config('app.bypass_profile_guard', 'on', true);
  UPDATE public.profiles
  SET family_id = v_match.family_id,
      person_id = v_match.person_id,
      status = 'pending'
  WHERE id = v_uid;
  PERFORM set_config('app.bypass_profile_guard', 'off', true);

  UPDATE public.persons
  SET claimed_profile_id = v_uid
  WHERE id = v_match.person_id;

  RETURN jsonb_build_object(
    'person_id', v_match.person_id,
    'family_id', v_match.family_id,
    'family_code', v_match.family_code,
    'status', 'pending'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.claim_imported_person_by_phone(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.claim_imported_person_by_phone(text) TO authenticated;

-- 10. Optional pg_cron schedule for expiring old Lost/Found/Help board posts daily
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    PERFORM cron.schedule(
      'expire-board-posts-daily',
      '0 3 * * *',
      $job$UPDATE public.board_posts SET is_resolved = true WHERE expires_at <= now() AND is_resolved = false;$job$
    );
  END IF;
EXCEPTION WHEN OTHERS THEN
  NULL;
END;
$$;
