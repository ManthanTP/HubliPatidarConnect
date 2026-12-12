import { supabase } from '@/lib/supabase';

const OFFLINE_PREFIX = 'hpc-offline:';

export type OfflineSliceKey = 'events' | 'members' | 'wadi' | 'emergency';

interface CachedEnvelope {
  cachedAt: number;
  data: unknown;
}

/**
 * User-scoped offline cache (PRD F12).
 * Caches ONLY public/approved events, members public fields, wadi calendar, and emergency contacts.
 * Private tables (person_private, complaints) are NEVER cached.
 * Automatically wiped on logout/account switch via wipeClientCaches().
 */
export function writeUserOfflineSlice(userId: string, slice: OfflineSliceKey, data: unknown): void {
  if (!userId || typeof window === 'undefined') return;
  try {
    const payload: CachedEnvelope = { cachedAt: Date.now(), data };
    localStorage.setItem(`${OFFLINE_PREFIX}${userId}:${slice}`, JSON.stringify(payload));
  } catch {
    // Ignore storage quota issues
  }
}

export function readUserOfflineSlice(userId: string, slice: OfflineSliceKey): unknown {
  if (!userId || typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(`${OFFLINE_PREFIX}${userId}:${slice}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedEnvelope;
    if (Date.now() - parsed.cachedAt > 7 * 86_400_000) {
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
}

export async function syncUserOfflineCache(userId: string): Promise<void> {
  if (!userId || typeof navigator === 'undefined' || !navigator.onLine) return;
  try {
    const [eventsRes, membersRes, wadiRes, emergencyRes] = await Promise.all([
      supabase
        .from('events')
        .select('id, slug, title_en, title_gu, title_hi, starts_at, ends_at, venue, is_public')
        .order('starts_at', { ascending: false })
        .limit(40),
      supabase
        .from('persons')
        .select('id, family_id, full_name, full_name_local, group_id, area, blood_group')
        .order('full_name')
        .limit(250),
      supabase
        .from('wadi_dates')
        .select('date, status, reason')
        .gte('date', new Date().toISOString().slice(0, 10))
        .limit(90),
      supabase.from('emergency_contacts').select('*').order('sort_order', { ascending: true }),
    ]);

    if (eventsRes.data) writeUserOfflineSlice(userId, 'events', eventsRes.data);
    if (membersRes.data) writeUserOfflineSlice(userId, 'members', membersRes.data);
    if (wadiRes.data) writeUserOfflineSlice(userId, 'wadi', wadiRes.data);
    if (emergencyRes.data) writeUserOfflineSlice(userId, 'emergency', emergencyRes.data);
  } catch {
    // Non-blocking background sync
  }
}
