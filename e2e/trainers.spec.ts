import { expect, test, type Page } from '@playwright/test';
import { openPage } from './nav';

test.use({ locale: 'en-GB', viewport: { width: 1280, height: 900 } });

async function createProfile(page: Page, name: string) {
  await page.getByLabel('Display name').fill(name);
  await page.getByRole('button', { name: 'Create my profile' }).click();
  await expect(page.getByText(`Hello ${name}`)).toBeVisible();
}

const openTab = (page: Page, name: string) =>
  page
    .getByRole('navigation', { name: 'Parts of this profile' })
    .getByRole('link', { name })
    .click();

// Two devices: the programme manager's and a trainer's. The trainer's logbook is sealed on
// his device and reaches the manager's once his device has passed her the coaching key.
test('a trainer logs his week and claims a badge; the manager reads it and awards a grade', async ({
  browser,
}, testInfo) => {
  test.setTimeout(150_000);
  const olga = await (await browser.newContext()).newPage();
  const tom = await (await browser.newContext()).newPage();

  await olga.goto('/');
  await createProfile(olga, 'Olga');
  await olga.getByLabel('Organisation name').fill('ACME');
  await olga.getByRole('button', { name: 'Create', exact: true }).click();
  await expect(olga.getByRole('link', { name: /^Sync: Connected/ })).toBeVisible();
  await openPage(olga, 'Organisation');
  await olga.getByLabel('Role').selectOption({ label: 'Trainer' });
  await olga.getByRole('button', { name: 'Create invite' }).click();
  const link = await olga.getByTestId('invite-link').innerText();

  await tom.goto(link.slice(link.indexOf('#')).replace(/^/, '/'));
  await tom.getByLabel('Display name').fill('Tom');
  await tom.getByRole('button', { name: 'Create my profile' }).click();
  await expect(tom.getByRole('heading', { name: 'Join ACME' })).toBeVisible({ timeout: 30_000 });
  await tom.getByRole('button', { name: 'Join' }).click();
  await expect(tom.getByTestId('my-roles')).toBeVisible();

  // Olga starts the programme: Tom is in it with his role
  await openPage(olga, 'Trainers');
  await olga.getByRole('button', { name: 'Use this framework' }).click();
  await expect(olga.getByRole('link', { name: 'Tom' })).toBeVisible({ timeout: 30_000 });

  // Tom's device receives it: he adds a flight record and claims a badge checked on his work
  await openPage(tom, 'Trainers', { timeout: 30_000 });
  await tom.getByRole('link', { name: 'Tom' }).click();
  await expect(tom.getByRole('heading', { name: 'Logbook' })).toBeVisible();
  const week = tom.getByRole('form', { name: 'Add a flight record' });
  await week.getByLabel('Face-to-face hours outside platform sessions').fill('12');
  await week.getByLabel('Deliberate practice (h)').fill('2');
  await week
    .getByLabel('Skill worked on')
    .selectOption({ label: 'S1 · Presence: posture, voice, pace' });
  await week.getByLabel('Action point').fill('Two-second pause before key ideas');
  await week.getByLabel('Talking time (%)').fill('48');
  await week.getByRole('button', { name: 'Save the record' }).click();
  await expect(tom.getByText(/^Working on:/).locator('..')).toContainText(
    'Two-second pause before key ideas',
  );
  await openTab(tom, 'Skills');
  await tom.getByRole('heading', { name: 'H1 · Analyse the need and set objectives' }).click();
  await tom.getByText('H1.1 · Action verb').click();
  await tom.getByRole('button', { name: 'Claim H1.1' }).click();
  await expect(tom.getByText(/Confirmed by Tom/)).toBeVisible();
  await openTab(tom, 'Overview');
  const showRank = tom.getByRole('checkbox', { name: 'Show my rank to the organisation' });
  await showRank.click();
  await expect(showRank).toBeChecked();

  // Olga reads his logbook once the key has reached her device, rates a session and
  // awards grade 1 after the exam
  await olga.getByRole('link', { name: 'Tom' }).click();
  await expect(olga.getByText(/^Working on:/).locator('..')).toContainText(
    'Two-second pause before key ideas',
    { timeout: 30_000 },
  );
  await olga.getByText('Record an observed session').click();
  const observed = olga.getByRole('form', { name: 'Record an observed session' });
  await observed.getByLabel('Skill').selectOption({ label: 'S1 · Presence: posture, voice, pace' });
  await observed.getByLabel('Highest star fully seen').selectOption('2');
  await observed.getByLabel('Audience', { exact: true }).fill('dev');
  await observed.getByRole('button', { name: 'Save the observation' }).click();
  await expect(olga.getByRole('table', { name: 'Observed sessions' })).toContainText('dev');
  await olga.getByText('Award a grade after the exam').click();
  const exam = olga.getByRole('form', { name: 'Award a grade after the exam' });
  await exam.getByLabel('Grade').selectOption('1');
  await exam.getByRole('button', { name: 'Award the grade' }).click();
  await expect(olga.getByText('Grade 1, awarded by Olga')).toBeVisible();
  await olga.screenshot({ path: testInfo.outputPath('trainer-coach.png'), fullPage: true });

  // Back on Tom's device: his rank, and the observation in his file
  await expect(tom.getByRole('img', { name: /Tom, User \(grade 1\), 1 of 80/ })).toBeVisible({
    timeout: 30_000,
  });
  await openTab(tom, 'Coaching');
  await expect(tom.getByRole('table', { name: 'Observed sessions' })).toContainText('Olga');
  // On a narrow phone his profile keeps its four parts in sight
  await tom.setViewportSize({ width: 360, height: 780 });
  for (const name of ['Overview', 'Skills', 'Teaching', 'Coaching']) {
    await openTab(tom, name);
    await expect(tom.getByRole('link', { name: 'Coaching' })).toBeInViewport({ ratio: 1 });
    expect(
      await tom.evaluate<number>('document.documentElement.scrollWidth - window.innerWidth'),
    ).toBeLessThanOrEqual(0);
  }
  await tom.setViewportSize({ width: 1280, height: 900 });
  await openPage(tom, 'Trainers');
  await expect(tom.getByText('Tom earned the micro-badge H1.1 · Action verb')).toBeVisible();
  await tom.screenshot({ path: testInfo.outputPath('trainers-team.png'), fullPage: true });
  await tom.getByRole('link', { name: /^The framework/ }).click();
  await expect(tom.getByRole('heading', { name: 'The five-star scale' })).toBeVisible();
});
