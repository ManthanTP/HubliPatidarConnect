import { createClient } from '@supabase/supabase-js';
import { expect, test } from '@playwright/test';

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const anonKey = process.env.VITE_SUPABASE_ANON_KEY;
const serviceRoleKey = process.env.E2E_SUPABASE_SERVICE_ROLE_KEY;
const staffPath = process.env.VITE_STAFF_PATH || '/hpc-staff';

test.describe('Phase 2 Directory, Search, Hide Phone, Groups & Duplicate Check E2E', () => {
  test.skip(
    !supabaseUrl || !anonKey || !serviceRoleKey,
    'Requires local Supabase stack and E2E_SUPABASE_SERVICE_ROLE_KEY (runs in GitHub Actions CI)',
  );

  test('directory filter, global search in en/gu, hide_phone respected, manager group edit, duplicate warning', async ({
    page,
  }) => {
    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      throw new Error('Missing E2E Supabase environment variables');
    }
    const adminClient = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const suffix = Date.now().toString().slice(-6);
    const mgrPhone = `9600${suffix}`;
    const mgrEmail = `91${mgrPhone}@phone.hubli-connect.example.com`;
    const hiddenPhone = `9500${suffix}`;
    const password = 'TestPassword123!';

    const { data: mgrAuth, error: mgrErr } = await adminClient.auth.admin.createUser({
      email: mgrEmail,
      password,
      email_confirm: true,
    });
    expect(mgrErr).toBeNull();
    const mgrId = mgrAuth.user?.id;
    if (!mgrId) throw new Error('Failed to create manager user');

    const { data: fam } = await adminClient
      .from('families')
      .insert({ name: `Patel Dir ${suffix}`, code: `HPC-${suffix.slice(-4)}` })
      .select('id')
      .single();
    if (!fam) throw new Error('Failed to seed family');

    await adminClient
      .from('profiles')
      .update({
        role: 'manager',
        status: 'approved',
        family_id: fam.id,
        is_family_head: true,
      })
      .eq('id', mgrId);

    const { data: otherFam } = await adminClient
      .from('families')
      .insert({ name: `Desai Private ${suffix}`, code: `HPC-P${suffix.slice(-3)}` })
      .select('id')
      .single();
    if (!otherFam) throw new Error('Failed to seed second family');

    const { data: hiddenPerson } = await adminClient
      .from('persons')
      .insert({
        family_id: otherFam.id,
        full_name: `Kiran Patel ${suffix}`,
        full_name_local: 'કિરણ પટેલ',
        area: 'Keshwapur',
        blood_group: 'O+',
        is_blood_donor: true,
        group_id: 'yuvak-mandal',
      })
      .select('id')
      .single();
    if (!hiddenPerson) throw new Error('Failed to seed second person');

    await adminClient.from('person_contacts').insert({
      person_id: hiddenPerson.id,
      phone: hiddenPhone,
      hide_phone: true,
    });

    // Sign in as manager
    await page.goto('/login');
    await page.getByLabel('Mobile Number or Email').fill(mgrPhone);
    await page.getByLabel('Password').fill(password);
    await page.getByRole('button', { name: 'Sign In' }).click();
    await expect(page).toHaveURL(/\/app$/);

    // 1. Directory filtering & hide_phone respected
    await page.goto('/app/members');
    await page.getByLabel('Area').fill('Keshwapur');
    await expect(page.getByText(`Kiran Patel ${suffix}`)).toBeVisible();
    await page.getByText(`Kiran Patel ${suffix}`).click();
    await expect(page.getByText('Phone hidden')).toBeVisible();
    await expect(page.getByText(hiddenPhone)).toHaveCount(0);

    // 2. Global search across Gujarati script
    await page.goto('/app/search');
    await page.getByLabel('Search').fill('કિરણ');
    await expect(page.getByText(`Kiran Patel ${suffix}`)).toBeVisible();

    // 3. Manager subgroup creation
    await page.goto('/app/groups/yuvak-mandal');
    await page.getByPlaceholder('Sub-group (EN)').fill(`Sports ${suffix}`);
    await page.getByRole('button', { name: 'Add Sub-group' }).click();
    await expect(page.getByText(`Sports ${suffix}`)).toBeVisible();

    // 4. Duplicate warning in staff panel
    await page.goto(staffPath);
    await expect(page.getByRole('tab', { name: 'Duplicate Check' })).toBeVisible();
    await page.getByLabel('Mobile Number').fill(hiddenPhone);
    await page.getByRole('button', { name: 'Check Duplicates' }).click();
    await expect(page.getByText('Exact Phone Match')).toBeVisible();
  });
});
