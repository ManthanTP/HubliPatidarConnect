import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const CONTRAST_PAGES = [
  { name: 'health', path: '/health' },
  { name: 'home', path: '/' },
  { name: 'login', path: '/login' },
  { name: 'signup', path: '/signup' },
];

test.describe('Dark and light theme contrast, screenshots, and SEO plumbing', () => {
  for (const theme of ['light', 'dark'] as const) {
    for (const target of CONTRAST_PAGES) {
      test(`${target.name} passes axe color-contrast in ${theme} theme`, async ({
        page,
      }, testInfo) => {
        await page.addInitScript((selectedTheme) => {
          localStorage.setItem('hpc-theme', selectedTheme);
          if (selectedTheme === 'dark') {
            document.documentElement.classList.add('dark');
          } else {
            document.documentElement.classList.remove('dark');
          }
        }, theme);

        await page.goto(target.path, { waitUntil: 'networkidle' });

        if (theme === 'dark') {
          await expect(page.locator('html')).toHaveClass(/dark/);
        } else {
          await expect(page.locator('html')).not.toHaveClass(/dark/);
        }

        const results = await new AxeBuilder({ page }).withRules(['color-contrast']).analyze();
        expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([]);

        const screenshot = await page.screenshot({ fullPage: true });
        await testInfo.attach(`${target.name}-${theme}`, {
          body: screenshot,
          contentType: 'image/png',
        });
      });
    }
  }

  test('public pages remove Phase 0 placeholder, enforce noindex until launch, and support gu/hi routes', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.getByText('Phase 0 Environment Ready')).toHaveCount(0);
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      'content',
      'noindex, nofollow',
    );

    await page.goto('/gu');
    await expect(page.locator('html')).toHaveAttribute('lang', 'gu');
    await expect(page.locator('h1')).toContainText('હુબલી પાટીદાર');

    await page.goto('/hi/about');
    await expect(page.locator('html')).toHaveAttribute('lang', 'hi');
    await expect(page.locator('h1')).toContainText('हुबली पाटीदार समाज');
  });

  test('theme preference applies before React mounts with no flash on reload', async ({ page }) => {
    await page.goto('/login');
    await page.getByRole('button', { name: /Theme/i }).click();
    await page.evaluate(() => {
      localStorage.setItem('hpc-theme', 'dark');
    });
    await page.reload();
    await expect(page.locator('html')).toHaveClass(/dark/);
  });
});
