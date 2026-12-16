import { expect, test, type Page } from '@playwright/test';

test.use({ locale: 'en-GB' });

async function createProfile(page: Page, name: string) {
  await page.getByLabel('Display name').fill(name);
  await page.getByRole('button', { name: 'Create my profile' }).click();
  await expect(page.getByText(`Hello ${name}`)).toBeVisible();
}

test('a learner earns coins, buys a colour and keeps it after a reload', async ({ page }) => {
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
  await page.getByLabel('Lesson title').fill('Directory brute force');
  await page.getByRole('button', { name: 'Add lesson' }).click();
  await page.getByRole('link', { name: '← Edit course' }).click();
  await page.getByRole('button', { name: 'Publish' }).click();
  await page.getByRole('button', { name: 'Share' }).click();
  await expect(page.getByText('Everyone in the organisation · View')).toBeVisible();

  await page.getByLabel('Profile').selectOption({ label: 'New profile…' });
  await createProfile(page, 'Sara');
  await page.getByLabel('Invite code or link').fill(token);
  await page.getByRole('button', { name: 'Join' }).click();
  await page.getByRole('link', { name: 'Courses', exact: true }).click();
  await page.getByRole('link', { name: 'Recon 101' }).click();
  await page.getByRole('link', { name: 'Start' }).click();
  await page.getByRole('button', { name: 'Mark lesson as complete' }).click();
  await page.getByRole('link', { name: 'Next lesson' }).click();
  await page.getByRole('button', { name: 'Mark lesson as complete' }).click();
  // Two lessons (5 + 5) and the course (20)
  const chip = page.getByRole('link', { name: 'Rewards: streak of 1 day, 30 coins' });
  await expect(chip).toBeVisible();

  await chip.click();
  await page.getByRole('button', { name: 'Buy Magenta' }).click();
  await expect(page.getByRole('region', { name: 'Shop' }).getByText('Owned')).toBeVisible();
  const avatar = page.getByRole('form', { name: 'Your avatar' });
  await avatar.getByRole('img', { name: '#be185d' }).click();
  await avatar.getByRole('button', { name: 'Save' }).click();
  await expect(avatar.getByText('Saved')).toBeVisible();

  // Coins, purchases and the avatar are derived from the log
  await page.reload();
  await expect(page.getByRole('link', { name: 'Rewards: streak of 1 day, 0 coins' })).toBeVisible();
  await expect(page.getByRole('img', { name: 'Avatar of Sara' })).toHaveCSS(
    'background-color',
    'rgb(190, 24, 93)',
  );
});
