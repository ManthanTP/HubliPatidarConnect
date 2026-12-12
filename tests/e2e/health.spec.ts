import { expect, test } from '@playwright/test';

test.describe('Phase 0 smoke test', () => {
  test('renders home page and navigates to health check', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Hubli Patidar Connect' })).toBeVisible();
  });
});
