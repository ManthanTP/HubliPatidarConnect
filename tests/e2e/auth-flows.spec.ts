import { createClient } from '@supabase/supabase-js';
import { expect, test } from '@playwright/test';

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
const serviceRoleKey = process.env.E2E_SUPABASE_SERVICE_ROLE_KEY;

test.describe('Phase 1 Auth, Approval, and Cache Wipe E2E (Local Supabase CI)', () => {
  test.skip(
    !supabaseUrl || !anonKey || !serviceRoleKey,
    'Requires local Supabase stack and E2E_SUPABASE_SERVICE_ROLE_KEY (runs in GitHub Actions CI)',
  );

  test('new family signup -> pending -> admin approval -> join family -> head approval -> logout cache wipe', async ({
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

    // 1. Seed an approved admin user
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

    // 2. Family head signs up with New Family -> lands on /pending with HPC-XXXX code
    await page.goto('/signup');
    await page.getByLabel('Family Name').fill(`Patel E2E ${suffix}`);
    await page.getByLabel('Full Name (English)').fill(`Head E2E ${suffix}`);
    await page.getByLabel('Mobile Number').fill(headPhone);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Submit Registration' }).click();

    await expect(page).toHaveURL(/\/pending$/);
    await expect(page.getByText('Waiting for Verification')).toBeVisible();
    const codeText = await page.locator('p.font-mono').textContent();
    expect(codeText).toMatch(/^HPC-[A-Z0-9]{4}$/);
    const familyCode = (codeText ?? '').trim();

    // Logout head and confirm storage tokens wiped
    await page.getByRole('button', { name: 'Log out' }).click();
    await expect(page).toHaveURL(/\/login$/);
    const remainingAuthKeys = await page.evaluate(() =>
      Object.keys(localStorage).filter((k) => k.startsWith('sb-')),
    );
    expect(remainingAuthKeys).toEqual([]);

    // 3. Admin logs in and approves the pending family head
    await page.getByLabel('Mobile Number or Email').fill(adminPhone);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page).toHaveURL(/\/app$/);

    await page.goto('/admin');
    await expect(page.getByText(`Head E2E ${suffix}`)).toBeVisible();
    await page.getByRole('button', { name: 'Approve' }).first().click();
    await expect(page.getByText('No pending requests')).toBeVisible();

    await page.getByRole('button', { name: 'Log out' }).first().click();
    await expect(page).toHaveURL(/\/login$/);

    // 4. Second user joins existing family via familyCode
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

    // 5. Family head logs in and approves member on /app/family-approvals
    await page.getByLabel('Mobile Number or Email').fill(headPhone);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page).toHaveURL(/\/app$/);

    await page.goto('/app/family-approvals');
    await expect(page.getByText(`Member E2E ${suffix}`)).toBeVisible();
    await page.getByRole('button', { name: 'Approve' }).click();
    await expect(page.getByText('No pending requests')).toBeVisible();

    // 6. Member refreshes status and lands on /app
    await memberPage.getByRole('button', { name: 'Refresh Status' }).click();
    await expect(memberPage).toHaveURL(/\/app$/);

    // Cleanup test context
    await memberCtx.close();
  });
});
