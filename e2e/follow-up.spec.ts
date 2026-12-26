import { expect, test, type Page } from '@playwright/test';
import { openPage } from './nav';

test.use({ locale: 'en-GB' });

async function createProfile(page: Page, name: string) {
  await page.getByLabel('Display name').fill(name);
  await page.getByRole('button', { name: 'Create my profile' }).click();
  await expect(page.getByText(`Hello ${name}`)).toBeVisible();
}

// Two devices: a learner answers on their phone, and the trainer follows up.
test('a learner gives an opinion on their phone, and the trainer plans a catch-up', async ({
  browser,
}) => {
  test.setTimeout(90_000);
  const tom = await (await browser.newContext()).newPage();
  const phone = { viewport: { width: 360, height: 760 }, hasTouch: true, isMobile: true };
  const sara = await (await browser.newContext(phone)).newPage();

  await tom.goto('/');
  await createProfile(tom, 'Tom');
  await tom.getByLabel('Organisation name').fill('ACME');
  await tom.getByRole('button', { name: 'Create', exact: true }).click();
  await expect(tom.getByRole('link', { name: /^Sync: Connected/ })).toBeVisible();
  await openPage(tom, 'Organisation');
  await tom.getByRole('button', { name: 'Create invite' }).click();
  const link = await tom.getByTestId('invite-link').innerText();
  await sara.goto(`/${link.slice(link.indexOf('#'))}`);
  await createProfileOnJoin(sara, 'Sara');

  // Held yesterday
  await openPage(tom, 'Sessions');
  await tom.getByRole('button', { name: 'Schedule a session' }).click();
  const form = tom.getByRole('form', { name: 'Schedule a session' });
  await form.getByLabel('Title').fill('Network scanning');
  const day = (n: number) =>
    tom.evaluate((d) => new Date(Date.now() + d * 86_400_000).toLocaleDateString('en-CA'), n);
  await form.getByLabel('Date').fill(await day(-1));
  await form.getByLabel('Invite someone by name').selectOption({ label: 'Sara' });
  await form.getByRole('button', { name: 'Schedule a session' }).click();
  await expect(tom.getByRole('heading', { level: 1, name: 'Network scanning' })).toBeVisible();

  await sara.goto('/#/');
  await sara.getByRole('link', { name: /How was Network scanning/ }).click();
  const opinion = sara.getByRole('form', { name: 'My opinion of the training' });
  await opinion
    .getByRole('group', { name: /The content met/ })
    .getByLabel('4')
    .check();
  await opinion.getByLabel(/^What should change/).fill('More labs');
  const wide = await sara.locator('html').evaluate((el) => el.scrollWidth);
  expect(wide).toBeLessThanOrEqual(360);
  await opinion.getByRole('button', { name: 'Send my answers' }).click();
  await expect(sara.getByText('Thank you, your answers are saved.')).toBeVisible();

  await tom.getByRole('link', { name: 'Wrap up' }).click();
  await expect(tom.getByRole('region', { name: 'What learners say' })).toContainText(
    'More labs — Sara',
    { timeout: 20_000 },
  );
  await tom.getByRole('button', { name: 'Absent' }).click();
  await tom.getByRole('link', { name: 'Plan a catch-up for 1 person' }).click();
  await expect(form.getByLabel('Title')).toHaveValue('Catch-up: Network scanning');
  await form.getByLabel('Date').fill(await day(7));
  await form.getByRole('button', { name: 'Schedule a session' }).click();
  await expect(tom.getByRole('link', { name: 'Completes Network scanning' })).toBeVisible();
});

async function createProfileOnJoin(page: Page, name: string) {
  await page.getByLabel('Display name').fill(name);
  await page.getByRole('button', { name: 'Create my profile' }).click();
  await expect(page.getByRole('heading', { name: 'Join ACME' })).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: 'Join' }).click();
  await expect(page.getByTestId('my-roles')).toBeVisible();
}
