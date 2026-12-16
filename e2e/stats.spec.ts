import { expect, test, type Page } from '@playwright/test';

test.use({ locale: 'en-GB', viewport: { width: 1280, height: 900 } });

async function createProfile(page: Page, name: string) {
  await page.getByLabel('Display name').fill(name);
  await page.getByRole('button', { name: 'Create my profile' }).click();
  await expect(page.getByText(`Hello ${name}`)).toBeVisible();
}

async function joinHere(page: Page, name: string, token: string) {
  await page.getByLabel('Profile').selectOption({ label: 'New profile…' });
  await createProfile(page, name);
  await page.getByLabel('Invite code or link').fill(token);
  await page.getByRole('button', { name: 'Join' }).click();
  await expect(page.getByTestId('my-roles')).toBeVisible();
}

// Two devices: the teacher's (with two learners' profiles) and a tutor who follows one group.
test('a group’s stats viewer sees its learners’ attendance and progress, and nobody else’s', async ({
  browser,
}) => {
  test.setTimeout(150_000);
  const tom = await (await browser.newContext()).newPage();
  const ana = await (await browser.newContext()).newPage();

  await tom.goto('/');
  await createProfile(tom, 'Tom');
  await tom.getByLabel('Organisation name').fill('ACME');
  await tom.getByRole('button', { name: 'Create', exact: true }).click();
  await expect(tom.getByRole('link', { name: /^Sync: Connected/ })).toBeVisible();
  await tom.getByRole('link', { name: 'Organisation' }).click();
  await tom.getByLabel('Number of uses').fill('3');
  await tom.getByRole('button', { name: 'Create invite' }).click();
  const token = await tom.getByTestId('invite-token').innerText();
  const link = await tom.getByTestId('invite-link').innerText();

  // A course of two lessons, shared with the organisation
  await tom.getByRole('link', { name: 'Courses', exact: true }).click();
  const create = tom.getByRole('form', { name: 'New course' });
  await create.getByLabel('Title').fill('Recon 101');
  await create.getByRole('button', { name: 'Create' }).click();
  await tom.getByLabel('Lesson title').fill('robots.txt');
  await tom.getByRole('button', { name: 'Add lesson' }).click();
  await tom.getByRole('button', { name: 'Add flag challenge' }).click();
  const flag = tom.getByRole('form', { name: 'Add flag challenge' });
  await flag.getByLabel('Exercise title').fill('Hidden path');
  await flag.getByLabel('Instructions').fill('What does robots.txt hide?');
  await flag.getByLabel(/^Flag/).fill('FLAG{admin}');
  await flag.getByRole('button', { name: 'Save exercise' }).click();
  await tom.getByRole('link', { name: '← Edit course' }).click();
  await tom.getByLabel('Lesson title').fill('Directory brute force');
  await tom.getByRole('button', { name: 'Add lesson' }).click();
  await tom.getByRole('link', { name: '← Edit course' }).click();
  await tom.getByRole('button', { name: 'Publish' }).click();
  await tom.getByRole('button', { name: 'Share' }).click();
  await expect(tom.getByText('Everyone in the organisation · View')).toBeVisible();

  // Sara finishes the first lesson; Sam misses the flag
  await joinHere(tom, 'Sara', token);
  await tom.getByRole('link', { name: 'Courses', exact: true }).click();
  await tom.getByRole('link', { name: 'Recon 101' }).click();
  await tom.getByRole('link', { name: 'Start' }).click();
  await tom.getByLabel('Flag', { exact: true }).fill('flag{ADMIN}');
  await tom.getByRole('button', { name: 'Submit' }).click();
  await tom.getByRole('button', { name: 'Mark lesson as complete' }).click();
  await expect(tom.getByRole('link', { name: 'Next lesson' })).toBeVisible();
  await joinHere(tom, 'Sam', token);
  await tom.getByRole('link', { name: 'Courses', exact: true }).click();
  await tom.getByRole('link', { name: 'Recon 101' }).click();
  await tom.getByRole('link', { name: 'Start' }).click();
  await tom.getByLabel('Flag', { exact: true }).fill('flag{nope}');
  await tom.getByRole('button', { name: 'Submit' }).click();
  await expect(tom.getByText('Not yet, score 0%. Try again.')).toBeVisible();

  // Ana, a tutor, joins from her own device
  await ana.goto(link.slice(link.indexOf('#')).replace(/^/, '/'));
  await ana.getByLabel('Display name').fill('Ana');
  await ana.getByRole('button', { name: 'Create my profile' }).click();
  await expect(ana.getByRole('heading', { name: 'Join ACME' })).toBeVisible({ timeout: 30_000 });
  await ana.getByRole('button', { name: 'Join' }).click();
  await expect(ana.getByTestId('my-roles')).toBeVisible();
  await expect(ana.getByRole('link', { name: 'Statistics' })).toHaveCount(0);

  // Two groups; Ana follows the blue one only
  await tom.getByLabel('Profile').selectOption({ label: 'Tom' });
  await tom.getByRole('link', { name: 'Groups' }).click();
  const groupForm = tom.getByRole('form', { name: 'Create group' });
  for (const [group, learner] of [
    ['Blue team', 'Sara'],
    ['Red team', 'Sam'],
  ] as const) {
    await groupForm.getByLabel('Name').fill(group);
    await groupForm.getByRole('button', { name: 'Create group' }).click();
    const card = tom.getByRole('article', { name: group });
    await card.getByLabel('Add member').selectOption({ label: learner });
    await card.getByRole('button', { name: 'Add' }).click();
    await expect(card.getByText('2 members')).toBeVisible();
  }
  const blue = tom.getByRole('article', { name: 'Blue team' });
  await expect(blue.getByLabel('Add member')).toContainText('Ana', { timeout: 30_000 });
  await blue.getByLabel('Add member').selectOption({ label: 'Ana' });
  await blue.getByLabel('Role in the group').selectOption({ label: 'Stats viewer' });
  await blue.getByRole('button', { name: 'Add' }).click();
  await expect(blue.getByText('stats viewer', { exact: true })).toBeVisible();

  // A past session for both groups, and its register
  await tom.getByRole('link', { name: 'Sessions' }).click();
  await tom.getByRole('button', { name: 'Schedule a session' }).click();
  const form = tom.getByRole('form', { name: 'Schedule a session' });
  await form.getByLabel('Title').fill('Recon lab');
  await form.getByLabel('Date').fill('2025-09-15');
  await form.getByLabel('Blue team').check();
  await form.getByLabel('Red team').check();
  await form.getByRole('button', { name: 'Schedule a session' }).click();
  await tom.getByLabel('Attendance of Sara').selectOption('present');
  await tom.getByLabel('Attendance of Sam').selectOption('absent');
  await tom.getByRole('button', { name: 'Save register' }).click();
  await expect(tom.getByText('Register saved')).toBeVisible();

  // The teacher sees both groups
  await tom.getByRole('link', { name: 'Statistics' }).click();
  const tiles = tom.getByLabel('Key figures');
  await expect(tiles).toContainText('Attendance rate50%');
  await expect(tom.getByRole('row', { name: /Blue team/ })).toBeVisible();
  await expect(tom.getByRole('row', { name: /Red team/ })).toBeVisible();
  await tom.screenshot({ path: test.info().outputPath('overview.png'), fullPage: true });
  await tom.getByRole('link', { name: 'Recon 101' }).click();
  await expect(
    tom.getByRole('listitem', { name: /robots\.txt: Reached by 2, completed by 1/ }),
  ).toBeVisible();
  await tom.screenshot({ path: test.info().outputPath('course.png'), fullPage: true });

  // Ana's device gets the blue group's keys: she sees Sara's record, and nothing of Sam
  await expect(ana.getByRole('link', { name: 'Statistics' })).toBeVisible({ timeout: 30_000 });
  await ana.getByRole('link', { name: 'Statistics' }).click();
  await expect(ana.getByRole('row', { name: /Blue team/ })).toBeVisible();
  await expect(ana.getByRole('row', { name: /Red team/ })).toHaveCount(0);
  await ana.getByRole('link', { name: 'Blue team' }).click();
  await expect(ana.getByRole('row', { name: /Recon lab/ })).toContainText('100%', {
    timeout: 30_000,
  });
  const matrix = ana.getByRole('table', { name: 'Course completion' });
  await expect(matrix.getByRole('row', { name: /Sara/ })).toContainText('1/2 lessons');
  await expect(matrix.getByRole('row', { name: /Sam/ })).toHaveCount(0);
  await ana.screenshot({ path: test.info().outputPath('group.png'), fullPage: true });
  await matrix.getByRole('link', { name: 'Sara' }).click();
  await expect(ana.getByRole('row', { name: /Recon lab/ })).toContainText('Present');
});
