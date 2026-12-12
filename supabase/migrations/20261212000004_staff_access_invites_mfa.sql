-- Staff Access Migration: Hidden Staff Panel support, Manager Invite Codes, and Staff MFA/Idle Session Safety

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

CREATE TABLE IF NOT EXISTS app_private.staff_code_rate_limits (
  actor_id uuid PRIMARY KEY,
  attempts integer NOT NULL DEFAULT 0,
  window_started_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.staff_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code_hash text NOT NULL UNIQUE,
  target_role public.app_role NOT NULL DEFAULT 'manager' CHECK (target_role = 'manager'),
  note text,
  created_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '48 hours'),
  max_uses integer NOT NULL DEFAULT 1 CHECK (max_uses = 1),
  used_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  used_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_staff_invites_created_at ON public.staff_invites(created_at DESC);

INSERT INTO public.app_settings (key, value, is_public)
VALUES
  ('staff_idle_timeout_minutes', '30'::jsonb, false),
  ('require_staff_mfa', 'false'::jsonb, false)
ON CONFLICT (key) DO NOTHING;

-- Helper: identifies approved manager/admin profile regardless of current MFA aal (for MFA gate & config lookup)
CREATE OR REPLACE FUNCTION public.is_staff_account()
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

-- Helper: checks whether require_staff_mfa is disabled or caller has aal2
CREATE OR REPLACE FUNCTION public.is_staff_mfa_satisfied()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT CASE
    WHEN COALESCE(
      (SELECT (value::text)::boolean FROM public.app_settings WHERE key = 'require_staff_mfa'),
      false
    ) THEN COALESCE((auth.jwt() ->> 'aal'), 'aal1') = 'aal2'
    ELSE true
  END;
$$;

-- Enforce aal2 in is_admin and is_manager_or_admin whenever require_staff_mfa is enabled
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
  ) AND public.is_staff_mfa_satisfied();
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
  ) AND public.is_staff_mfa_satisfied();
$$;

-- Allow staff accounts (even at aal1) to read staff_idle_timeout_minutes and require_staff_mfa
DROP POLICY IF EXISTS "app_settings_staff_read" ON public.app_settings;
CREATE POLICY "app_settings_staff_read"
  ON public.app_settings FOR SELECT TO authenticated
  USING (
    key IN ('staff_idle_timeout_minutes', 'require_staff_mfa')
    AND public.is_staff_account()
  );

-- staff_invites RLS: ONLY approved admins (with MFA if required) can read; zero access for anon/users/managers
ALTER TABLE public.staff_invites ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "staff_invites_admin_read" ON public.staff_invites;
CREATE POLICY "staff_invites_admin_read"
  ON public.staff_invites FOR SELECT TO authenticated
  USING (public.is_admin());

-- RPC: create_staff_invite (admin only) -> returns plaintext code ONCE
CREATE OR REPLACE FUNCTION public.create_staff_invite(
  p_note text DEFAULT NULL,
  p_expires_hours integer DEFAULT 48
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions, pg_temp
AS $$
DECLARE
  v_caller uuid := auth.uid();
  v_alphabet text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_bytes bytea;
  v_raw text := '';
  v_idx integer;
  v_code text;
  v_hash text;
  v_hours integer;
  v_invite_id uuid;
  v_expires_at timestamptz;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only approved admins can create staff invite codes';
  END IF;

  v_hours := GREATEST(1, LEAST(COALESCE(p_expires_hours, 48), 168));
  v_expires_at := now() + make_interval(hours => v_hours);

  LOOP
    v_bytes := extensions.gen_random_bytes(8);
    v_raw := '';
    FOR i IN 0..7 LOOP
      v_idx := (get_byte(v_bytes, i) % length(v_alphabet)) + 1;
      v_raw := v_raw || substr(v_alphabet, v_idx, 1);
    END LOOP;
    v_code := 'HPC-M-' || substr(v_raw, 1, 4) || '-' || substr(v_raw, 5, 4);
    v_hash := encode(extensions.digest(convert_to(v_code, 'UTF8'), 'sha256'), 'hex');
    EXIT WHEN NOT EXISTS (SELECT 1 FROM public.staff_invites WHERE code_hash = v_hash);
  END LOOP;

  INSERT INTO public.staff_invites (code_hash, target_role, note, created_by, expires_at, max_uses)
  VALUES (v_hash, 'manager', NULLIF(trim(COALESCE(p_note, '')), ''), v_caller, v_expires_at, 1)
  RETURNING id INTO v_invite_id;

  INSERT INTO public.audit_log (actor_id, action, entity, entity_id, after)
  VALUES (
    v_caller,
    'staff_invite_created',
    'staff_invites',
    v_invite_id::text,
    jsonb_build_object('target_role', 'manager', 'expires_at', v_expires_at, 'note', NULLIF(trim(COALESCE(p_note, '')), ''))
  );

  RETURN jsonb_build_object(
    'id', v_invite_id,
    'code', v_code,
    'target_role', 'manager',
    'expires_at', v_expires_at,
    'note', NULLIF(trim(COALESCE(p_note, '')), '')
  );
END;
$$;

-- RPC: revoke_staff_invite (admin only)
CREATE OR REPLACE FUNCTION public.revoke_staff_invite(p_invite_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_caller uuid := auth.uid();
  v_row public.staff_invites%ROWTYPE;
BEGIN
  IF NOT public.is_admin() THEN
    RAISE EXCEPTION 'Only approved admins can revoke staff invite codes';
  END IF;

  SELECT * INTO v_row FROM public.staff_invites WHERE id = p_invite_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invite not found';
  END IF;

  UPDATE public.staff_invites
  SET revoked_at = COALESCE(revoked_at, now())
  WHERE id = p_invite_id
    AND used_at IS NULL;

  INSERT INTO public.audit_log (actor_id, action, entity, entity_id, after)
  VALUES (
    v_caller,
    'staff_invite_revoked',
    'staff_invites',
    p_invite_id::text,
    jsonb_build_object('revoked', true)
  );

  RETURN jsonb_build_object('id', p_invite_id, 'revoked', true);
END;
$$;

-- RPC: redeem_staff_code (approved users; rate-limited 5 attempts/hour; generic errors; audits failures)
CREATE OR REPLACE FUNCTION public.redeem_staff_code(p_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, app_private, extensions, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_profile public.profiles%ROWTYPE;
  v_rate app_private.staff_code_rate_limits%ROWTYPE;
  v_normalized text;
  v_hash text;
  v_invite public.staff_invites%ROWTYPE;
  v_generic_error constant text := 'Unable to redeem code. Please verify the code or contact an administrator.';
BEGIN
  IF v_uid IS NULL OR NOT public.is_approved() THEN
    RAISE EXCEPTION '%', v_generic_error;
  END IF;

  SELECT * INTO v_rate FROM app_private.staff_code_rate_limits WHERE actor_id = v_uid;
  IF FOUND AND v_rate.window_started_at > now() - interval '1 hour' AND v_rate.attempts >= 5 THEN
    INSERT INTO public.audit_log (actor_id, action, entity, entity_id, after)
    VALUES (
      v_uid,
      'staff_code_redeem_rate_limited',
      'staff_invites',
      NULL,
      jsonb_build_object('reason', 'rate_limit')
    );
    RAISE EXCEPTION '%', v_generic_error;
  END IF;

  INSERT INTO app_private.staff_code_rate_limits (actor_id, attempts, window_started_at)
  VALUES (v_uid, 1, now())
  ON CONFLICT (actor_id) DO UPDATE
  SET attempts = CASE
        WHEN app_private.staff_code_rate_limits.window_started_at <= now() - interval '1 hour' THEN 1
        ELSE app_private.staff_code_rate_limits.attempts + 1
      END,
      window_started_at = CASE
        WHEN app_private.staff_code_rate_limits.window_started_at <= now() - interval '1 hour' THEN now()
        ELSE app_private.staff_code_rate_limits.window_started_at
      END;

  v_normalized := upper(trim(COALESCE(p_code, '')));
  IF v_normalized = '' THEN
    INSERT INTO public.audit_log (actor_id, action, entity, entity_id, after)
    VALUES (v_uid, 'staff_code_redeem_failed', 'staff_invites', NULL, jsonb_build_object('reason', 'empty'));
    RAISE EXCEPTION '%', v_generic_error;
  END IF;

  v_hash := encode(extensions.digest(convert_to(v_normalized, 'UTF8'), 'sha256'), 'hex');

  SELECT * INTO v_invite
  FROM public.staff_invites
  WHERE code_hash = v_hash
    AND target_role = 'manager'
    AND used_at IS NULL
    AND revoked_at IS NULL
    AND expires_at > now()
  FOR UPDATE;

  IF NOT FOUND THEN
    INSERT INTO public.audit_log (actor_id, action, entity, entity_id, after)
    VALUES (v_uid, 'staff_code_redeem_failed', 'staff_invites', NULL, jsonb_build_object('reason', 'invalid_or_unavailable'));
    RAISE EXCEPTION '%', v_generic_error;
  END IF;

  SELECT * INTO v_profile FROM public.profiles WHERE id = v_uid;
  IF v_profile.role = 'admin' THEN
    INSERT INTO public.audit_log (actor_id, action, entity, entity_id, after)
    VALUES (v_uid, 'staff_code_redeem_failed', 'staff_invites', v_invite.id::text, jsonb_build_object('reason', 'already_admin'));
    RAISE EXCEPTION '%', v_generic_error;
  END IF;

  UPDATE public.staff_invites
  SET used_by = v_uid,
      used_at = now()
  WHERE id = v_invite.id;

  PERFORM set_config('app.bypass_profile_guard', 'on', true);
  UPDATE public.profiles
  SET role = 'manager'
  WHERE id = v_uid
    AND role = 'user';

  INSERT INTO public.audit_log (actor_id, action, entity, entity_id, after)
  VALUES (
    v_uid,
    'staff_code_redeemed',
    'staff_invites',
    v_invite.id::text,
    jsonb_build_object('promoted_to', 'manager')
  );

  RETURN jsonb_build_object('role', 'manager');
END;
$$;

-- Explicit GRANTs & REVOKEs
REVOKE ALL ON TABLE public.staff_invites FROM anon, authenticated;
GRANT SELECT ON TABLE public.staff_invites TO authenticated;

REVOKE ALL ON FUNCTION public.is_staff_account() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_staff_account() TO authenticated;

REVOKE ALL ON FUNCTION public.is_staff_mfa_satisfied() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_staff_mfa_satisfied() TO authenticated;

REVOKE ALL ON FUNCTION public.create_staff_invite(text, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.create_staff_invite(text, integer) TO authenticated;

REVOKE ALL ON FUNCTION public.revoke_staff_invite(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.revoke_staff_invite(uuid) TO authenticated;

REVOKE ALL ON FUNCTION public.redeem_staff_code(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.redeem_staff_code(text) TO authenticated;
