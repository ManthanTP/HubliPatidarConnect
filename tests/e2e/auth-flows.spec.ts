import { createClient } from '@supabase/supabase-js';
import { expect, test } from '@playwright/test';

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
const serviceRoleKey = process.env.E2E_SUPABASE_SERVICE_ROLE_KEY;
const staffPath = process.env.VITE_STAFF_PATH || '/hpc-staff';

test.describe('Phase 1 & Staff Access E2E (Local Supabase CI)', () => {
  test('anonymous visitor gets 404 on hidden staff route', async ({ page }) => {
    await page.goto(staffPath);
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  });

  test.skip(
    !supabaseUrl || !anonKey || !serviceRoleKey,
    'Requires local Supabase stack and E2E_SUPABASE_SERVICE_ROLE_KEY (runs in GitHub Actions CI)',
  );

  test('new family signup -> approvals -> hidden staff panel 404 for normal user -> invite redemption -> logout wipe', async ({
    page,
    browser,
  }) => {
    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      throw new Error('Missing E2E Supabase environment variables');
    }
    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const suffix = Date.now().toString().slice(-6);
    const adminPhone = `9900${suffix}`;
    const adminEmail = `91${adminPhone}@phone.hubli-connect.example.com`;
    const headPhone = `9800${suffix}`;
    const memberPhone = `9700${suffix}`;
    const password = 'TestPassword123!';

    const { data: adminAuth, error: adminErr } = await adminClient.auth.admin.createUser({
      email: adminEmail,
      password,
      email_confirm: true,
    });
    expect(adminErr).toBeNull();
    const adminId = adminAuth.user?.id;
    if (!adminId) throw new Error('Failed to create E2E admin user');
    await adminClient
      .from('profiles')
      .update({ role: 'admin', status: 'approved', is_family_head: true })
      .eq('id', adminId);

    // 1. Family head signs up -> /pending
    await page.goto('/signup');
    await page.getByLabel('Family Name').fill(`Patel E2E ${suffix}`);
    await page.getByLabel('Full Name (English)').fill(`Head E2E ${suffix}`);
    await page.getByLabel('Mobile Number').fill(headPhone);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Submit Registration' }).click();

    await expect(page).toHaveURL(/\/pending$/);
    const codeText = await page.locator('p.font-mono').textContent();
    expect(codeText).toMatch(/^HPC-[A-Z0-9]{4}$/);
    const familyCode = (codeText ?? '').trim();

    // Logout wipes auth tokens
    await page.getByRole('button', { name: 'Log out' }).click();
    await expect(page).toHaveURL(/\/login$/);
    const remainingAuthKeys = await page.evaluate(() =>
      Object.keys(localStorage).filter((k) => k.startsWith('sb-')),
    );
    expect(remainingAuthKeys).toEqual([]);

    // 2. Admin logs in, navigates to hidden staffPath, approves head, generates manager invite code
    await page.getByLabel('Mobile Number or Email').fill(adminPhone);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page).toHaveURL(/\/app$/);

    await page.goto(staffPath);
    await expect(page.getByText(`Head E2E ${suffix}`)).toBeVisible();
    await page.getByRole('button', { name: 'Approve' }).first().click();
    await expect(page.getByText('No pending requests')).toBeVisible();

    await page.getByRole('tab', { name: 'Manager Invites' }).click();
    await page.getByLabel('Note (e.g., Committee Member Name)').fill(`Manager E2E ${suffix}`);
    await page.getByRole('button', { name: 'Generate Manager Code' }).click();
    const inviteCodeText = await page.locator('[role="dialog"] p.font-mono').textContent();
    expect(inviteCodeText).toMatch(/^HPC-M-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    const inviteCode = (inviteCodeText ?? '').trim();
    await page.getByRole('button', { name: 'Close' }).click();

    await page.getByRole('button', { name: 'Log out' }).first().click();

    // 3. Second user joins family
    const memberCtx = await browser.newContext();
    const memberPage = await memberCtx.newPage();
    await memberPage.goto('/signup');
    await memberPage.getByRole('tab', { name: 'Join Existing Family' }).click();
    await memberPage.getByLabel('Family Code').fill(familyCode);
    await memberPage.getByLabel('Full Name (English)').fill(`Member E2E ${suffix}`);
    await memberPage.getByLabel('Mobile Number').fill(memberPhone);
    await memberPage.getByLabel('Password').fill(password);
    await memberPage.getByRole('button', { name: 'Submit Registration' }).click();
    await expect(memberPage).toHaveURL(/\/pending$/);

    // 4. Family head approves member
    await page.getByLabel('Mobile Number or Email').fill(headPhone);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page).toHaveURL(/\/app$/);

    await page.goto('/app/family-approvals');
    await expect(page.getByText(`Member E2E ${suffix}`)).toBeVisible();
    await page.getByRole('button', { name: 'Approve' }).click();

    // 5. Member gains access, confirms no Staff panel link & gets 404 on staffPath, then redeems manager invite code
    await memberPage.getByRole('button', { name: 'Refresh Status' }).click();
    await expect(memberPage).toHaveURL(/\/app$/);
    await expect(memberPage.getByRole('link', { name: 'Staff panel' })).toHaveCount(0);

    await memberPage.goto(staffPath);
    await expect(memberPage.getByRole('heading', { name: 'Page not found' })).toBeVisible();

    await memberPage.goto('/app/settings');
    await memberPage.getByLabel('Have a staff code?').fill(inviteCode);
    await memberPage.getByRole('button', { name: 'Redeem Code' }).click();
    await expect(memberPage.getByRole('link', { name: 'Staff panel' })).toBeVisible();

    // Manager accesses staffPath, but does NOT see admin-only Manager Invites tab
    await memberPage.goto(staffPath);
    await expect(memberPage.getByRole('heading', { name: 'Staff panel' })).toBeVisible();
    await expect(memberPage.getByRole('tab', { name: 'Manager Invites' })).toHaveCount(0);

    await memberCtx.close();
  });
});
