import { expect, test, type Page } from '@playwright/test';

test.use({ locale: 'en-GB' });

async function createProfile(page: Page, name: string) {
  await page.getByLabel('Display name').fill(name);
  await page.getByRole('button', { name: 'Create my profile' }).click();
  await expect(page.getByText(`Hello ${name}`)).toBeVisible();
}

test('a learner earns a badge and a level, and sees why after a reload', async ({ page }) => {
  await page.goto('/');
  await createProfile(page, 'Tom');
  await page.getByLabel('Organisation name').fill('ACME');
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  await page.getByRole('link', { name: 'Organisation' }).click();
  await page.getByRole('button', { name: 'Create invite' }).click();
  const token = await page.getByTestId('invite-token').innerText();

  await page.getByRole('link', { name: 'Courses', exact: true }).click();
  const create = page.getByRole('form', { name: 'New course' });
  await create.getByLabel('Title').fill('Recon 101');
  await create.getByRole('button', { name: 'Create' }).click();
  await page.getByLabel('Lesson title').fill('robots.txt');
  await page.getByRole('button', { name: 'Add lesson' }).click();
  await page.getByRole('link', { name: '← Edit course' }).click();
  await page.getByRole('button', { name: 'Publish' }).click();
  await page.getByRole('button', { name: 'Share' }).click();
  await expect(page.getByText('Everyone in the organisation · View')).toBeVisible();

  await page.getByRole('link', { name: 'Badges' }).click();
  await page.getByRole('link', { name: 'Manage recognition' }).click();
  await page.getByRole('button', { name: 'New badge' }).click();
  const badge = page.getByRole('form', { name: 'New badge' });
  await badge.getByLabel('Name').fill('First steps');
  await badge.getByLabel('Add requirement').selectOption({ label: 'Recon 101' });
  await badge.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('link', { name: 'First steps' })).toBeVisible();

  await page.getByRole('button', { name: 'New level track' }).click();
  const track = page.getByRole('form', { name: 'New level track' });
  await track.getByLabel('Name', { exact: true }).fill('Rank');
  await track.getByLabel('Name of level 1').fill('Rookie');
  await track.getByLabel('Add requirement').selectOption({ label: '🏅 First steps' });
  await track.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('(Rookie)')).toBeVisible();

  await page.getByLabel('Profile').selectOption({ label: 'New profile…' });
  await createProfile(page, 'Sara');
  await page.getByLabel('Invite code or link').fill(token);
  await page.getByRole('button', { name: 'Join' }).click();
  await page.getByRole('link', { name: 'Courses', exact: true }).click();
  await page.getByRole('link', { name: 'Recon 101' }).click();
  await page.getByRole('link', { name: 'Start' }).click();
  await page.getByRole('button', { name: 'Mark lesson as complete' }).click();
  await expect(page.getByText('Lesson completed')).toBeVisible();

  // Awards are derived from the event log: they come back after a reload
  await page.reload();
  await page.getByRole('link', { name: 'Badges' }).click();
  await expect(page.getByText('Rookie (1 of 1)')).toBeVisible();
  await page
    .getByRole('region', { name: 'Earned' })
    .getByRole('link', { name: 'First steps' })
    .click();
  const why = page.getByRole('region', { name: 'Why you have it' });
  await expect(why.getByText('Sara completed the course “Recon 101”')).toBeVisible();
  await expect(why.getByText('Sara earned the badge “First steps”')).toBeVisible();
});
