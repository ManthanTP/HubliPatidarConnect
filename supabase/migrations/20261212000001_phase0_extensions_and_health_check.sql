-- Phase 0 Migration: Extensions, Helper Enums, and Health Check Table
-- Full application schema is added in Phase 1+.

CREATE SCHEMA IF NOT EXISTS extensions;

CREATE EXTENSION IF NOT EXISTS pg_trgm WITH SCHEMA extensions;
CREATE EXTENSION IF NOT EXISTS unaccent WITH SCHEMA extensions;

DO $$
BEGIN
  CREATE EXTENSION IF NOT EXISTS pg_cron;
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE 'pg_cron extension not available in this environment: %', SQLERRM;
END
$$;

-- Helper enums shared across upcoming phases
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'app_role') THEN
    CREATE TYPE public.app_role AS ENUM ('user', 'manager', 'admin');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'member_status') THEN
    CREATE TYPE public.member_status AS ENUM ('pending', 'approved', 'rejected', 'suspended');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'gender_type') THEN
    CREATE TYPE public.gender_type AS ENUM ('male', 'female', 'other');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'wadi_status') THEN
    CREATE TYPE public.wadi_status AS ENUM ('free', 'booked', 'unavailable');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'complaint_type') THEN
    CREATE TYPE public.complaint_type AS ENUM ('complaint', 'feedback', 'suggestion');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'complaint_status') THEN
    CREATE TYPE public.complaint_status AS ENUM ('open', 'in_review', 'resolved');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'board_post_type') THEN
    CREATE TYPE public.board_post_type AS ENUM ('lost', 'found', 'help');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'board_post_status') THEN
    CREATE TYPE public.board_post_status AS ENUM ('pending', 'approved', 'rejected');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'app_language') THEN
    CREATE TYPE public.app_language AS ENUM ('en', 'gu', 'hi');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'app_theme') THEN
    CREATE TYPE public.app_theme AS ENUM ('light', 'dark', 'system');
  END IF;
END
$$;

-- Phase 0 connection verification table
CREATE TABLE IF NOT EXISTS public.health_check (
  id integer PRIMARY KEY DEFAULT 1,
  status text NOT NULL DEFAULT 'ok',
  checked_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.health_check ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "health_check_public_read" ON public.health_check;
CREATE POLICY "health_check_public_read"
  ON public.health_check
  FOR SELECT
  TO anon, authenticated
  USING (true);

INSERT INTO public.health_check (id, status)
VALUES (1, 'ok')
ON CONFLICT (id) DO NOTHING;
