import { expect, test, type Page } from '@playwright/test';

test.use({ locale: 'en-GB' });

async function createProfile(page: Page, name: string) {
  await page.getByLabel('Display name').fill(name);
  await page.getByRole('button', { name: 'Create my profile' }).click();
  await expect(page.getByText(`Hello ${name}`)).toBeVisible();
}

async function run(page: Page, command: string) {
  const input = page.getByLabel('Command');
  await input.fill(command);
  await input.press('Enter');
  await expect(page.getByRole('log', { name: 'Terminal' })).toContainText(`$ ${command}`);
}

test('a learner contains an incident in a practice lab', async ({ page }) => {
  await page.goto('/');
  await createProfile(page, 'Tom');
  await page.getByLabel('Organisation name').fill('ACME');
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  await page.getByRole('link', { name: 'Organisation' }).click();
  await page.getByRole('button', { name: 'Create invite' }).click();
  const token = await page.getByTestId('invite-token').innerText();

  await page.getByRole('link', { name: 'Courses', exact: true }).click();
  const create = page.getByRole('form', { name: 'New course' });
  await create.getByLabel('Title').fill('Incident response');
  await create.getByRole('button', { name: 'Create' }).click();
  await page.getByLabel('Lesson title').fill('Containment');
  await page.getByRole('button', { name: 'Add lesson' }).click();
  await page.getByRole('button', { name: 'Add lab' }).click();
  const builder = page.getByRole('form', { name: 'Add lab' });
  await builder
    .getByLabel('Scenario')
    .selectOption({ label: 'Contain a crypto miner (medium, 30 min)' });
  await builder.getByRole('button', { name: 'Save exercise' }).click();
  await expect(page.getByText('(lab)')).toBeVisible();
  await page.getByRole('link', { name: '← Edit course' }).click();
  await page.getByRole('button', { name: 'Publish' }).click();
  await page.getByRole('button', { name: 'Share' }).click();
  await expect(page.getByText('Everyone in the organisation · View')).toBeVisible();

  await page.getByLabel('Profile').selectOption({ label: 'New profile…' });
  await createProfile(page, 'Sara');
  await page.getByLabel('Invite code or link').fill(token);
  await page.getByRole('button', { name: 'Join' }).click();
  await page.getByRole('link', { name: 'Labs' }).click();
  await page.getByRole('link', { name: 'Contain a crypto miner' }).click();

  const lab = page.getByRole('article', { name: 'Contain a crypto miner' });
  await lab.getByRole('button', { name: 'Start lab' }).click();
  await expect(lab.getByRole('timer', { name: 'Time left' })).toBeVisible();
  const terminal = page.getByRole('log', { name: 'Terminal' });

  await run(page, 'ps aux');
  await expect(terminal).toContainText('/usr/local/bin/.sysupdate');
  const stopMiner = lab.getByRole('button', { name: 'Check: Stop the mining process' });
  await stopMiner.click();
  await expect(lab.getByText('Not done yet on the machine.')).toBeVisible();
  await run(page, 'kill -9 4242');
  await stopMiner.click();
  await expect(lab.getByText('Met, 15 points')).toBeVisible();

  await run(page, 'ss -tp');
  await expect(terminal).toContainText('198.51.100.23:3333');
  await run(page, 'iptables -A OUTPUT -d 198.51.100.23 -j DROP');
  await lab.getByRole('button', { name: 'Check: Block traffic to the mining pool' }).click();
  await expect(lab.getByText('Met, 15 points')).toHaveCount(2);

  await run(page, 'grep -r FLAG /etc/cron.d/sysupdate');
  await expect(terminal).toContainText('FLAG{cr0n_brings_1t_back}');
  const answer = lab.getByLabel('Answer: Find the flag in the job that restarts the miner');
  await answer.fill('FLAG{cr0n_brings_1t_back}');
  await answer.press('Enter');
  await expect(lab.getByText('Score: 50 of 50 points')).toBeVisible();
  await expect(lab.getByText('Passed')).toBeVisible();

  // Practice labs live in the page: after a reload the lab is gone, the progress is not
  await page.reload();
  await expect(lab.getByText(/This lab is no longer running/)).toBeVisible();
  await expect(lab.getByText('Score: 50 of 50 points')).toBeVisible();
  await lab.getByRole('button', { name: 'Start a new lab' }).click();
  await expect(lab.getByRole('timer', { name: 'Time left' })).toBeVisible();
  await page.getByRole('button', { name: 'Mark lesson as complete' }).click();
  await expect(page.getByText('Lesson completed')).toBeVisible();
});
