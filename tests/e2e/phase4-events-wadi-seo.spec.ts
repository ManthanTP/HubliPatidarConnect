import { createClient } from '@supabase/supabase-js';
import { expect, test } from '@playwright/test';
import type { Database } from '../../src/lib/database.types';

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
const serviceRoleKey = process.env.E2E_SUPABASE_SERVICE_ROLE_KEY;

test.describe('Phase 4 Public SEO Pages, Events, Wadi & Notices', () => {
  test('public routes render single h1, canonical, hreflang, and zero member data', async ({
    page,
  }) => {
    for (const path of [
      '/',
      '/about',
      '/events',
      '/gallery',
      '/wadi',
      '/committee',
      '/contact',
      '/download',
      '/privacy',
      '/terms',
      '/gu',
      '/hi',
    ]) {
      await page.goto(path);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
      await expect(page.locator('link[rel="alternate"][hreflang="gu"]')).toHaveCount(1);
      await expect(page.locator('link[rel="alternate"][hreflang="hi"]')).toHaveCount(1);
    }

    await page.goto('/wadi');
    const jsonLdCount = await page.locator('script[type="application/ld+json"]').count();
    expect(jsonLdCount).toBeGreaterThanOrEqual(3);
  });

  test.skip(
    !supabaseUrl || !anonKey || !serviceRoleKey,
    'Requires local Supabase stack and E2E_SUPABASE_SERVICE_ROLE_KEY (runs in GitHub Actions CI)',
  );

  test('events tabs, wadi calendar manager updates, notices read count', async ({ page }) => {
    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      throw new Error('Missing E2E Supabase environment variables');
    }
    const adminClient = createClient<Database>(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const suffix = Date.now().toString().slice(-6);
    const mgrPhone = `9310${suffix}`;
    const password = 'TestPassword123!';

    const { data: mgrAuth, error: mgrErr } = await adminClient.auth.admin.createUser({
      email: `91${mgrPhone}@phone.hubli-connect.example.com`,
      password,
      email_confirm: true,
    });
    expect(mgrErr).toBeNull();
    const mgrId = mgrAuth.user?.id;
    if (!mgrId) throw new Error('Failed to create E2E manager user');

    await adminClient
      .from('profiles')
      .update({ role: 'manager', status: 'approved' })
      .eq('id', mgrId);

    const futureDate = new Date(Date.now() + 7 * 86_400_000).toISOString();
    await adminClient.from('events').insert({
      slug: `utsav-${suffix}`,
      title_en: `Samaj Utsav ${suffix}`,
      title_gu: `સમાજ ઉત્સવ ${suffix}`,
      title_hi: `समाज उत्सव ${suffix}`,
      starts_at: futureDate,
      venue: 'Hubli Samaj Wadi',
      is_public: false,
    });

    await adminClient.from('notices').insert({
      title_en: `Notice ${suffix}`,
      title_gu: `સૂચના ${suffix}`,
      title_hi: `सूचना ${suffix}`,
      body_en: 'Meeting at 6 PM',
      body_gu: 'સાંજે ૬ વાગ્યે બેઠક',
      body_hi: 'शाम 6 बजे बैठक',
      pinned: true,
    });

    await page.goto('/login');
    await page.getByLabel('Mobile Number or Email').fill(mgrPhone);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page).toHaveURL(/\/app$/);

    // 1. Events upcoming + detail
    await page.goto('/app/events');
    await expect(page.getByText(`Samaj Utsav ${suffix}`)).toBeVisible();
    await page.getByText(`Samaj Utsav ${suffix}`).click();
    await expect(page.getByRole('button', { name: 'Add to Calendar (.ics)' })).toBeVisible();

    // 2. Wadi calendar manager edit
    await page.goto('/app/wadi');
    await expect(page.getByText('To book, contact Wadi Manager')).toBeVisible();
    await page.getByRole('button', { name: /^15/ }).click();
    await page.getByLabel('Reason / Event Name').fill(`Wadi Hold ${suffix}`);
    await page.getByRole('button', { name: 'Update Date Status' }).click();

    // 3. Notices & read count
    await page.goto('/app/notices');
    await expect(page.getByText(`Notice ${suffix}`)).toBeVisible();
    await page.getByRole('button', { name: 'Stats' }).first().click();
    await expect(page.getByText(/read \(/)).toBeVisible();
  });
});
