import { expect, test, type Page } from '@playwright/test';

test.use({
  locale: 'en-GB',
  // A fake camera and microphone, allowed without a prompt.
  launchOptions: {
    args: ['--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'],
    ...(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {}),
  },
});

async function createProfile(page: Page, name: string) {
  await page.getByLabel('Display name').fill(name);
  await page.getByRole('button', { name: 'Create my profile' }).click();
  await expect(page.getByText(`Hello ${name}`)).toBeVisible();
}

// Two devices: the teacher's and the learner's, each with its own storage and keys.
test('attendance reaches the learner’s own device, and the class meets in a built-in room', async ({
  browser,
}) => {
  test.setTimeout(120_000);
  const options = { permissions: ['camera', 'microphone'] };
  const tom = await (await browser.newContext(options)).newPage();
  const sara = await (await browser.newContext(options)).newPage();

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

  // Tom puts Sara in a group and schedules a session with a built-in video room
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
  await form.getByLabel('Title').fill('Network scanning');
  await form.getByLabel('Date').fill('2030-03-02');
  await form.getByLabel('Blue team').check();
  await form.getByLabel('Built-in room (small groups)').check();
  await form.getByRole('button', { name: 'Schedule a session' }).click();
  await expect(tom.getByRole('heading', { name: 'Network scanning', level: 1 })).toBeVisible();

  await tom.getByLabel('Attendance of Sara').selectOption('late');
  await tom.getByLabel('Minutes late, Sara').fill('5');
  await tom.getByRole('button', { name: 'Save register' }).click();
  await expect(tom.getByText('Register saved')).toBeVisible();

  // Sara's device receives her key, then her record
  await sara.getByRole('link', { name: 'Sessions' }).click();
  await sara.getByRole('link', { name: 'Network scanning' }).click();
  await expect(sara.getByTestId('my-status')).toHaveText('Late (5 min late)', { timeout: 30_000 });
  await expect(sara.getByRole('heading', { name: 'Attendance register' })).toHaveCount(0);
  // Her device keeps its box key: the record still opens after a reload
  await sara.reload();
  await expect(sara.getByTestId('my-status')).toHaveText('Late (5 min late)', { timeout: 15_000 });

  // Both join the built-in room: video flows directly between the two devices
  await tom.getByRole('button', { name: 'Join' }).click();
  await sara.getByRole('button', { name: 'Join' }).click();
  await expect(tom.getByRole('status').filter({ hasText: 'Connected' })).toBeVisible({
    timeout: 30_000,
  });
  await expect(sara.getByRole('status').filter({ hasText: 'Connected' })).toBeVisible();
  const remote = tom.getByLabel('Sara', { exact: true });
  await expect(remote).toBeVisible();
  await expect
    .poll(() => remote.evaluate((v) => (v as unknown as { videoWidth: number }).videoWidth), {
      timeout: 15_000,
    })
    .toBeGreaterThan(0);
  await sara.getByRole('button', { name: 'Leave' }).click();
  await expect(tom.getByRole('status').filter({ hasText: 'Waiting for others' })).toBeVisible({
    timeout: 15_000,
  });
});
