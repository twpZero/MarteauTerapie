import { expect, test } from '@playwright/test';

test.describe('platform shell', () => {
  test('records each navigation and lets the user replay it', async ({ page }) => {
    await page.goto('/#/');
    await page.getByRole('combobox').selectOption('en');
    await expect(page.getByTestId('view-count')).toContainText('1');

    await page.getByRole('link', { name: 'Activity log' }).click();
    await expect(page.getByRole('heading', { name: 'Activity log' })).toBeVisible();
    await expect(page.locator('table.log tbody tr')).toHaveCount(2);

    await page.getByRole('slider').fill('1');
    await expect(page.getByTestId('state-snapshot')).toContainText('"/": 1');
    await expect(page.getByTestId('state-snapshot')).not.toContainText('"/activity"');
  });

  test('defaults to French for French browsers', async ({ browser }) => {
    const context = await browser.newContext({ locale: 'fr-FR' });
    const page = await context.newPage();
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Accueil' })).toBeVisible();
    await context.close();
  });
});
