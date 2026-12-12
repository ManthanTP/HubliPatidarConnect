import { isSupabaseConfigured, supabase } from '@/lib/supabase';

export const APP_VERSION = '0.1.0';

export interface ForcedUpdateStatus {
  updateRequired: boolean;
  latestVersion: string | null;
  minVersion: string | null;
  apkUrl: string | null;
  message: string | null;
}

export function compareSemver(a: string, b: string): number {
  const parse = (v: string) =>
    v
      .replace(/^v/i, '')
      .split('.')
      .map((part) => Number.parseInt(part, 10) || 0);
  const pa = parse(a);
  const pb = parse(b);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i += 1) {
    const va = pa[i] ?? 0;
    const vb = pb[i] ?? 0;
    if (va < vb) return -1;
    if (va > vb) return 1;
  }
  return 0;
}

export async function checkForcedAppUpdate(): Promise<ForcedUpdateStatus> {
  // Fail open if offline or Supabase is not configured (PRD F35)
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return {
      updateRequired: false,
      latestVersion: null,
      minVersion: null,
      apkUrl: null,
      message: null,
    };
  }
  if (!isSupabaseConfigured()) {
    return {
      updateRequired: false,
      latestVersion: null,
      minVersion: null,
      apkUrl: null,
      message: null,
    };
  }

  try {
    const { data, error } = await supabase
      .from('app_settings')
      .select('key, value')
      .in('key', ['min_version', 'latest_version', 'apk_url', 'update_message']);

    if (error) {
      return {
        updateRequired: false,
        latestVersion: null,
        minVersion: null,
        apkUrl: null,
        message: null,
      };
    }

    const map = new Map<string, string>();
    for (const row of data) {
      if (typeof row.value === 'string') {
        map.set(row.key, row.value);
      } else if (row.value && typeof row.value === 'object' && 'value' in row.value) {
        const inner = (row.value as { value?: unknown }).value;
        if (typeof inner === 'string') {
          map.set(row.key, inner);
        }
      }
    }

    const minVersion = map.get('min_version') ?? null;
    const latestVersion = map.get('latest_version') ?? null;
    const apkUrl = map.get('apk_url') ?? null;
    const message = map.get('update_message') ?? null;

    const updateRequired =
      minVersion !== null && minVersion.length > 0 && compareSemver(APP_VERSION, minVersion) < 0;

    return {
      updateRequired,
      latestVersion,
      minVersion,
      apkUrl,
      message,
    };
  } catch {
    return {
      updateRequired: false,
      latestVersion: null,
      minVersion: null,
      apkUrl: null,
      message: null,
    };
  }
}
