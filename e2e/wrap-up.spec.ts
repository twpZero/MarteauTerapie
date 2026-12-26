import { expect, test, type Page } from '@playwright/test';
import { openPage } from './nav';

test.use({ locale: 'en-GB' });

async function createProfile(page: Page, name: string) {
  await page.getByLabel('Display name').fill(name);
  await page.getByRole('button', { name: 'Create my profile' }).click();
  await expect(page.getByText(`Hello ${name}`)).toBeVisible();
}

test('a teacher wraps up a past session on one screen', async ({ page }) => {
  test.setTimeout(90_000);
  await page.goto('/');
  await createProfile(page, 'Tom');
  await page.getByLabel('Organisation name').fill('ACME');
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  await openPage(page, 'Organisation');
  await page.getByLabel('Number of uses').fill('2');
  await page.getByRole('button', { name: 'Create invite' }).click();
  const token = (await page.getByTestId('invite-token').textContent())!;
  for (const name of ['Sara', 'Sam']) {
    await page.getByLabel('Profile').selectOption({ label: 'New profile…' });
    await createProfile(page, name);
    await page.getByLabel('Invite code or link').fill(token);
    await page.getByRole('button', { name: 'Join' }).click();
    await expect(page.getByTestId('my-roles')).toContainText('Student');
  }

  await page.getByLabel('Profile').selectOption({ label: 'Tom' });
  await openPage(page, 'Groups');
  const groupForm = page.getByRole('form', { name: 'Create group' });
  await groupForm.getByLabel('Name').fill('Blue team');
  await groupForm.getByRole('button', { name: 'Create group' }).click();
  const card = page.getByRole('article', { name: 'Blue team' });
  for (const [i, name] of ['Sara', 'Sam'].entries()) {
    await card.getByLabel('Add member').selectOption({ label: name });
    await card.getByRole('button', { name: 'Add' }).click();
    await expect(card.getByText(`${i + 2} members`)).toBeVisible();
  }

  await openPage(page, 'Sessions');
  await page.getByRole('button', { name: 'Schedule a session' }).click();
  const form = page.getByRole('form', { name: 'Schedule a session' });
  await form.getByLabel('Title').fill('Incident drill');
  await form.getByLabel('Date').fill('2025-03-02');
  await form.getByLabel('Blue team').check();
  await form.getByRole('button', { name: 'Schedule a session' }).click();
  await page.getByRole('link', { name: 'Wrap up' }).click();

  await expect(
    page.getByRole('heading', { level: 1, name: 'Wrap up: Incident drill' }),
  ).toBeVisible();
  await page
    .getByRole('group', { name: 'Attendance of Sam' })
    .getByRole('button', { name: 'Late' })
    .click();
  if (process.env.WRAP_SHOT) await page.screenshot({ path: process.env.WRAP_SHOT, fullPage: true });
  await page.getByRole('button', { name: 'Mark the 1 learner left present' }).click();
  await expect(page.getByText('All wrapped up. Thank you!')).toBeVisible();
  await expect(page.getByRole('list', { name: 'To finish' })).toHaveText(
    '✓ Register: 2 of 2 marked · done',
  );

  // The certificates follow from the session: nobody to pick, no hours to type
  await page.getByRole('link', { name: 'Prepare certificates' }).click();
  const people = page.getByRole('list', { name: 'People' });
  await expect(people.getByRole('checkbox', { name: 'Sara' })).toBeChecked();
  await expect(people.getByRole('checkbox', { name: 'Sam' })).toBeChecked();
  await expect(people).toContainText('2 h 00');
  await page.getByText('Preview: Sam').click();
  await expect(page.getByRole('article', { name: 'End-of-training attestation' })).toContainText(
    'What was learnt was not assessed.',
  );
});
