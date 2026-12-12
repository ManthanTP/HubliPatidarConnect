import { supabase } from '@/lib/supabase';

/**
 * Triggers the Vercel public website rebuild Edge Function after a manager or admin
 * modifies public events, event photos, committee posts, or CMS pages.
 */
export async function triggerPublicSiteRebuild(): Promise<void> {
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.access_token) return;
    await supabase.functions.invoke('trigger-deploy-hook', {
      headers: { Authorization: `Bearer ${session.access_token}` },
    });
  } catch {
    // Non-blocking: nightly rebuild also refreshes public content automatically
  }
}
