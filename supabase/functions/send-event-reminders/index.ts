import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-cron-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function jsonResponse(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }
  if (req.method !== 'POST') {
    return jsonResponse(405, { error: 'Method not allowed' });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? Deno.env.get('SUPABASE_PUBLISHABLE_KEY');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const cronSecret = Deno.env.get('REMINDER_CRON_SECRET');

  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return jsonResponse(500, { error: 'Server configuration incomplete' });
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Authorize either cron secret OR approved admin bearer token
  const headerCron = req.headers.get('x-cron-secret');
  const isValidCron = Boolean(cronSecret && headerCron && headerCron === cronSecret);

  if (!isValidCron) {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return jsonResponse(401, { error: 'Unauthorized' });
    }
    const token = authHeader.slice('Bearer '.length).trim();
    const userClient = createClient(supabaseUrl, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const {
      data: { user: caller },
      error: userErr,
    } = await userClient.auth.getUser(token);
    if (userErr || !caller) {
      return jsonResponse(401, { error: 'Invalid token' });
    }
    const { data: callerProfile } = await adminClient
      .from('profiles')
      .select('role, status')
      .eq('id', caller.id)
      .single();
    if (!callerProfile || callerProfile.status !== 'approved' || callerProfile.role !== 'admin') {
      return jsonResponse(403, { error: 'Admin access required' });
    }
  }

  const now = Date.now();
  const in26h = new Date(now + 26 * 3_600_000).toISOString();
  const nowIso = new Date(now).toISOString();

  const { data: upcomingEvents } = await adminClient
    .from('events')
    .select('id, title_en, starts_at, venue')
    .gte('starts_at', nowIso)
    .lte('starts_at', in26h);

  const { data: optedInProfiles } = await adminClient
    .from('profiles')
    .select('id')
    .eq('status', 'approved')
    .eq('reminders_on', true);

  const profileIds = new Set((optedInProfiles ?? []).map((p) => p.id));
  const { data: deviceTokens } = await adminClient
    .from('device_tokens')
    .select('token, profile_id');

  const eligibleTokens = (deviceTokens ?? []).filter((d) => profileIds.has(d.profile_id));

  let processed = 0;
  for (const ev of upcomingEvents ?? []) {
    const diffHours = (new Date(ev.starts_at).getTime() - now) / 3_600_000;
    const windowKey = diffHours <= 2.5 ? '2h' : diffHours >= 22 && diffHours <= 26 ? '24h' : null;
    if (!windowKey) continue;

    // Duplicate-notification guard via primary key (event_id, window_key)
    const { error: lockErr } = await adminClient
      .from('event_reminders')
      .insert({ event_id: ev.id, window_key: windowKey });
    if (lockErr) {
      continue;
    }
    processed += 1;
  }

  return jsonResponse(200, {
    ok: true,
    remindersLocked: processed,
    eligibleDeviceCount: eligibleTokens.length,
  });
});
