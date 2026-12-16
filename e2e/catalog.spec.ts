import { expect, test, type Page } from '@playwright/test';

test.use({ locale: 'en-GB' });

async function createProfile(page: Page, name: string) {
  await page.getByLabel('Display name').fill(name);
  await page.getByRole('button', { name: 'Create my profile' }).click();
  await expect(page.getByText(`Hello ${name}`)).toBeVisible();
}

test('teacher publishes a flag challenge that unlocks the next lesson for a student', async ({
  page,
}) => {
  await page.goto('/');
  await createProfile(page, 'Tom');
  await page.getByLabel('Organisation name').fill('ACME');
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  await page.getByRole('link', { name: 'Organisation' }).click();
  await page.getByRole('button', { name: 'Create invite' }).click();
  const token = await page.getByTestId('invite-token').innerText();

  // Course: sequential, two lessons, a flag in the first one
  await page.getByRole('link', { name: 'Courses', exact: true }).click();
  const create = page.getByRole('form', { name: 'New course' });
  await create.getByLabel('Title').fill('Recon 101');
  await create.getByRole('button', { name: 'Create' }).click();
  await page.getByLabel('Lessons must be done in order').check();
  await page.getByRole('form', { name: 'Settings' }).getByRole('button', { name: 'Save' }).click();
  await page.getByLabel('Lesson title').fill('robots.txt');
  await page.getByRole('button', { name: 'Add lesson' }).click();
  await page.getByRole('button', { name: 'Add flag challenge' }).click();
  const flag = page.getByRole('form', { name: 'Add flag challenge' });
  await flag.getByLabel('Exercise title').fill('Hidden path');
  await flag.getByLabel('Instructions').fill('What does robots.txt hide?');
  await flag.getByLabel(/^Flag/).fill('FLAG{admin}');
  await flag.getByRole('button', { name: 'Save exercise' }).click();
  await expect(page.getByText('(flag)')).toBeVisible();
  await page.getByRole('link', { name: '← Edit course' }).click();
  await page.getByLabel('Lesson title').fill('Directory brute force');
  await page.getByRole('button', { name: 'Add lesson' }).click();
  await page.getByRole('link', { name: '← Edit course' }).click();
  await page.getByRole('button', { name: 'Publish' }).click();
  await page.getByRole('button', { name: 'Share' }).click();
  await expect(page.getByText('Everyone in the organisation · View')).toBeVisible();

  // Student
  await page.getByLabel('Profile').selectOption({ label: 'New profile…' });
  await createProfile(page, 'Sara');
  await page.getByLabel('Invite code or link').fill(token);
  await page.getByRole('button', { name: 'Join' }).click();
  await page.getByRole('link', { name: 'Courses', exact: true }).click();
  await page.getByRole('link', { name: 'Recon 101' }).click();
  await expect(
    page.getByRole('listitem').filter({ hasText: 'Directory brute force' }),
  ).toContainText('locked');

  await page.getByRole('link', { name: 'Start' }).click();
  await page.getByLabel('Flag', { exact: true }).fill('flag{nope}');
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect(page.getByText('Not yet, score 0%. Try again.')).toBeVisible();
  await page.getByLabel('Flag', { exact: true }).fill('flag{ADMIN}');
  await page.getByRole('button', { name: 'Submit' }).click();
  await page.getByRole('button', { name: 'Mark lesson as complete' }).click();
  await page.getByRole('link', { name: 'Next lesson' }).click();
  await expect(page.getByRole('heading', { name: 'Directory brute force' })).toBeVisible();
  await page.getByRole('button', { name: 'Mark lesson as complete' }).click();
  await page.getByRole('link', { name: '← Recon 101' }).click();
  await expect(page.getByText('Course completed')).toBeVisible();
});
