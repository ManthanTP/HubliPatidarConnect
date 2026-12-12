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

  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return jsonResponse(500, { error: 'Server configuration incomplete' });
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return jsonResponse(401, { error: 'Missing Authorization header' });
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return jsonResponse(401, { error: 'Invalid Authorization header' });
  }

  // Verify caller explicitly via auth.getUser(token) (works with sb_publishable_ keys & --no-verify-jwt)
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

  // Check caller's role and status in profiles (never JWT metadata)
  const { data: callerProfile, error: profileError } = await adminClient
    .from('profiles')
    .select('role, status')
    .eq('id', caller.id)
    .single();

  if (
    profileError ||
    !callerProfile ||
    callerProfile.role !== 'admin' ||
    callerProfile.status !== 'approved'
  ) {
    return jsonResponse(403, { error: 'Forbidden: approved admin role required' });
  }

  let payload: { targetUserId?: string; temporaryPassword?: string };
  try {
    payload = (await req.json()) as { targetUserId?: string; temporaryPassword?: string };
  } catch {
    return jsonResponse(400, { error: 'Invalid JSON request body' });
  }

  const targetUserId = payload.targetUserId?.trim();
  const temporaryPassword = payload.temporaryPassword;

  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!targetUserId || !uuidRegex.test(targetUserId)) {
    return jsonResponse(400, { error: 'Valid targetUserId UUID is required' });
  }
  if (!temporaryPassword || temporaryPassword.length < 8) {
    return jsonResponse(400, { error: 'Temporary password must be at least 8 characters' });
  }
  if (targetUserId === caller.id) {
    return jsonResponse(400, { error: 'Cannot reset your own password through this endpoint' });
  }

  const { error: updateAuthError } = await adminClient.auth.admin.updateUserById(targetUserId, {
    password: temporaryPassword,
  });

  if (updateAuthError) {
    return jsonResponse(400, { error: updateAuthError.message });
  }

  const { error: updateProfileError } = await adminClient
    .from('profiles')
    .update({ must_change_password: true })
    .eq('id', targetUserId);

  if (updateProfileError) {
    return jsonResponse(500, { error: 'Password updated, but failed to flag profile' });
  }

  // Record audit entry (never log temporaryPassword value)
  await adminClient.from('audit_log').insert({
    actor_id: caller.id,
    action: 'admin_reset_password',
    entity: 'profiles',
    entity_id: targetUserId,
    after: { must_change_password: true },
  });

  return jsonResponse(200, { ok: true, targetUserId });
});
