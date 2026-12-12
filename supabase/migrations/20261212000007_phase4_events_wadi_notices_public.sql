-- Phase 4: Events, Gallery (40-photo cap), Wadi Calendar, Notices, Banners, Quick Links, Pages & Public Website RPCs
-- Migration timestamp: 20261212000007

-- 1. Events & Event Photos
CREATE TABLE IF NOT EXISTS public.events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title_en text NOT NULL,
  title_gu text NOT NULL,
  title_hi text NOT NULL,
  description_en text NOT NULL DEFAULT '',
  description_gu text NOT NULL DEFAULT '',
  description_hi text NOT NULL DEFAULT '',
  starts_at timestamptz NOT NULL,
  ends_at timestamptz,
  venue text NOT NULL,
  cover_url text,
  is_public boolean NOT NULL DEFAULT false,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_events_starts_at ON public.events (starts_at DESC);
CREATE INDEX IF NOT EXISTS idx_events_public ON public.events (is_public, starts_at DESC);
CREATE INDEX IF NOT EXISTS idx_events_title_trgm ON public.events USING gin (title_en extensions.gin_trgm_ops);

DROP TRIGGER IF EXISTS trg_events_updated_at ON public.events;
CREATE TRIGGER trg_events_updated_at
  BEFORE UPDATE ON public.events
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE IF NOT EXISTS public.event_photos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  photo_url text NOT NULL,
  thumbnail_url text NOT NULL,
  caption text,
  is_public boolean NOT NULL DEFAULT false,
  sort_order int NOT NULL DEFAULT 0,
  uploaded_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_event_photos_event_sort ON public.event_photos (event_id, sort_order, created_at);

CREATE OR REPLACE FUNCTION public.enforce_event_photo_cap()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_count int;
BEGIN
  SELECT count(*)::int INTO v_count
  FROM public.event_photos
  WHERE event_id = NEW.event_id;

  IF v_count >= 40 THEN
    RAISE EXCEPTION 'Maximum 40 photos allowed per event';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_event_photo_cap ON public.event_photos;
CREATE TRIGGER trg_event_photo_cap
  BEFORE INSERT ON public.event_photos
  FOR EACH ROW EXECUTE FUNCTION public.enforce_event_photo_cap();

REVOKE ALL ON FUNCTION public.enforce_event_photo_cap() FROM PUBLIC;

-- 2. Wadi Booking Calendar
CREATE TABLE IF NOT EXISTS public.wadi_dates (
  date date PRIMARY KEY,
  status public.wadi_status NOT NULL DEFAULT 'free',
  reason text,
  event_name text,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_wadi_dates_updated_at ON public.wadi_dates;
CREATE TRIGGER trg_wadi_dates_updated_at
  BEFORE UPDATE ON public.wadi_dates
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- 3. Notices & Notice Reads
CREATE TABLE IF NOT EXISTS public.notices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title_en text NOT NULL,
  title_gu text NOT NULL,
  title_hi text NOT NULL,
  body_en text NOT NULL,
  body_gu text NOT NULL,
  body_hi text NOT NULL,
  pinned boolean NOT NULL DEFAULT false,
  expires_at timestamptz,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_notices_pinned_created ON public.notices (pinned DESC, created_at DESC);

DROP TRIGGER IF EXISTS trg_notices_updated_at ON public.notices;
CREATE TRIGGER trg_notices_updated_at
  BEFORE UPDATE ON public.notices
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

CREATE TABLE IF NOT EXISTS public.notice_reads (
  notice_id uuid NOT NULL REFERENCES public.notices(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  read_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (notice_id, profile_id)
);

-- 4. Festival Banners, Quick Links, Editable Pages
CREATE TABLE IF NOT EXISTS public.banners (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  text_en text NOT NULL,
  text_gu text NOT NULL,
  text_hi text NOT NULL,
  image_url text,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.quick_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title_en text NOT NULL,
  title_gu text NOT NULL,
  title_hi text NOT NULL,
  url text NOT NULL,
  category text NOT NULL DEFAULT 'general',
  sort_order int NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.pages (
  slug text PRIMARY KEY,
  title_en text NOT NULL,
  title_gu text NOT NULL,
  title_hi text NOT NULL,
  body_en text NOT NULL,
  body_gu text NOT NULL,
  body_hi text NOT NULL,
  is_public boolean NOT NULL DEFAULT true,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

DROP TRIGGER IF EXISTS trg_pages_updated_at ON public.pages;
CREATE TRIGGER trg_pages_updated_at
  BEFORE UPDATE ON public.pages
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Seed default CMS pages + public app_settings for Wadi & contact
INSERT INTO public.pages (slug, title_en, title_gu, title_hi, body_en, body_gu, body_hi, is_public)
VALUES
  (
    'wadi-rules',
    'Samaj Wadi Rules & Booking Guidelines',
    'સમાજ વાડી નિયમો અને બુકિંગ માર્ગદર્શિકા',
    'समाज वाडी नियम और बुकिंग दिशानिर्देश',
    E'## Booking & Usage Rules\n- Bookings are coordinated strictly through the designated Samaj Wadi Manager.\n- Maintain cleanliness across halls, kitchen, and courtyard.\n- Sound and music must comply with Hubballi municipal timings (stop by 10:00 PM).\n- Hand over keys and inventory cleanly after the function.',
    E'## બુકિંગ અને ઉપયોગના નિયમો\n- વાડી બુકિંગ ફક્ત નિયુક્ત સમાજ વાડી મેનેજર દ્વારા જ કરવામાં આવે છે.\n- હોલ, રસોડું અને પરિસરમાં સ્વચ્છતા જાળવવી.\n- રાત્રે ૧૦:૦૦ વાગ્યા પછી લાઉડસ્પીકર બંધ રાખવા.\n- કાર્યક્રમ પછી ચાવી અને સામાન વ્યવસ્થિત પરત કરવો.',
    E'## बुकिंग और उपयोग नियम\n- वाडी बुकिंग केवल निर्धारित समाज वाडी प्रबंधक के माध्यम से ही की जाती है।\n- हॉल, रसोई और परिसर में स्वच्छता बनाए रखें।\n- रात 10:00 बजे के बाद लाउडस्पीकर बंद रखें।\n- कार्यक्रम के बाद चाबी और सामग्री व्यवस्थित सौंपें।',
    true
  ),
  (
    'privacy',
    'Privacy Policy',
    'ગોપનીયતા નીતિ',
    'गोपनीयता नीति',
    E'## Privacy Commitment\nHubli Patidar Connect stores verified member and family records securely in Supabase with strict row-level security.\n- Personal phone numbers marked hidden are restricted to administrators and managers.\n- Private family details (birth dates, anniversaries, home notes) are visible only within your verified family.',
    E'## ગોપનીયતા પ્રતિબદ્ધતા\nહુબલી પાટીદાર કનેક્ટ ચકાસાયેલ સભ્યો અને કુટુંબની માહિતી સુરક્ષિત રીતે સંગ્રહિત કરે છે.\n- છુપાવેલ ફોન નંબર ફક્ત એડમિન અને મેનેજર જોઈ શકે છે.\n- જન્મ તારીખ અને ઘરની ખાનગી વિગતો ફક્ત તમારા કુટુંબ પૂરતી મર્યાદિત છે.',
    E'## गोपनीयता प्रतिबद्धता\nहुबली पाटीदार कनेक्ट सत्यापित सदस्य और पारिवारिक जानकारी सुरक्षित रूप से संग्रहीत करता है।\n- छिपाए गए फोन नंबर केवल एडमिन और प्रबंधक देख सकते हैं।\n- जन्मतिथि और निजी विवरण केवल आपके परिवार तक सीमित रहते हैं।',
    true
  ),
  (
    'terms',
    'Terms of Community Use',
    'સમુદાય ઉપયોગની શરતો',
    'समुदाय उपयोग की शर्तें',
    E'## Terms of Use\n- Access to the member directory and family trees is exclusively for verified Hubli Patidar Samaj families.\n- Member phone numbers and business details must not be scraped or used for unsolicited marketing.\n- Administrators may suspend accounts that misuse community information.',
    E'## ઉપયોગની શરતો\n- સભ્ય ડિરેક્ટરી અને કુટુંબ વૃક્ષનો ઉપયોગ ફક્ત ચકાસાયેલ સમાજ પરિવારો માટે જ છે.\n- સભ્યોના ફોન નંબરનો દુરુપયોગ કે અનધિકૃત પ્રચાર વર્જિત છે.',
    E'## उपयोग की शर्तें\n- सदस्य निर्देशिका और परिवार वृक्ष का उपयोग केवल सत्यापित समाज परिवारों के लिए है।\n- सदस्यों के फोन नंबर का दुरुपयोग या अनधिकृत प्रचार निषिद्ध है।',
    true
  )
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.app_settings (key, value, is_public)
VALUES
  ('wadi_manager_name', '"Samaj Wadi Office"'::jsonb, true),
  ('wadi_manager_phone', '""'::jsonb, true),
  ('wadi_address', '"Hubli Patidar Samaj Wadi, Hubballi, Karnataka"'::jsonb, true),
  ('public_contact_email', '""'::jsonb, true),
  ('public_contact_phone', '""'::jsonb, true)
ON CONFLICT (key) DO NOTHING;

-- 5. Storage bucket: event-photos (manager/admin uploads only)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('event-photos', 'event-photos', true, 5242880, ARRAY['image/webp', 'image/jpeg', 'image/png'])
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "event_photos_bucket_public_read" ON storage.objects;
CREATE POLICY "event_photos_bucket_public_read"
  ON storage.objects FOR SELECT TO public
  USING (bucket_id = 'event-photos');

DROP POLICY IF EXISTS "event_photos_bucket_staff_insert" ON storage.objects;
CREATE POLICY "event_photos_bucket_staff_insert"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'event-photos' AND public.is_manager_or_admin());

DROP POLICY IF EXISTS "event_photos_bucket_staff_delete" ON storage.objects;
CREATE POLICY "event_photos_bucket_staff_delete"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'event-photos' AND public.is_manager_or_admin());

-- 6. RLS & Explicit GRANTs on all Phase 4 tables
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_photos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wadi_dates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notice_reads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.banners ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quick_links ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pages ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.events FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.event_photos FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.wadi_dates FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.notices FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.notice_reads FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.banners FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.quick_links FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.pages FROM PUBLIC, anon, authenticated;

-- Publicly readable tables (ONLY is_public = true rows visible to anon)
GRANT SELECT ON public.events TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.events TO authenticated;

GRANT SELECT ON public.event_photos TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.event_photos TO authenticated;

GRANT SELECT ON public.pages TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.pages TO authenticated;

-- Private member-only tables (NO anon grants)
GRANT SELECT, INSERT, UPDATE, DELETE ON public.wadi_dates TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notices TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.notice_reads TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.banners TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.quick_links TO authenticated;

-- Policies: events
DROP POLICY IF EXISTS "events_anon_public_read" ON public.events;
CREATE POLICY "events_anon_public_read"
  ON public.events FOR SELECT TO anon
  USING (is_public = true);

DROP POLICY IF EXISTS "events_auth_read" ON public.events;
CREATE POLICY "events_auth_read"
  ON public.events FOR SELECT TO authenticated
  USING (public.is_approved() OR public.is_manager_or_admin() OR is_public = true);

DROP POLICY IF EXISTS "events_staff_insert" ON public.events;
CREATE POLICY "events_staff_insert"
  ON public.events FOR INSERT TO authenticated
  WITH CHECK (public.is_manager_or_admin());

DROP POLICY IF EXISTS "events_staff_update" ON public.events;
CREATE POLICY "events_staff_update"
  ON public.events FOR UPDATE TO authenticated
  USING (public.is_manager_or_admin())
  WITH CHECK (public.is_manager_or_admin());

DROP POLICY IF EXISTS "events_staff_delete" ON public.events;
CREATE POLICY "events_staff_delete"
  ON public.events FOR DELETE TO authenticated
  USING (public.is_manager_or_admin());

-- Policies: event_photos
DROP POLICY IF EXISTS "event_photos_anon_public_read" ON public.event_photos;
CREATE POLICY "event_photos_anon_public_read"
  ON public.event_photos FOR SELECT TO anon
  USING (
    is_public = true
    AND EXISTS (SELECT 1 FROM public.events e WHERE e.id = event_id AND e.is_public = true)
  );

DROP POLICY IF EXISTS "event_photos_auth_read" ON public.event_photos;
CREATE POLICY "event_photos_auth_read"
  ON public.event_photos FOR SELECT TO authenticated
  USING (
    public.is_approved()
    OR public.is_manager_or_admin()
    OR (is_public = true AND EXISTS (SELECT 1 FROM public.events e WHERE e.id = event_id AND e.is_public = true))
  );

CREATE POLICY "event_photos_staff_insert"
  ON public.event_photos FOR INSERT TO authenticated
  WITH CHECK (public.is_manager_or_admin());

CREATE POLICY "event_photos_staff_update"
  ON public.event_photos FOR UPDATE TO authenticated
  USING (public.is_manager_or_admin())
  WITH CHECK (public.is_manager_or_admin());

CREATE POLICY "event_photos_staff_delete"
  ON public.event_photos FOR DELETE TO authenticated
  USING (public.is_manager_or_admin());

-- Policies: pages
DROP POLICY IF EXISTS "pages_anon_public_read" ON public.pages;
CREATE POLICY "pages_anon_public_read"
  ON public.pages FOR SELECT TO anon
  USING (is_public = true);

DROP POLICY IF EXISTS "pages_auth_read" ON public.pages;
CREATE POLICY "pages_auth_read"
  ON public.pages FOR SELECT TO authenticated
  USING (public.is_approved() OR public.is_manager_or_admin() OR is_public = true);

CREATE POLICY "pages_staff_insert"
  ON public.pages FOR INSERT TO authenticated
  WITH CHECK (public.is_manager_or_admin());

CREATE POLICY "pages_staff_update"
  ON public.pages FOR UPDATE TO authenticated
  USING (public.is_manager_or_admin())
  WITH CHECK (public.is_manager_or_admin());

CREATE POLICY "pages_staff_delete"
  ON public.pages FOR DELETE TO authenticated
  USING (public.is_manager_or_admin());

-- Policies: wadi_dates
CREATE POLICY "wadi_dates_approved_read"
  ON public.wadi_dates FOR SELECT TO authenticated
  USING (public.is_approved() OR public.is_manager_or_admin());

CREATE POLICY "wadi_dates_staff_insert"
  ON public.wadi_dates FOR INSERT TO authenticated
  WITH CHECK (public.is_manager_or_admin());

CREATE POLICY "wadi_dates_staff_update"
  ON public.wadi_dates FOR UPDATE TO authenticated
  USING (public.is_manager_or_admin())
  WITH CHECK (public.is_manager_or_admin());

CREATE POLICY "wadi_dates_staff_delete"
  ON public.wadi_dates FOR DELETE TO authenticated
  USING (public.is_manager_or_admin());

-- Policies: notices
CREATE POLICY "notices_approved_read"
  ON public.notices FOR SELECT TO authenticated
  USING (public.is_approved() OR public.is_manager_or_admin());

CREATE POLICY "notices_staff_insert"
  ON public.notices FOR INSERT TO authenticated
  WITH CHECK (public.is_manager_or_admin());

CREATE POLICY "notices_staff_update"
  ON public.notices FOR UPDATE TO authenticated
  USING (public.is_manager_or_admin())
  WITH CHECK (public.is_manager_or_admin());

CREATE POLICY "notices_staff_delete"
  ON public.notices FOR DELETE TO authenticated
  USING (public.is_manager_or_admin());

-- Policies: notice_reads (admin sees all names; users/managers see own row directly, stats via RPC)
CREATE POLICY "notice_reads_select"
  ON public.notice_reads FOR SELECT TO authenticated
  USING (profile_id = auth.uid() OR public.is_admin());

CREATE POLICY "notice_reads_insert"
  ON public.notice_reads FOR INSERT TO authenticated
  WITH CHECK (profile_id = auth.uid() AND public.is_approved());

CREATE POLICY "notice_reads_delete"
  ON public.notice_reads FOR DELETE TO authenticated
  USING (profile_id = auth.uid() OR public.is_admin());

-- Policies: banners & quick_links
CREATE POLICY "banners_approved_read"
  ON public.banners FOR SELECT TO authenticated
  USING (public.is_approved() OR public.is_manager_or_admin());

CREATE POLICY "banners_staff_insert"
  ON public.banners FOR INSERT TO authenticated
  WITH CHECK (public.is_manager_or_admin());

CREATE POLICY "banners_staff_update"
  ON public.banners FOR UPDATE TO authenticated
  USING (public.is_manager_or_admin())
  WITH CHECK (public.is_manager_or_admin());

CREATE POLICY "banners_staff_delete"
  ON public.banners FOR DELETE TO authenticated
  USING (public.is_manager_or_admin());

CREATE POLICY "quick_links_approved_read"
  ON public.quick_links FOR SELECT TO authenticated
  USING (public.is_approved() OR public.is_manager_or_admin());

CREATE POLICY "quick_links_staff_insert"
  ON public.quick_links FOR INSERT TO authenticated
  WITH CHECK (public.is_manager_or_admin());

CREATE POLICY "quick_links_staff_update"
  ON public.quick_links FOR UPDATE TO authenticated
  USING (public.is_manager_or_admin())
  WITH CHECK (public.is_manager_or_admin());

CREATE POLICY "quick_links_staff_delete"
  ON public.quick_links FOR DELETE TO authenticated
  USING (public.is_manager_or_admin());

-- Audit triggers on Phase 4 tables
DROP TRIGGER IF EXISTS trg_audit_events ON public.events;
CREATE TRIGGER trg_audit_events
  AFTER INSERT OR UPDATE OR DELETE ON public.events
  FOR EACH ROW EXECUTE FUNCTION public.audit_table_changes();

DROP TRIGGER IF EXISTS trg_audit_event_photos ON public.event_photos;
CREATE TRIGGER trg_audit_event_photos
  AFTER INSERT OR UPDATE OR DELETE ON public.event_photos
  FOR EACH ROW EXECUTE FUNCTION public.audit_table_changes();

DROP TRIGGER IF EXISTS trg_audit_wadi_dates ON public.wadi_dates;
CREATE TRIGGER trg_audit_wadi_dates
  AFTER INSERT OR UPDATE OR DELETE ON public.wadi_dates
  FOR EACH ROW EXECUTE FUNCTION public.audit_table_changes();

DROP TRIGGER IF EXISTS trg_audit_notices ON public.notices;
CREATE TRIGGER trg_audit_notices
  AFTER INSERT OR UPDATE OR DELETE ON public.notices
  FOR EACH ROW EXECUTE FUNCTION public.audit_table_changes();

DROP TRIGGER IF EXISTS trg_audit_banners ON public.banners;
CREATE TRIGGER trg_audit_banners
  AFTER INSERT OR UPDATE OR DELETE ON public.banners
  FOR EACH ROW EXECUTE FUNCTION public.audit_table_changes();

DROP TRIGGER IF EXISTS trg_audit_quick_links ON public.quick_links;
CREATE TRIGGER trg_audit_quick_links
  AFTER INSERT OR UPDATE OR DELETE ON public.quick_links
  FOR EACH ROW EXECUTE FUNCTION public.audit_table_changes();

DROP TRIGGER IF EXISTS trg_audit_pages ON public.pages;
CREATE TRIGGER trg_audit_pages
  AFTER INSERT OR UPDATE OR DELETE ON public.pages
  FOR EACH ROW EXECUTE FUNCTION public.audit_table_changes();

-- 7. RPC: Public committee entries ONLY (is_public = true, never leaks persons/contacts)
CREATE OR REPLACE FUNCTION public.get_public_committee()
RETURNS TABLE (
  id uuid,
  group_id text,
  group_name_en text,
  group_name_gu text,
  group_name_hi text,
  post_title text,
  person_name text,
  term_start date,
  term_end date,
  sort_order int
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT
    gp.id,
    gp.group_id,
    g.name_en AS group_name_en,
    g.name_gu AS group_name_gu,
    g.name_hi AS group_name_hi,
    gp.post_title,
    p.full_name AS person_name,
    gp.term_start,
    gp.term_end,
    gp.sort_order
  FROM public.group_posts gp
  JOIN public.groups g ON g.id = gp.group_id
  JOIN public.persons p ON p.id = gp.person_id
  WHERE gp.is_public = true
  ORDER BY g.sort_order ASC, gp.sort_order ASC;
$$;

REVOKE ALL ON FUNCTION public.get_public_committee() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_committee() TO anon, authenticated;

-- 8. RPC: Notice read stats for managers & admins (totals & percent; admin also sees reader names via notice_reads)
CREATE OR REPLACE FUNCTION public.get_notice_read_stats(p_notice_id uuid)
RETURNS TABLE (
  total_reads int,
  total_approved_members int,
  read_percent numeric
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_reads int;
  v_members int;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_manager_or_admin() THEN
    RAISE EXCEPTION 'Manager or admin access required';
  END IF;

  SELECT count(*)::int INTO v_reads FROM public.notice_reads WHERE notice_id = p_notice_id;
  SELECT count(*)::int INTO v_members FROM public.profiles WHERE status = 'approved';

  RETURN QUERY SELECT
    v_reads,
    v_members,
    CASE WHEN v_members = 0 THEN 0 ELSE round((v_reads::numeric / v_members::numeric) * 100, 1) END;
END;
$$;

REVOKE ALL ON FUNCTION public.get_notice_read_stats(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_notice_read_stats(uuid) TO authenticated;

-- 9. Extend search_all RPC with events, notices, quick_links (F20)
CREATE OR REPLACE FUNCTION public.search_all(p_query text, p_limit int DEFAULT 30)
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
SET search_path = public, pg_temp
AS $$
DECLARE
  v_q text := trim(COALESCE(p_query, ''));
  v_limit int := LEAST(GREATEST(COALESCE(p_limit, 30), 1), 60);
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_approved() THEN
    RAISE EXCEPTION 'Approved account required';
  END IF;

  IF length(v_q) < 2 THEN
    RETURN;
  END IF;

  RETURN QUERY
  SELECT * FROM (
    SELECT
      'person'::text AS entity_type,
      p.id::text AS entity_id,
      p.full_name AS title,
      COALESCE(p.full_name_local, p.area, p.occupation, '') AS subtitle,
      COALESCE(p.group_id, '') AS meta,
      GREATEST(
        extensions.similarity(p.full_name, v_q),
        extensions.similarity(COALESCE(p.full_name_local, ''), v_q),
        CASE WHEN p.full_name ILIKE '%' || v_q || '%' OR COALESCE(p.full_name_local, '') ILIKE '%' || v_q || '%' THEN 0.8 ELSE 0.0 END
      )::real AS score
    FROM public.persons p
    JOIN public.families f ON f.id = p.family_id
    WHERE f.status = 'approved'
      AND (
        p.full_name ILIKE '%' || v_q || '%'
        OR COALESCE(p.full_name_local, '') ILIKE '%' || v_q || '%'
        OR COALESCE(p.area, '') ILIKE '%' || v_q || '%'
        OR extensions.similarity(p.full_name, v_q) > 0.22
        OR extensions.similarity(COALESCE(p.full_name_local, ''), v_q) > 0.22
      )

    UNION ALL

    SELECT
      'firm'::text AS entity_type,
      fm.id::text AS entity_id,
      fm.firm_name AS title,
      fm.firm_type AS subtitle,
      COALESCE(fm.address, '') AS meta,
      GREATEST(
        extensions.similarity(fm.firm_name, v_q),
        CASE WHEN fm.firm_name ILIKE '%' || v_q || '%' OR fm.firm_type ILIKE '%' || v_q || '%' THEN 0.78 ELSE 0.0 END
      )::real AS score
    FROM public.firms fm
    WHERE fm.firm_name ILIKE '%' || v_q || '%'
       OR fm.firm_type ILIKE '%' || v_q || '%'
       OR extensions.similarity(fm.firm_name, v_q) > 0.25

    UNION ALL

    SELECT
      'group'::text AS entity_type,
      g.id AS entity_id,
      g.name_en AS title,
      g.name_gu || ' / ' || g.name_hi AS subtitle,
      'group'::text AS meta,
      0.75::real AS score
    FROM public.groups g
    WHERE g.name_en ILIKE '%' || v_q || '%'
       OR g.name_gu ILIKE '%' || v_q || '%'
       OR g.name_hi ILIKE '%' || v_q || '%'

    UNION ALL

    SELECT
      'event'::text AS entity_type,
      e.id::text AS entity_id,
      e.title_en AS title,
      e.title_gu || ' / ' || e.venue AS subtitle,
      to_char(e.starts_at, 'YYYY-MM-DD') AS meta,
      0.77::real AS score
    FROM public.events e
    WHERE e.title_en ILIKE '%' || v_q || '%'
       OR e.title_gu ILIKE '%' || v_q || '%'
       OR e.title_hi ILIKE '%' || v_q || '%'
       OR e.venue ILIKE '%' || v_q || '%'

    UNION ALL

    SELECT
      'notice'::text AS entity_type,
      n.id::text AS entity_id,
      n.title_en AS title,
      n.title_gu || ' / ' || n.title_hi AS subtitle,
      to_char(n.created_at, 'YYYY-MM-DD') AS meta,
      0.74::real AS score
    FROM public.notices n
    WHERE n.title_en ILIKE '%' || v_q || '%'
       OR n.title_gu ILIKE '%' || v_q || '%'
       OR n.title_hi ILIKE '%' || v_q || '%'

    UNION ALL

    SELECT
      'quick_link'::text AS entity_type,
      ql.id::text AS entity_id,
      ql.title_en AS title,
      ql.url AS subtitle,
      ql.category AS meta,
      0.72::real AS score
    FROM public.quick_links ql
    WHERE ql.is_active = true
      AND (
        ql.title_en ILIKE '%' || v_q || '%'
        OR ql.title_gu ILIKE '%' || v_q || '%'
        OR ql.title_hi ILIKE '%' || v_q || '%'
      )
  ) combined
  ORDER BY combined.score DESC, combined.title ASC
  LIMIT v_limit;
END;
$$;

REVOKE ALL ON FUNCTION public.search_all(text, int) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.search_all(text, int) TO authenticated;
