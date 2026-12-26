import { expect, test, type Page } from '@playwright/test';
import { openPage } from './nav';

test.use({ locale: 'en-GB' });

async function createProfile(page: Page, name: string) {
  await page.getByLabel('Display name').fill(name);
  await page.getByRole('button', { name: 'Create my profile' }).click();
  await expect(page.getByText(`Hello ${name}`)).toBeVisible();
}

// Two devices: the code on the trainer's screen, signed on the learner's phone.
test('a learner signs in on their phone, and the trainer’s sheet fills itself', async ({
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

  // A session all day, with Sara invited by name
  await openPage(tom, 'Sessions');
  await tom.getByRole('button', { name: 'Schedule a session' }).click();
  const form = tom.getByRole('form', { name: 'Schedule a session' });
  await form.getByLabel('Title').fill('Network scanning');
  const today = await tom.evaluate(() => new Date().toLocaleDateString('en-CA'));
  await form.getByLabel('Date').fill(today);
  await form.getByLabel('From').fill('00:00');
  await form.getByLabel('To', { exact: true }).fill('23:59');
  await form.getByLabel('Invite someone by name').selectOption({ label: 'Sara' });
  await form.getByRole('button', { name: 'Schedule a session' }).click();
  await tom.getByRole('link', { name: 'Sign-in' }).click();
  await expect(tom.getByRole('heading', { name: '0 of 1 signed' })).toBeVisible();
  const code = await tom.getByTestId('signin-code').innerText();

  await sara.goto('/#/sessions');
  await sara.getByRole('link', { name: 'Network scanning' }).click();
  await sara.getByLabel('Code shown by the trainer').fill(code);
  await sara.getByRole('button', { name: 'I’m here' }).click();
  await expect(tom.getByRole('heading', { name: '1 of 1 signed' })).toBeVisible({
    timeout: 20_000,
  });
  await expect(sara.getByText(/✓ signed at/)).toBeVisible({ timeout: 20_000 });
  await expect(sara.getByTestId('my-status')).toHaveText('Present');
  const wide = await sara.locator('html').evaluate((el) => el.scrollWidth);
  expect(wide).toBeLessThanOrEqual(360);

  await tom.getByRole('link', { name: 'Attendance sheet' }).click();
  await tom.getByRole('button', { name: 'Sign the sheet as trainer' }).click();
  await expect(tom.getByRole('article', { name: 'Attendance sheet' })).toContainText(
    'Signed electronically on',
  );
});

async function createProfileOnJoin(page: Page, name: string) {
  await page.getByLabel('Display name').fill(name);
  await page.getByRole('button', { name: 'Create my profile' }).click();
  await expect(page.getByRole('heading', { name: 'Join ACME' })).toBeVisible({ timeout: 30_000 });
  await page.getByRole('button', { name: 'Join' }).click();
  await expect(page.getByTestId('my-roles')).toBeVisible();
}
