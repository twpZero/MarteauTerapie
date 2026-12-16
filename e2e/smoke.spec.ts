import { expect, test, type Page } from '@playwright/test';

async function createProfile(page: Page, name: string) {
  await page.getByLabel('Display name').fill(name);
  await page.getByRole('button', { name: 'Create my profile' }).click();
  await expect(page.getByText(`Hello ${name}`)).toBeVisible();
}

test.describe('platform', () => {
  test.use({ locale: 'en-GB' });

  test('owner invites a teacher who then runs a group, and it all survives a reload', async ({
    page,
  }) => {
    await page.goto('/');
    await createProfile(page, 'Olga');
    await page.getByLabel('Organisation name').fill('ACME Academy');
    await page.getByRole('button', { name: 'Create', exact: true }).click();
    await expect(page.getByTestId('my-roles')).toContainText('Owner');

    await page.getByRole('link', { name: 'Organisation' }).click();
    const invite = page.getByRole('form', { name: 'New invite' });
    await invite.getByLabel('Role').selectOption('teacher');
    await invite.getByRole('button', { name: 'Create invite' }).click();
    const token = await page.getByTestId('invite-token').innerText();

    await page.getByLabel('Profile').selectOption({ label: 'New profile…' });
    await createProfile(page, 'Tom');
    await page.getByLabel('Invite code or link').fill(token);
    await page.getByRole('button', { name: 'Join' }).click();
    await expect(page.getByTestId('my-roles')).toContainText('Teacher');

    await page.getByRole('link', { name: 'Groups' }).click();
    const form = page.getByRole('form', { name: 'Create group' });
    await form.getByLabel('Name').fill('Blue team');
    await form.getByRole('button', { name: 'Create group' }).click();
    await expect(page.getByRole('article', { name: 'Blue team' })).toBeVisible();

    await page.reload();
    await expect(page.getByRole('article', { name: 'Blue team' })).toBeVisible();
    await expect(page.getByLabel('Profile')).toHaveValue(/user-/);
  });

  test('open tabs update live', async ({ context }) => {
    const a = await context.newPage();
    await a.goto('/');
    await createProfile(a, 'Olga');
    await a.getByLabel('Organisation name').fill('ACME');
    await a.getByRole('button', { name: 'Create', exact: true }).click();

    const b = await context.newPage();
    await b.goto('/#/activity');
    await a.getByRole('link', { name: 'Organisation' }).click();
    await a.getByLabel('Name', { exact: true }).fill('ACME Cyber');
    await a.getByRole('button', { name: 'Rename' }).click();
    await expect(b.getByText('tenancy.tenant.renamed')).toBeVisible();
  });

  test('replays history in the activity log', async ({ page }) => {
    await page.goto('/');
    await createProfile(page, 'Sara');
    await page.getByRole('link', { name: 'Activity log' }).click();
    await expect(page.locator('table.log tbody tr')).not.toHaveCount(0);
    await page.getByRole('slider').fill('0');
    await expect(page.getByTestId('state-snapshot')).toContainText('"users": {}');
  });
});

test('defaults to French for French browsers', async ({ browser }) => {
  const context = await browser.newContext({ locale: 'fr-FR' });
  const page = await context.newPage();
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Bienvenue' })).toBeVisible();
  await context.close();
});
