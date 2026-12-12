import { createClient } from 'npm:@supabase/supabase-js@2';
import JSZip from 'npm:jszip@3.10.1';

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

// Tables exported in ZIP backup (never auth secrets, never staff_invites hashes)
const EXPORT_TABLES = [
  'families',
  'groups',
  'subgroups',
  'subgroup_members',
  'group_posts',
  'persons',
  'person_contacts',
  'person_private',
  'profiles',
  'firms',
  'events',
  'event_photos',
  'wadi_dates',
  'notices',
  'banners',
  'quick_links',
  'pages',
  'emergency_contacts',
  'complaints',
  'board_posts',
  'app_settings',
  'audit_log',
] as const;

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

  const userClient = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const {
    data: { user: caller },
    error: userErr,
  } = await userClient.auth.getUser(token);
  if (userErr || !caller) {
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

  if (!callerProfile || callerProfile.status !== 'approved' || callerProfile.role !== 'admin') {
    return jsonResponse(403, { error: 'Forbidden: approved admin role required' });
  }

  const zip = new JSZip();
  for (const table of EXPORT_TABLES) {
    const { data, error } = await adminClient.from(table).select('*').limit(10000);
    if (!error && data) {
      zip.file(`${table}.json`, JSON.stringify(data, null, 2));
    }
  }
  zip.file(
    'manifest.json',
    JSON.stringify({ exportedAt: new Date().toISOString(), tables: EXPORT_TABLES }, null, 2),
  );

  await adminClient.from('audit_log').insert({
    actor_id: caller.id,
    action: 'admin_export_backup',
    entity: 'database',
    entity_id: 'zip_export',
    after: { table_count: EXPORT_TABLES.length },
  });

  const zipBytes = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });

  return new Response(zipBytes, {
    status: 200,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/zip',
      'Content-Disposition': `attachment; filename="hpc-backup-${new Date().toISOString().slice(0, 10)}.zip"`,
    },
  });
});
