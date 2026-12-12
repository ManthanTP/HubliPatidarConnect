-- Phase 4 RLS Tests: Events (public vs private), 40-photo cap, Wadi, Notices & Public Committee
BEGIN;

SELECT plan(7);

DO $$
DECLARE
  v_user_uid uuid := '44111111-1111-1111-1111-111111111111';
  v_mgr_uid uuid := '44222222-2222-2222-2222-222222222222';
  v_pub_ev uuid := 'e4000000-0000-0000-0000-000000000001';
  v_priv_ev uuid := 'e4000000-0000-0000-0000-000000000002';
  i int;
BEGIN
  INSERT INTO auth.users (id, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, aud, role)
  VALUES
    (v_user_uid, 'u4@test.local', 'x', now(), '{"provider":"email","providers":["email"]}', '{}', 'authenticated', 'authenticated'),
    (v_mgr_uid, 'm4@test.local', 'x', now(), '{"provider":"email","providers":["email"]}', '{}', 'authenticated', 'authenticated')
  ON CONFLICT (id) DO NOTHING;

  PERFORM set_config('app.bypass_profile_guard', 'on', true);
  UPDATE public.profiles SET status = 'approved', role = 'user' WHERE id = v_user_uid;
  UPDATE public.profiles SET status = 'approved', role = 'manager' WHERE id = v_mgr_uid;
  PERFORM set_config('app.bypass_profile_guard', 'off', true);

  INSERT INTO public.events (id, slug, title_en, title_gu, title_hi, starts_at, venue, is_public)
  VALUES
    (v_pub_ev, 'public-test-event', 'Public Utsav', 'જાહેર ઉત્સવ', 'सार्वजनिक उत्सव', now() + interval '5 days', 'Samaj Wadi', true),
    (v_priv_ev, 'private-test-event', 'Members Meet', 'સભ્યોની બેઠક', 'सदस्य बैठक', now() + interval '7 days', 'Samaj Hall', false)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.wadi_dates (date, status, reason) VALUES
    (current_date + 10, 'booked', 'Patel Wedding')
  ON CONFLICT (date) DO NOTHING;

  FOR i IN 1..40 LOOP
    INSERT INTO public.event_photos (event_id, photo_url, thumbnail_url, is_public)
    VALUES (v_pub_ev, 'https://example.com/' || i || '.webp', 'https://example.com/t' || i || '.webp', true);
  END LOOP;
END;
$$;

-- 1. Anon sees ONLY is_public events
SET LOCAL ROLE anon;
SELECT is(
  (SELECT count(*)::int FROM public.events),
  1,
  'Anon sees only is_public = true events'
);

-- 2. Anon cannot query wadi_dates directly (no grant)
SELECT throws_ok(
  $$SELECT count(*) FROM public.wadi_dates$$,
  '42501',
  NULL,
  'Anon has zero table privileges on wadi_dates'
);

-- 3. Regular user cannot update wadi_dates or create events
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claims', '{"sub":"44111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

SELECT is(
  (SELECT count(*)::int FROM public.events),
  2,
  'Approved user sees both public and member events'
);

SELECT throws_ok(
  $$INSERT INTO public.events (slug, title_en, title_gu, title_hi, starts_at, venue) VALUES ('evil', 'Evil', 'E', 'E', now(), 'V')$$,
  '42501',
  NULL,
  'Regular member blocked from inserting events'
);

SELECT throws_ok(
  $$INSERT INTO public.wadi_dates (date, status) VALUES (current_date + 20, 'unavailable')$$,
  '42501',
  NULL,
  'Regular member blocked from editing wadi_dates'
);

-- 4. Manager cannot add a 41st photo to an event (40-photo cap trigger)
SELECT set_config('request.jwt.claims', '{"sub":"44222222-2222-2222-2222-222222222222","role":"authenticated"}', true);

SELECT throws_ok(
  $$INSERT INTO public.event_photos (event_id, photo_url, thumbnail_url) VALUES ('e4000000-0000-0000-0000-000000000001'::uuid, 'https://example.com/41.webp', 'https://example.com/t41.webp')$$,
  NULL,
  'Maximum 40 photos allowed per event',
  'Enforces max 40 photos per event trigger'
);

-- 5. Manager can mark wadi dates booked/unavailable
SELECT lives_ok(
  $$INSERT INTO public.wadi_dates (date, status, reason) VALUES (current_date + 21, 'unavailable', 'Maintenance')$$,
  'Manager can mark wadi_dates unavailable'
);

RESET ROLE;

SELECT * FROM finish();
ROLLBACK;
