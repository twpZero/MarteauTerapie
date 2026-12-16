import { expect, test, type Page } from '@playwright/test';

test.use({
  locale: 'en-GB',
  launchOptions: process.env.PW_CHROMIUM_PATH
    ? { executablePath: process.env.PW_CHROMIUM_PATH }
    : {},
});

async function createProfile(page: Page, name: string) {
  await page.getByLabel('Display name').fill(name);
  await page.getByRole('button', { name: 'Create my profile' }).click();
  await expect(page.getByText(`Hello ${name}`)).toBeVisible();
}

// Two devices: the teacher rates, the learner's device receives the points.
test('ECSF aptitudes rated in a session become the learner’s aptitude points', async ({
  browser,
}) => {
  test.setTimeout(120_000);
  const tom = await (await browser.newContext()).newPage();
  const sara = await (await browser.newContext()).newPage();

  await tom.goto('/');
  await createProfile(tom, 'Tom');
  await tom.getByLabel('Organisation name').fill('ACME');
  await tom.getByRole('button', { name: 'Create', exact: true }).click();
  await expect(tom.getByRole('link', { name: /^Sync: Connected/ })).toBeVisible();
  await tom.getByRole('link', { name: 'Organisation' }).click();
  await tom.getByRole('button', { name: 'Create invite' }).click();
  const link = await tom.getByTestId('invite-link').innerText();

  await sara.goto(link.slice(link.indexOf('#')).replace(/^/, '/'));
  await sara.getByLabel('Display name').fill('Sara');
  await sara.getByRole('button', { name: 'Create my profile' }).click();
  await expect(sara.getByRole('heading', { name: 'Join ACME' })).toBeVisible({ timeout: 30_000 });
  await sara.getByRole('button', { name: 'Join' }).click();
  await expect(sara.getByTestId('my-roles')).toHaveText('Your roles in ACME: Student');

  // Tom imports the frameworks, groups Sara and runs a session
  await tom.getByRole('link', { name: 'Skills' }).click();
  await tom.getByRole('link', { name: 'Manage the framework' }).first().click();
  await tom.getByRole('button', { name: 'Import all' }).click();
  await expect(tom.getByText('Imported')).toHaveCount(5);

  await tom.getByRole('link', { name: 'Groups' }).click();
  const groupForm = tom.getByRole('form', { name: 'Create group' });
  await groupForm.getByLabel('Name').fill('Blue team');
  await groupForm.getByRole('button', { name: 'Create group' }).click();
  const card = tom.getByRole('article', { name: 'Blue team' });
  await expect(card.getByLabel('Add member')).toContainText('Sara');
  await card.getByLabel('Add member').selectOption({ label: 'Sara' });
  await card.getByRole('button', { name: 'Add' }).click();
  await expect(card.getByText('2 members')).toBeVisible();

  await tom.getByRole('link', { name: 'Sessions' }).click();
  await tom.getByRole('button', { name: 'Schedule a session' }).click();
  const form = tom.getByRole('form', { name: 'Schedule a session' });
  await form.getByLabel('Title').fill('Incident drill');
  await form.getByLabel('Date').fill('2025-03-02');
  await form.getByLabel('Blue team').check();
  await form.getByRole('button', { name: 'Schedule a session' }).click();

  const ratings = tom.getByRole('region', { name: 'Rate aptitudes' });
  await ratings.getByLabel('One learner').check();
  await ratings.getByLabel('Job profile').selectOption({ label: 'Cyber Incident Responder' });
  const sheet = ratings.getByRole('form', { name: 'Aptitudes of Sara' });
  await sheet.getByLabel('Work under pressure').selectOption({ label: 'Proficient (+20 pts)' });
  await sheet.getByLabel('Incident handling tools').selectOption({ label: 'Expert (+30 pts)' });
  await sheet.getByRole('button', { name: 'Save ratings' }).click();
  await expect(sheet.getByRole('status')).toHaveText('Ratings saved.');

  // Sara's device gets the points
  await sara.getByRole('link', { name: 'Skills' }).click();
  await sara.getByRole('link', { name: 'Profile coverage' }).click();
  const responder = sara.getByRole('article', { name: 'Cyber Incident Responder' });
  await expect(responder.getByText('1 of 2 reached')).toBeVisible({ timeout: 30_000 });
  await expect(responder.getByText('1 of 13 reached')).toBeVisible();
  await responder.getByText('Soft skills').click();
  await responder.getByRole('link', { name: 'Work under pressure' }).click();
  await expect(sara.getByText(/Rated Proficient by Tom in Incident drill/)).toBeVisible();
});
