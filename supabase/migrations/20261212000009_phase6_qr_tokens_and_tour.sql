-- Phase 6: Short-lived Signed Member QR Tokens (5 min, HMAC-SHA256) & Welcome Tour RPC
-- Migration timestamp: 20261212000009

-- 1. Store server-side QR HMAC signing key inside private schema (zero API access)
CREATE TABLE IF NOT EXISTS app_private.qr_signing_keys (
  id int PRIMARY KEY,
  secret text NOT NULL
);

REVOKE ALL ON app_private.qr_signing_keys FROM PUBLIC, anon, authenticated;

INSERT INTO app_private.qr_signing_keys (id, secret)
VALUES (1, encode(extensions.gen_random_bytes(32), 'hex'))
ON CONFLICT (id) DO NOTHING;

-- 2. RPC: Issue 5-minute signed member QR token for approved user
CREATE OR REPLACE FUNCTION public.issue_member_qr_token()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, app_private, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_exp bigint;
  v_secret text;
  v_payload text;
  v_sig text;
  v_token text;
BEGIN
  IF v_uid IS NULL OR NOT public.is_approved() THEN
    RAISE EXCEPTION 'Approved account required';
  END IF;

  v_exp := floor(extract(epoch FROM now()) + 300)::bigint;
  SELECT secret INTO v_secret FROM app_private.qr_signing_keys WHERE id = 1;
  IF v_secret IS NULL THEN
    RAISE EXCEPTION 'QR signing key missing';
  END IF;

  v_payload := v_uid::text || ':' || v_exp::text;
  v_sig := encode(extensions.hmac(v_payload::bytea, v_secret::bytea, 'sha256'), 'hex');
  v_token := v_payload || '.' || v_sig;

  RETURN jsonb_build_object(
    'token', v_token,
    'expires_at', to_timestamp(v_exp)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.issue_member_qr_token() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.issue_member_qr_token() TO authenticated;

-- 3. RPC: Staff scans and verifies QR token -> returns name, group, photo, status (PRD F13)
CREATE OR REPLACE FUNCTION public.verify_member_token(p_token text)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, app_private, pg_temp
AS $$
DECLARE
  v_parts text[];
  v_subparts text[];
  v_payload text;
  v_sig text;
  v_expected_sig text;
  v_profile_id uuid;
  v_exp bigint;
  v_secret text;
  v_row record;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_manager_or_admin() THEN
    RAISE EXCEPTION 'Manager or admin verification role required';
  END IF;

  v_parts := string_to_array(trim(COALESCE(p_token, '')), '.');
  IF array_length(v_parts, 1) <> 2 THEN
    RETURN jsonb_build_object('valid', false, 'reason', 'Malformed token');
  END IF;

  v_payload := v_parts[1];
  v_sig := v_parts[2];
  v_subparts := string_to_array(v_payload, ':');
  IF array_length(v_subparts, 1) <> 2 THEN
    RETURN jsonb_build_object('valid', false, 'reason', 'Malformed payload');
  END IF;

  BEGIN
    v_profile_id := v_subparts[1]::uuid;
    v_exp := v_subparts[2]::bigint;
  EXCEPTION WHEN OTHERS THEN
    RETURN jsonb_build_object('valid', false, 'reason', 'Invalid token fields');
  END;

  SELECT secret INTO v_secret FROM app_private.qr_signing_keys WHERE id = 1;
  v_expected_sig := encode(extensions.hmac(v_payload::bytea, v_secret::bytea, 'sha256'), 'hex');

  IF v_sig IS DISTINCT FROM v_expected_sig THEN
    RETURN jsonb_build_object('valid', false, 'reason', 'Invalid signature');
  END IF;

  IF v_exp < floor(extract(epoch FROM now()))::bigint THEN
    RETURN jsonb_build_object('valid', false, 'reason', 'Token expired');
  END IF;

  SELECT
    pr.status,
    p.full_name,
    p.full_name_local,
    p.photo_url,
    g.name_en AS group_name,
    f.name AS family_name
  INTO v_row
  FROM public.profiles pr
  LEFT JOIN public.persons p ON p.id = pr.person_id
  LEFT JOIN public.groups g ON g.id = p.group_id
  LEFT JOIN public.families f ON f.id = pr.family_id
  WHERE pr.id = v_profile_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('valid', false, 'reason', 'Member not found');
  END IF;

  RETURN jsonb_build_object(
    'valid', true,
    'status', v_row.status,
    'full_name', COALESCE(v_row.full_name, 'Member'),
    'full_name_local', v_row.full_name_local,
    'group_name', COALESCE(v_row.group_name, 'Unassigned'),
    'family_name', COALESCE(v_row.family_name, ''),
    'photo_url', v_row.photo_url
  );
END;
$$;

REVOKE ALL ON FUNCTION public.verify_member_token(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.verify_member_token(text) TO authenticated;

-- 4. RPC: Mark Welcome Tour seen (PRD F19)
CREATE OR REPLACE FUNCTION public.mark_tour_seen()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;
  UPDATE public.profiles SET tour_seen = true WHERE id = auth.uid();
END;
$$;

REVOKE ALL ON FUNCTION public.mark_tour_seen() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.mark_tour_seen() TO authenticated;
