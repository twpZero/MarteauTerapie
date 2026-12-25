import { expect, test, type Page } from '@playwright/test';
import { openPage } from './nav';

test.use({ locale: 'en-GB' });

/** The page never scrolls sideways: wide things scroll in their own place. */
const fits = (page: Page, width: number) =>
  expect.poll(() => page.evaluate<number>('document.documentElement.scrollWidth')).toBe(width);

async function start(page: Page) {
  await page.goto('/');
  await page.getByLabel('Display name').fill('Tom');
  await page.getByRole('button', { name: 'Create my profile' }).click();
  await expect(page.getByText('Hello Tom')).toBeVisible();
  await page.getByLabel('Organisation name').fill('ACME');
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  await expect(page.getByTestId('my-roles')).toBeVisible();
}

test('one sidebar holds the spaces, the pages of the current one and the account', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await start(page);
  await openPage(page, 'Courses');
  const header = page.getByRole('banner');
  const box = (await header.boundingBox())!;
  expect(box.height).toBe(800);
  expect(box.width).toBeLessThan(300);
  await expect(header.getByRole('navigation', { name: 'Sections of Learn' })).toBeVisible();
  await expect(header.getByLabel('Language')).toBeVisible();
  await expect(header.getByRole('button', { name: 'Account and language' })).toBeHidden();
  await fits(page, 1280);
});

test('on a phone: spaces under the thumb, the account behind one button', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await start(page);

  const main = page.getByRole('navigation', { name: 'Main' });
  const bar = (await main.boundingBox())!;
  expect(Math.round(bar.y + bar.height)).toBe(844);

  await expect(page.getByLabel('Language')).toBeHidden();
  const account = page.getByRole('button', { name: 'Account and language' });
  await account.click();
  await expect(account).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByLabel('Language')).toBeVisible();

  // A new page folds the account away, and the last tab of a long strip stays in sight
  await openPage(page, 'Activity log');
  await expect(page.getByLabel('Language')).toBeHidden();
  await expect(
    page
      .getByRole('navigation', { name: 'Sections of Me' })
      .getByRole('link', { name: 'Activity log' }),
  ).toBeInViewport({ ratio: 1 });

  for (const name of ['Courses', 'Organisation', 'Statistics', 'Learning time', 'Rewards']) {
    await openPage(page, name);
    await fits(page, 390);
  }
});
