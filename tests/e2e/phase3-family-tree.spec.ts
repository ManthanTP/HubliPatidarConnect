import { createClient } from '@supabase/supabase-js';
import { expect, test } from '@playwright/test';
import type { Database } from '../../src/lib/database.types';

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
const serviceRoleKey = process.env.E2E_SUPABASE_SERVICE_ROLE_KEY;

test.describe('Phase 3 Family Tree & Celebrations E2E', () => {
  test.skip(
    !supabaseUrl || !anonKey || !serviceRoleKey,
    'Requires local Supabase stack and E2E_SUPABASE_SERVICE_ROLE_KEY (runs in GitHub Actions CI)',
  );

  test('family head adds person, non-head requests edit, view other family public-only, light & dark screenshots', async ({
    page,
    browser,
  }, testInfo) => {
    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      throw new Error('Missing E2E Supabase environment variables');
    }
    const adminClient = createClient<Database>(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const suffix = Date.now().toString().slice(-6);
    const headPhone = `9410${suffix}`;
    const memPhone = `9420${suffix}`;
    const otherPhone = `9430${suffix}`;
    const password = 'TestPassword123!';

    const [headAuth, memAuth, otherAuth] = await Promise.all([
      adminClient.auth.admin.createUser({
        email: `91${headPhone}@phone.hubli-connect.example.com`,
        password,
        email_confirm: true,
      }),
      adminClient.auth.admin.createUser({
        email: `91${memPhone}@phone.hubli-connect.example.com`,
        password,
        email_confirm: true,
      }),
      adminClient.auth.admin.createUser({
        email: `91${otherPhone}@phone.hubli-connect.example.com`,
        password,
        email_confirm: true,
      }),
    ]);

    const headId = headAuth.data.user?.id;
    const memId = memAuth.data.user?.id;
    const otherId = otherAuth.data.user?.id;
    if (!headId || !memId || !otherId) throw new Error('Failed creating E2E family tree users');

    const [{ data: fam1 }, { data: fam2 }] = await Promise.all([
      adminClient
        .from('families')
        .insert({
          name: `Patel Tree ${suffix}`,
          code: `HPC-T${suffix.slice(-3)}`,
          status: 'approved',
          head_profile_id: headId,
        })
        .select('id')
        .single(),
      adminClient
        .from('families')
        .insert({
          name: `Shah Tree ${suffix}`,
          code: `HPC-S${suffix.slice(-3)}`,
          status: 'approved',
          head_profile_id: otherId,
        })
        .select('id')
        .single(),
    ]);
    if (!fam1 || !fam2) throw new Error('Failed seeding families');

    const [{ data: pHead }, { data: pMem }, { data: pOther }] = await Promise.all([
      adminClient
        .from('persons')
        .insert({
          family_id: fam1.id,
          full_name: `Head Root ${suffix}`,
          claimed_profile_id: headId,
        })
        .select('id')
        .single(),
      adminClient
        .from('persons')
        .insert({
          family_id: fam1.id,
          full_name: `Member Son ${suffix}`,
          father_id: undefined,
          claimed_profile_id: memId,
        })
        .select('id')
        .single(),
      adminClient
        .from('persons')
        .insert({
          family_id: fam2.id,
          full_name: `Other Head ${suffix}`,
          claimed_profile_id: otherId,
        })
        .select('id')
        .single(),
    ]);
    if (!pHead || !pMem || !pOther) throw new Error('Failed seeding persons');

    await Promise.all([
      adminClient.from('persons').update({ father_id: pHead.id }).eq('id', pMem.id),
      adminClient.from('person_private').insert({
        person_id: pOther.id,
        dob: '1980-05-10',
        address: 'Hidden Secret Lane 999',
      }),
      adminClient
        .from('profiles')
        .update({
          role: 'user',
          status: 'approved',
          family_id: fam1.id,
          person_id: pHead.id,
          is_family_head: true,
        })
        .eq('id', headId),
      adminClient
        .from('profiles')
        .update({
          role: 'user',
          status: 'approved',
          family_id: fam1.id,
          person_id: pMem.id,
          is_family_head: false,
        })
        .eq('id', memId),
      adminClient
        .from('profiles')
        .update({
          role: 'user',
          status: 'approved',
          family_id: fam2.id,
          person_id: pOther.id,
          is_family_head: true,
        })
        .eq('id', otherId),
    ]);

    // 1. Family head adds a person to the tree
    await page.goto('/login');
    await page.getByLabel('Mobile Number or Email').fill(headPhone);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page).toHaveURL(/\/app$/);

    await page.goto('/app/family');
    await page.getByRole('button', { name: 'Add Family Member' }).click();
    await page.getByLabel('Full Name (English)').fill(`Child New ${suffix}`);
    await page.getByLabel('Father').selectOption(pHead.id);
    await page.getByRole('button', { name: 'Save' }).click();
    await expect(page.getByText(`Child New ${suffix}`)).toBeVisible();

    // Capture light and dark screenshots of the family tree
    await page.screenshot({ path: testInfo.outputPath('family-tree-light.png'), fullPage: false });
    await page.getByRole('button', { name: 'Dark' }).click();
    await page.screenshot({ path: testInfo.outputPath('family-tree-dark.png'), fullPage: false });

    // 2. View another family tree -> sees public name, NOT private address or DOB
    await page.goto(`/app/family/${fam2.id}`);
    await expect(page.getByText(`Other Head ${suffix}`)).toBeVisible();
    await page.getByText(`Other Head ${suffix}`).click();
    await expect(page.getByText('Hidden Secret Lane 999')).toHaveCount(0);
    await expect(page.getByText('1980-05-10')).toHaveCount(0);

    // 3. Regular member requests edit -> head approves it
    const memCtx = await browser.newContext();
    const memPage = await memCtx.newPage();
    await memPage.goto('/login');
    await memPage.getByLabel('Mobile Number or Email').fill(memPhone);
    await memPage.getByLabel('Password').fill(password);
    await memPage.getByRole('button', { name: 'Sign In' }).click();
    await memPage.goto('/app/family');
    await memPage.getByRole('button', { name: 'Request Edit to Head' }).click();
    await memPage
      .getByLabel('Describe the requested update or new member')
      .fill(`Update ${suffix}`);
    await memPage.getByRole('dialog').getByRole('button', { name: 'Request Edit to Head' }).click();
    await expect(memPage.getByText(`Update ${suffix}`)).toBeVisible();
    await memCtx.close();

    await page.goto('/app/family');
    await expect(page.getByText(`Update ${suffix}`)).toBeVisible();
    await page.getByRole('button', { name: 'Approve' }).first().click();
  });
});
