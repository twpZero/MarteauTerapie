import { expect, test, type Page } from '@playwright/test';

test.use({ locale: 'en-GB' });

async function createProfile(page: Page, name: string) {
  await page.getByLabel('Display name').fill(name);
  await page.getByRole('button', { name: 'Create my profile' }).click();
  await expect(page.getByText(`Hello ${name}`)).toBeVisible();
}

const feedbackLink = (page: Page) => page.getByRole('link', { name: 'Feedback', exact: true });

test('a review on a skill request becomes aptitude points after a reload', async ({ page }) => {
  await page.goto('/');
  await createProfile(page, 'Tom');
  await page.getByLabel('Organisation name').fill('ACME');
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  await page.getByRole('link', { name: 'Organisation' }).click();
  await page.getByRole('button', { name: 'Create invite' }).click();
  const token = await page.getByTestId('invite-token').innerText();
  await page.getByRole('link', { name: 'Skills' }).click();
  await page.getByRole('link', { name: 'Manage the framework' }).first().click();
  await page.getByRole('button', { name: 'Import all' }).click();
  await expect(page.getByText('Imported', { exact: true })).toHaveCount(4);

  // One review is enough in this organisation
  await feedbackLink(page).click();
  const settings = page.getByRole('form', { name: 'Feedback settings' });
  await settings.getByLabel('Reviews needed').fill('1');
  await settings.getByRole('button', { name: 'Save' }).click();
  await expect(settings.getByText('Saved')).toBeVisible();

  await page.getByLabel('Profile').selectOption({ label: 'New profile…' });
  await createProfile(page, 'Sara');
  await page.getByLabel('Invite code or link').fill(token);
  await page.getByRole('button', { name: 'Join' }).click();
  await feedbackLink(page).click();
  await page.getByRole('link', { name: 'Ask for feedback' }).click();
  const form = page.getByRole('form', { name: 'Ask for feedback' });
  await form.getByLabel(/^Skill/).selectOption({ label: 'Networking fundamentals' });
  await form.getByLabel('Title', { exact: true }).fill('Packet capture analysis');
  await form.getByLabel('Tom', { exact: true }).check();
  await form.getByRole('button', { name: 'Send the request' }).click();
  await expect(page.getByRole('heading', { name: 'Packet capture analysis' })).toBeVisible();

  await page.getByLabel('Profile').selectOption({ label: 'Tom' });
  await feedbackLink(page).click();
  await page.getByRole('link', { name: 'Packet capture analysis' }).click();
  await page.getByRole('group', { name: 'Overall' }).getByRole('radio', { name: '4' }).check();
  await page.getByRole('button', { name: 'Send' }).click();
  await expect(page.getByText('Thanks, it is saved.')).toBeVisible();

  await page.getByLabel('Profile').selectOption({ label: 'Sara' });
  await feedbackLink(page).click();
  await page.getByRole('link', { name: 'Packet capture analysis' }).click();
  await page.getByRole('button', { name: 'Close the request' }).click();
  await expect(
    page.getByText('Gave 15 aptitude points in “Networking fundamentals”.'),
  ).toBeVisible();

  // Points are re-derived from the log
  await page.reload();
  await page.getByRole('link', { name: 'Networking fundamentals' }).click();
  await expect(
    page.getByRole('region', { name: 'My evidence' }).getByText(/Aptitude points from feedback/),
  ).toContainText('15 aptitude points');
});
