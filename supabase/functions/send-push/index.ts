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

function base64UrlEncode(data: Uint8Array): string {
  let bin = '';
  for (const b of data) {
    bin += String.fromCharCode(b);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

async function getFcmAccessToken(serviceAccountJson: string): Promise<{
  accessToken: string;
  projectId: string;
}> {
  const sa = JSON.parse(serviceAccountJson) as {
    project_id: string;
    client_email: string;
    private_key: string;
  };
  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(
    new TextEncoder().encode(JSON.stringify({ alg: 'RS256', typ: 'JWT' })),
  );
  const claim = base64UrlEncode(
    new TextEncoder().encode(
      JSON.stringify({
        iss: sa.client_email,
        scope: 'https://www.googleapis.com/auth/firebase.messaging',
        aud: 'https://oauth2.googleapis.com/token',
        iat: now,
        exp: now + 3600,
      }),
    ),
  );

  const pemBody = sa.private_key
    .replace(/-----BEGIN PRIVATE KEY-----/g, '')
    .replace(/-----END PRIVATE KEY-----/g, '')
    .replace(/\s+/g, '');
  const binaryDer = Uint8Array.from(atob(pemBody), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey(
    'pkcs8',
    binaryDer,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign'],
  );

  const signingInput = `${header}.${claim}`;
  const sig = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    key,
    new TextEncoder().encode(signingInput),
  );
  const jwt = `${signingInput}.${base64UrlEncode(new Uint8Array(sig))}`;

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: jwt,
    }),
  });
  if (!tokenRes.ok) {
    throw new Error(`OAuth token exchange failed: ${String(tokenRes.status)}`);
  }
  const tokenData = (await tokenRes.json()) as { access_token: string };
  return { accessToken: tokenData.access_token, projectId: sa.project_id };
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
  const fcmServiceAccount = Deno.env.get('FCM_SERVICE_ACCOUNT');

  if (!supabaseUrl || !anonKey || !serviceRoleKey) {
    return jsonResponse(500, { error: 'Supabase configuration incomplete' });
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return jsonResponse(401, { error: 'Missing Authorization header' });
  }
  const token = authHeader.slice('Bearer '.length).trim();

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

  const { data: callerProfile } = await adminClient
    .from('profiles')
    .select('role, status')
    .eq('id', caller.id)
    .single();

  if (
    !callerProfile ||
    callerProfile.status !== 'approved' ||
    (callerProfile.role !== 'manager' && callerProfile.role !== 'admin')
  ) {
    return jsonResponse(403, { error: 'Forbidden: approved manager or admin required' });
  }

  let body: {
    targetProfileId?: string;
    title?: string;
    message?: string;
    route?: string;
  };
  try {
    body = (await req.json()) as typeof body;
  } catch {
    return jsonResponse(400, { error: 'Invalid JSON body' });
  }

  if (!body.title?.trim() || !body.message?.trim()) {
    return jsonResponse(400, { error: 'title and message are required' });
  }

  if (!fcmServiceAccount) {
    return jsonResponse(200, {
      ok: true,
      sent: 0,
      reason: 'FCM_SERVICE_ACCOUNT secret not configured yet',
    });
  }

  let tokenQuery = adminClient.from('device_tokens').select('token, profile_id');
  if (body.targetProfileId) {
    tokenQuery = tokenQuery.eq('profile_id', body.targetProfileId);
  }
  const { data: tokens } = await tokenQuery;
  if (!tokens || tokens.length === 0) {
    return jsonResponse(200, { ok: true, sent: 0 });
  }

  const { accessToken, projectId } = await getFcmAccessToken(fcmServiceAccount);
  let sent = 0;

  for (const row of tokens) {
    const fcmRes = await fetch(
      `https://fcm.googleapis.com/v1/projects/${projectId}/messages:send`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          message: {
            token: row.token,
            notification: {
              title: body.title.trim(),
              body: body.message.trim(),
            },
            data: {
              route: body.route ?? '/app',
            },
          },
        }),
      },
    );
    if (fcmRes.ok) sent += 1;
  }

  return jsonResponse(200, { ok: true, sent });
});
