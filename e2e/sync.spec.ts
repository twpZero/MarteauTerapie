import { expect, test, type Page } from '@playwright/test';

test.use({ locale: 'en-GB' });

async function createProfile(page: Page, name: string) {
  await page.getByLabel('Display name').fill(name);
  await page.getByRole('button', { name: 'Create my profile' }).click();
  await expect(page.getByText(`Hello ${name}`)).toBeVisible();
}

// Each browser context is a separate device: its own storage, keys and event log.
test('two devices share an organisation live through an invite link', async ({ browser }) => {
  test.setTimeout(90_000);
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

  // Sara opens the link on her device, creates a profile and joins
  await sara.goto(link.slice(link.indexOf('#')).replace(/^/, '/'));
  await sara.getByLabel('Display name').fill('Sara');
  await sara.getByRole('button', { name: 'Create my profile' }).click();
  await expect(sara.getByRole('heading', { name: 'Join ACME' })).toBeVisible({ timeout: 30_000 });
  await sara.getByRole('button', { name: 'Join' }).click();
  await expect(sara.getByTestId('my-roles')).toHaveText('Your roles in ACME: Student');

  // Tom sees her arrive, live
  await expect(tom.getByTestId('online')).toContainText('Sara');
  await expect(tom.getByRole('cell', { name: 'Sara', exact: true })).toBeVisible();

  // A course Tom shares appears on Sara's device without reloading
  await tom.getByRole('link', { name: 'Courses', exact: true }).click();
  const create = tom.getByRole('form', { name: 'New course' });
  await create.getByLabel('Title').fill('Recon 101');
  await create.getByRole('button', { name: 'Create' }).click();
  await tom.getByLabel('Lesson title').fill('robots.txt');
  await tom.getByRole('button', { name: 'Add lesson' }).click();
  await tom.getByRole('link', { name: '← Edit course' }).click();
  await tom.getByRole('button', { name: 'Publish' }).click();
  await tom.getByRole('button', { name: 'Share' }).click();
  await sara.getByRole('link', { name: 'Courses', exact: true }).click();
  await expect(sara.getByRole('link', { name: 'Recon 101' })).toBeVisible();
});

test('a second device joins a profile once the first one approves it', async ({ browser }) => {
  test.setTimeout(90_000);
  const phone = await (await browser.newContext()).newPage();
  const laptop = await (await browser.newContext()).newPage();

  await phone.goto('/');
  await createProfile(phone, 'Olga');
  await phone.getByLabel('Organisation name').fill('Blue team');
  await phone.getByRole('button', { name: 'Create', exact: true }).click();
  await phone.getByRole('link', { name: 'Devices' }).click();
  await phone.getByRole('button', { name: 'Add another device' }).click();
  const link = await phone.getByTestId('pair-link').innerText();

  await laptop.goto(link.slice(link.indexOf('#')).replace(/^/, '/'));
  await expect(laptop.getByRole('heading', { name: 'Add this device to Olga' })).toBeVisible({
    timeout: 30_000,
  });
  const code = laptop.getByTestId('pair-code');
  await expect(code).toHaveText(/^\d{3} \d{3}$/);
  await expect(phone.getByTestId('pair-code-approve')).toHaveText(await code.innerText());
  await phone.getByRole('button', { name: 'Approve this device' }).click();

  await expect(laptop.getByText('Hello Olga')).toBeVisible();
  await expect(laptop.getByTestId('my-roles')).toHaveText('Your roles in Blue team: Owner');
  await expect(phone.getByTestId('device-count')).toHaveText('Your profile is on 2 devices.');
});
