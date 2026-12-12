-- Phase 3: Family Tree Edit Requests, Atomic Person Creation, and Birthdays/Anniversaries RPC
-- Migration timestamp: 20261212000006

-- 1. Family Edit Requests table (regular members request changes -> family head/admin approves)
CREATE TABLE IF NOT EXISTS public.family_edit_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES public.families(id) ON DELETE CASCADE,
  requested_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  target_person_id uuid REFERENCES public.persons(id) ON DELETE SET NULL,
  request_type text NOT NULL CHECK (request_type IN ('add_person', 'edit_person', 'relation_change', 'other')),
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  note text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_family_edit_requests_family_status
  ON public.family_edit_requests (family_id, status, created_at DESC);

DROP TRIGGER IF EXISTS trg_family_edit_requests_updated_at ON public.family_edit_requests;
CREATE TRIGGER trg_family_edit_requests_updated_at
  BEFORE UPDATE ON public.family_edit_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.touch_updated_at();

ALTER TABLE public.family_edit_requests ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.family_edit_requests FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.family_edit_requests TO authenticated;

DROP POLICY IF EXISTS "family_edit_requests_read" ON public.family_edit_requests;
CREATE POLICY "family_edit_requests_read"
  ON public.family_edit_requests FOR SELECT TO authenticated
  USING (
    (public.is_approved() AND family_id = public.my_family_id())
    OR public.is_admin()
  );

DROP POLICY IF EXISTS "family_edit_requests_insert" ON public.family_edit_requests;
CREATE POLICY "family_edit_requests_insert"
  ON public.family_edit_requests FOR INSERT TO authenticated
  WITH CHECK (
    public.is_approved()
    AND requested_by = auth.uid()
    AND family_id = public.my_family_id()
  );

DROP POLICY IF EXISTS "family_edit_requests_update" ON public.family_edit_requests;
CREATE POLICY "family_edit_requests_update"
  ON public.family_edit_requests FOR UPDATE TO authenticated
  USING (
    (public.is_approved() AND public.is_my_family_head() AND family_id = public.my_family_id())
    OR public.is_admin()
  )
  WITH CHECK (
    (public.is_approved() AND public.is_my_family_head() AND family_id = public.my_family_id())
    OR public.is_admin()
  );

DROP TRIGGER IF EXISTS trg_audit_family_edit_requests ON public.family_edit_requests;
CREATE TRIGGER trg_audit_family_edit_requests
  AFTER INSERT OR UPDATE OR DELETE ON public.family_edit_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.log_audit_event();

-- 2. RPC: Family Head or Admin adds a new person node to the family (creates persons + person_contacts + person_private atomically)
CREATE OR REPLACE FUNCTION public.add_family_person(
  p_family_id uuid,
  p_full_name text,
  p_full_name_local text DEFAULT NULL,
  p_gender public.gender_type DEFAULT NULL,
  p_father_id uuid DEFAULT NULL,
  p_mother_id uuid DEFAULT NULL,
  p_spouse_id uuid DEFAULT NULL,
  p_area text DEFAULT NULL,
  p_occupation text DEFAULT NULL,
  p_blood_group text DEFAULT NULL,
  p_is_blood_donor boolean DEFAULT false,
  p_phone text DEFAULT NULL,
  p_email text DEFAULT NULL,
  p_hide_phone boolean DEFAULT false,
  p_dob date DEFAULT NULL,
  p_anniversary date DEFAULT NULL,
  p_address text DEFAULT NULL,
  p_notes text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_person_id uuid;
  v_norm_phone text;
BEGIN
  IF v_uid IS NULL OR NOT public.is_approved() THEN
    RAISE EXCEPTION 'Approved account required';
  END IF;

  IF NOT (public.is_admin() OR (public.is_my_family_head() AND p_family_id = public.my_family_id())) THEN
    RAISE EXCEPTION 'Only the family head or admin can add members to this family';
  END IF;

  IF length(trim(COALESCE(p_full_name, ''))) < 2 THEN
    RAISE EXCEPTION 'Full name must be at least 2 characters';
  END IF;

  IF p_father_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.persons WHERE id = p_father_id AND family_id = p_family_id
  ) THEN
    RAISE EXCEPTION 'Father must belong to the same family';
  END IF;

  IF p_mother_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.persons WHERE id = p_mother_id AND family_id = p_family_id
  ) THEN
    RAISE EXCEPTION 'Mother must belong to the same family';
  END IF;

  IF p_spouse_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.persons WHERE id = p_spouse_id AND family_id = p_family_id
  ) THEN
    RAISE EXCEPTION 'Spouse must belong to the same family';
  END IF;

  v_norm_phone := NULLIF(trim(COALESCE(p_phone, '')), '');

  INSERT INTO public.persons (
    family_id,
    full_name,
    full_name_local,
    gender,
    father_id,
    mother_id,
    spouse_id,
    area,
    occupation,
    blood_group,
    is_blood_donor
  ) VALUES (
    p_family_id,
    trim(p_full_name),
    NULLIF(trim(COALESCE(p_full_name_local, '')), ''),
    p_gender,
    p_father_id,
    p_mother_id,
    p_spouse_id,
    NULLIF(trim(COALESCE(p_area, '')), ''),
    NULLIF(trim(COALESCE(p_occupation, '')), ''),
    NULLIF(trim(COALESCE(p_blood_group, '')), ''),
    COALESCE(p_is_blood_donor, false)
  )
  RETURNING id INTO v_person_id;

  IF p_spouse_id IS NOT NULL THEN
    UPDATE public.persons
    SET spouse_id = v_person_id
    WHERE id = p_spouse_id AND spouse_id IS NULL;
  END IF;

  INSERT INTO public.person_contacts (
    person_id,
    phone,
    email,
    hide_phone
  ) VALUES (
    v_person_id,
    v_norm_phone,
    NULLIF(trim(COALESCE(p_email, '')), ''),
    COALESCE(p_hide_phone, false)
  );

  INSERT INTO public.person_private (
    person_id,
    dob,
    anniversary,
    address,
    notes
  ) VALUES (
    v_person_id,
    p_dob,
    p_anniversary,
    NULLIF(trim(COALESCE(p_address, '')), ''),
    NULLIF(trim(COALESCE(p_notes, '')), '')
  );

  INSERT INTO public.audit_log (actor_id, action, table_name, record_id, details)
  VALUES (
    v_uid,
    'add_family_person',
    'persons',
    v_person_id::text,
    jsonb_build_object(
      'family_id', p_family_id,
      'fields', array_remove(ARRAY[
        'full_name',
        CASE WHEN p_dob IS NOT NULL THEN 'dob' END,
        CASE WHEN p_anniversary IS NOT NULL THEN 'anniversary' END,
        CASE WHEN p_address IS NOT NULL THEN 'address' END,
        CASE WHEN p_notes IS NOT NULL THEN 'notes' END
      ], NULL)
    )
  );

  RETURN jsonb_build_object('person_id', v_person_id);
END;
$$;

REVOKE ALL ON FUNCTION public.add_family_person(
  uuid, text, text, public.gender_type, uuid, uuid, uuid, text, text, text, boolean, text, text, boolean, date, date, text, text
) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.add_family_person(
  uuid, text, text, public.gender_type, uuid, uuid, uuid, text, text, text, boolean, text, text, boolean, date, date, text, text
) TO authenticated;

-- 3. RPC: Family Head or Admin reviews a member edit request
CREATE OR REPLACE FUNCTION public.review_family_edit_request(
  p_request_id uuid,
  p_approve boolean
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_req record;
  v_status text;
BEGIN
  IF v_uid IS NULL OR NOT public.is_approved() THEN
    RAISE EXCEPTION 'Approved account required';
  END IF;

  SELECT * INTO v_req FROM public.family_edit_requests WHERE id = p_request_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Edit request not found';
  END IF;

  IF NOT (public.is_admin() OR (public.is_my_family_head() AND v_req.family_id = public.my_family_id())) THEN
    RAISE EXCEPTION 'Not authorized to review this family edit request';
  END IF;

  v_status := CASE WHEN p_approve THEN 'approved' ELSE 'rejected' END;

  UPDATE public.family_edit_requests
  SET status = v_status,
      reviewed_by = v_uid,
      reviewed_at = now()
  WHERE id = p_request_id;

  INSERT INTO public.audit_log (actor_id, action, table_name, record_id, details)
  VALUES (
    v_uid,
    'review_family_edit_request',
    'family_edit_requests',
    p_request_id::text,
    jsonb_build_object('status', v_status)
  );

  RETURN jsonb_build_object('id', p_request_id, 'status', v_status);
END;
$$;

REVOKE ALL ON FUNCTION public.review_family_edit_request(uuid, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.review_family_edit_request(uuid, boolean) TO authenticated;

-- 4. RPC: Birthdays & Anniversaries (F11 — returns name + month/day ONLY, never birth year/address/notes)
CREATE OR REPLACE FUNCTION public.get_upcoming_celebrations(
  p_days int DEFAULT 30
)
RETURNS TABLE (
  person_id uuid,
  full_name text,
  full_name_local text,
  family_id uuid,
  celebration_type text,
  month_day text,
  days_until int
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_window int := LEAST(GREATEST(COALESCE(p_days, 30), 1), 90);
  v_today date := current_date;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_approved() THEN
    RAISE EXCEPTION 'Approved account required';
  END IF;

  RETURN QUERY
  WITH base AS (
    SELECT
      p.id AS person_id,
      p.full_name,
      p.full_name_local,
      p.family_id,
      'birthday'::text AS celebration_type,
      pp.dob AS event_date
    FROM public.person_private pp
    JOIN public.persons p ON p.id = pp.person_id
    JOIN public.families f ON f.id = p.family_id
    WHERE pp.dob IS NOT NULL
      AND f.status = 'approved'
    UNION ALL
    SELECT
      p.id AS person_id,
      p.full_name,
      p.full_name_local,
      p.family_id,
      'anniversary'::text AS celebration_type,
      pp.anniversary AS event_date
    FROM public.person_private pp
    JOIN public.persons p ON p.id = pp.person_id
    JOIN public.families f ON f.id = p.family_id
    WHERE pp.anniversary IS NOT NULL
      AND f.status = 'approved'
  ),
  with_next AS (
    SELECT
      b.person_id,
      b.full_name,
      b.full_name_local,
      b.family_id,
      b.celebration_type,
      to_char(b.event_date, 'MM-DD') AS month_day,
      CASE
        WHEN make_date(
          EXTRACT(YEAR FROM v_today)::int,
          LEAST(EXTRACT(MONTH FROM b.event_date)::int, 12),
          CASE
            WHEN EXTRACT(MONTH FROM b.event_date)::int = 2 AND EXTRACT(DAY FROM b.event_date)::int = 29
                 AND NOT (EXTRACT(YEAR FROM v_today)::int % 4 = 0 AND (EXTRACT(YEAR FROM v_today)::int % 100 <> 0 OR EXTRACT(YEAR FROM v_today)::int % 400 = 0))
              THEN 28
            ELSE EXTRACT(DAY FROM b.event_date)::int
          END
        ) >= v_today
        THEN (
          make_date(
            EXTRACT(YEAR FROM v_today)::int,
            LEAST(EXTRACT(MONTH FROM b.event_date)::int, 12),
            CASE
              WHEN EXTRACT(MONTH FROM b.event_date)::int = 2 AND EXTRACT(DAY FROM b.event_date)::int = 29
                   AND NOT (EXTRACT(YEAR FROM v_today)::int % 4 = 0 AND (EXTRACT(YEAR FROM v_today)::int % 100 <> 0 OR EXTRACT(YEAR FROM v_today)::int % 400 = 0))
                THEN 28
              ELSE EXTRACT(DAY FROM b.event_date)::int
            END
          ) - v_today
        )
        ELSE (
          make_date(
            EXTRACT(YEAR FROM v_today)::int + 1,
            LEAST(EXTRACT(MONTH FROM b.event_date)::int, 12),
            CASE
              WHEN EXTRACT(MONTH FROM b.event_date)::int = 2 AND EXTRACT(DAY FROM b.event_date)::int = 29
                   AND NOT ((EXTRACT(YEAR FROM v_today)::int + 1) % 4 = 0 AND ((EXTRACT(YEAR FROM v_today)::int + 1) % 100 <> 0 OR (EXTRACT(YEAR FROM v_today)::int + 1) % 400 = 0))
                THEN 28
              ELSE EXTRACT(DAY FROM b.event_date)::int
            END
          ) - v_today
        )
      END AS days_until
    FROM base b
  )
  SELECT
    wn.person_id,
    wn.full_name,
    wn.full_name_local,
    wn.family_id,
    wn.celebration_type,
    wn.month_day,
    wn.days_until
  FROM with_next wn
  WHERE wn.days_until BETWEEN 0 AND v_window
  ORDER BY wn.days_until ASC, wn.full_name ASC;
END;
$$;

REVOKE ALL ON FUNCTION public.get_upcoming_celebrations(int) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_upcoming_celebrations(int) TO authenticated;
