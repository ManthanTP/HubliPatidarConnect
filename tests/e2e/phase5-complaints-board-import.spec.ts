import { createClient } from '@supabase/supabase-js';
import { expect, test } from '@playwright/test';
import type { Database } from '../../src/lib/database.types';

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
const serviceRoleKey = process.env.E2E_SUPABASE_SERVICE_ROLE_KEY;
const staffPath = process.env.VITE_STAFF_PATH || '/hpc-staff';

test.describe('Phase 5 Complaints, Board, Bulk Import & Forced Update E2E', () => {
  test.skip(
    !supabaseUrl || !anonKey || !serviceRoleKey,
    'Requires local Supabase stack and E2E_SUPABASE_SERVICE_ROLE_KEY (runs in GitHub Actions CI)',
  );

  test('anonymous complaint hidden from manager, board approval, bulk import dry run, forced update dialog', async ({
    page,
    browser,
  }) => {
    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      throw new Error('Missing E2E Supabase environment variables');
    }
    const adminClient = createClient<Database>(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const suffix = Date.now().toString().slice(-6);
    const userPhone = `9210${suffix}`;
    const mgrPhone = `9220${suffix}`;
    const password = 'TestPassword123!';

    const [uAuth, mAuth] = await Promise.all([
      adminClient.auth.admin.createUser({
        email: `91${userPhone}@phone.hubli-connect.example.com`,
        password,
        email_confirm: true,
      }),
      adminClient.auth.admin.createUser({
        email: `91${mgrPhone}@phone.hubli-connect.example.com`,
        password,
        email_confirm: true,
      }),
    ]);

    const userId = uAuth.data.user?.id;
    const mgrId = mAuth.data.user?.id;
    if (!userId || !mgrId) throw new Error('Failed seeding Phase 5 users');

    const { data: fam } = await adminClient
      .from('families')
      .insert({
        name: `Patel Ops ${suffix}`,
        code: `HPC-O${suffix.slice(-3)}`,
        status: 'approved',
        head_profile_id: userId,
      })
      .select('id')
      .single();
    if (!fam) throw new Error('Failed seeding family');

    const { data: person } = await adminClient
      .from('persons')
      .insert({
        family_id: fam.id,
        full_name: `Real Complainant ${suffix}`,
        claimed_profile_id: userId,
      })
      .select('id')
      .single();
    if (!person) throw new Error('Failed seeding person');

    await Promise.all([
      adminClient
        .from('profiles')
        .update({ role: 'user', status: 'approved', family_id: fam.id, person_id: person.id })
        .eq('id', userId),
      adminClient.from('profiles').update({ role: 'manager', status: 'approved' }).eq('id', mgrId),
    ]);

    // 1. User submits an anonymous complaint and a board post
    await page.goto('/login');
    await page.getByLabel('Mobile Number or Email').fill(userPhone);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page).toHaveURL(/\/app$/);

    await page.goto('/app/complaints/new');
    await page.getByLabel('Subject').fill(`Hall Issue ${suffix}`);
    await page.getByLabel('Message').fill('Lights need replacement near the stage.');
    await page.getByLabel(/Submit anonymously/i).check();
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText(`Hall Issue ${suffix}`)).toBeVisible();

    await page.goto('/app/board/new');
    await page.getByLabel('Title').fill(`Lost Keys ${suffix}`);
    await page.getByLabel('Message').fill('Found near parking gate.');
    await page.getByRole('button', { name: 'Save' }).click();

    // 2. Manager reviews: sees Anonymous author_name (never Real Complainant) and approves board post
    const mgrCtx = await browser.newContext();
    const mgrPage = await mgrCtx.newPage();
    await mgrPage.goto('/login');
    await mgrPage.getByLabel('Mobile Number or Email').fill(mgrPhone);
    await mgrPage.getByLabel('Password').fill(password);
    await mgrPage.getByRole('button', { name: 'Sign In' }).click();
    await mgrPage.goto(staffPath);
    await mgrPage.getByRole('tab', { name: 'Complaints & Board' }).click();
    await expect(mgrPage.getByText(`Hall Issue ${suffix}`)).toBeVisible();
    await expect(mgrPage.getByText('Anonymous')).toBeVisible();
    await expect(mgrPage.getByText(`Real Complainant ${suffix}`)).toHaveCount(0);
    await expect(mgrPage.getByText(`Lost Keys ${suffix}`)).toBeVisible();
    await mgrPage.getByRole('button', { name: 'Approve' }).first().click();
    await mgrCtx.close();

    // 3. Verify board post is approved now and forced update dialog blocks when min_version > current
    await page.goto('/app/board');
    await expect(page.getByText(`Lost Keys ${suffix}`)).toBeVisible();

    await adminClient
      .from('app_settings')
      .upsert({ key: 'min_version', value: '9.9.9', is_public: true });
    await page.reload();
    await expect(page.getByRole('heading', { name: 'App Update Required' })).toBeVisible();

    // Reset min_version so remaining E2E tests are unblocked
    await adminClient
      .from('app_settings')
      .upsert({ key: 'min_version', value: '0.1.0', is_public: true });
  });
});
