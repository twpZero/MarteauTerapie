import { expect, test } from '@playwright/test';

test.use({ locale: 'en-GB' });

test('a manager imports ECSF and NICE, and a skill locks a course until earned', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByLabel('Display name').fill('Olga');
  await page.getByRole('button', { name: 'Create my profile' }).click();
  await page.getByLabel('Organisation name').fill('ACME');
  await page.getByRole('button', { name: 'Create', exact: true }).click();

  await page.getByRole('link', { name: 'Skills' }).click();
  await page.getByRole('link', { name: 'Manage the framework' }).first().click();
  await page.getByRole('button', { name: 'Import all' }).click();
  await expect(page.getByText('Imported', { exact: true })).toHaveCount(5);

  // Imports are events: they survive a reload
  await page.reload();
  await page.getByRole('link', { name: '← Skills' }).click();
  await page.getByLabel('Group by').selectOption({ label: 'ECSF role profile' });
  const pentest = page.locator('details', {
    has: page.locator('summary', { hasText: /^Penetration Tester/ }),
  });
  await expect(pentest.getByRole('link', { name: 'Web application testing' })).toBeVisible();

  // A course that needs Networking fundamentals level 1
  await page.getByRole('link', { name: 'Courses', exact: true }).click();
  const create = page.getByRole('form', { name: 'New course' });
  await create.getByLabel('Title').fill('Pivoting');
  await create.getByRole('button', { name: 'Create' }).click();
  const settings = page.getByRole('form', { name: 'Settings' });
  await settings.getByLabel('Add requirement').selectOption({ label: 'Networking fundamentals' });
  await settings.getByRole('button', { name: 'Save' }).click();
  await page.getByRole('link', { name: '← Preview' }).click();
  await expect(page.getByText('To unlock it:')).toBeVisible();
  const lock = page.getByRole('link', { name: 'level 1 in “Networking fundamentals”' });
  await expect(lock).toBeVisible();
  await expect(page.getByText('· level 0 of 1')).toBeVisible();
  await lock.click();
  await expect(page.getByRole('heading', { name: 'Networking fundamentals' })).toBeVisible();
});
