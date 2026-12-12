import { createClient } from 'npm:@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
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
  const deployHookUrl = Deno.env.get('DEPLOY_HOOK_URL');

  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return jsonResponse(500, { error: 'Supabase configuration incomplete' });
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return jsonResponse(401, { error: 'Missing Authorization header' });
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return jsonResponse(401, { error: 'Invalid Authorization header' });
  }

  const userClient = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const {
    data: { user: caller },
    error: userError,
  } = await userClient.auth.getUser(token);
  if (userError || !caller) {
    return jsonResponse(401, { error: 'Invalid or expired access token' });
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: callerProfile, error: profileError } = await adminClient
    .from('profiles')
    .select('role, status')
    .eq('id', caller.id)
    .single();

  if (
    profileError ||
    !callerProfile ||
    callerProfile.status !== 'approved' ||
    (callerProfile.role !== 'manager' && callerProfile.role !== 'admin')
  ) {
    return jsonResponse(403, { error: 'Forbidden: approved manager or admin required' });
  }

  if (!deployHookUrl) {
    return jsonResponse(200, {
      ok: true,
      triggered: false,
      reason: 'DEPLOY_HOOK_URL secret is not configured yet',
    });
  }

  const hookRes = await fetch(deployHookUrl, { method: 'POST' });
  if (!hookRes.ok) {
    return jsonResponse(502, {
      error: `Deploy hook returned HTTP ${String(hookRes.status)}`,
    });
  }

  await adminClient.from('audit_log').insert({
    actor_id: caller.id,
    action: 'trigger_deploy_hook',
    entity: 'public_site',
    entity_id: 'vercel_rebuild',
    after: { triggered: true },
  });

  return jsonResponse(200, { ok: true, triggered: true });
});
