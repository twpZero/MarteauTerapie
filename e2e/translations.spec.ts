import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { openPage } from './nav';

test.use({ locale: 'en-GB' });

async function createProfile(page: Page, name: string) {
  await page.getByLabel('Display name').fill(name);
  await page.getByRole('button', { name: 'Create my profile' }).click();
  await expect(page.getByText(`Hello ${name}`)).toBeVisible();
}

test('a course translated by its teacher is read, passed and kept in both languages', async ({
  page,
}) => {
  await page.goto('/');
  await createProfile(page, 'Tom');
  await page.getByLabel('Organisation name').fill('ACME');
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  await openPage(page, 'Organisation');
  await page.getByRole('button', { name: 'Create invite' }).click();
  const token = await page.getByTestId('invite-token').innerText();

  await openPage(page, 'Courses');
  const create = page.getByRole('form', { name: 'New course' });
  await create.getByLabel('Title').fill('Web basics');
  await create.getByRole('button', { name: 'Create' }).click();
  await page.getByLabel('Lesson title').fill('Ports');
  await page.getByRole('button', { name: 'Add lesson' }).click();
  await page.getByRole('button', { name: 'Add text' }).click();
  await page.getByLabel('Text (Markdown)').fill('A port is a door.');
  await page.getByRole('button', { name: 'Save lesson' }).click();
  await expect(page.getByText('Saved')).toBeVisible();
  await page.getByRole('button', { name: 'Add quiz' }).click();
  const quiz = page.getByRole('form', { name: 'Add quiz' });
  await quiz.getByLabel('Exercise title').fill('Check');
  await quiz.getByLabel('Question', { exact: true }).fill('HTTPS port?');
  await quiz.getByLabel(/^Choices/).fill('*Port 443\nPort 80');
  await quiz.getByRole('button', { name: 'Save exercise' }).click();
  await expect(page.getByText('(quiz)')).toBeVisible();
  await page.getByRole('link', { name: '← Edit course' }).click();
  await page.getByRole('button', { name: 'Publish' }).click();
  await page.getByRole('button', { name: 'Share' }).click();
  await expect(page.getByText('Everyone in the organisation · View')).toBeVisible();

  // Side by side on a computer, one above the other on a phone
  await page.getByRole('link', { name: 'Translate' }).click();
  await page.getByLabel(/^Translation \(Title\): Web basics/).fill('Les bases du web');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText('1 of 7 passages done')).toBeVisible();
  await page.getByRole('heading', { name: 'Ports' }).click();
  const text = page.getByRole('textbox', { name: /A port is a door/ });
  const original = page.getByText('A port is a door.', { exact: true });
  const side = async () => {
    const [a, b] = [(await original.boundingBox())!, (await text.boundingBox())!];
    return b.x > a.x + a.width ? 'beside' : b.y > a.y ? 'below' : 'elsewhere';
  };
  expect(await side()).toBe('beside');
  const desktop = page.viewportSize()!;
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await side()).toBe('below');
  await expect.poll(() => page.evaluate<number>('document.documentElement.scrollWidth')).toBe(390);
  await page.setViewportSize(desktop);

  await text.fill('Un port est une porte.');
  await page.getByRole('textbox', { name: /Port 443/ }).fill('Le port 443');
  await page.getByRole('button', { name: 'Save lesson' }).click();
  await expect(page.getByText('3 of 7 passages done')).toBeVisible();
  await page.getByRole('button', { name: 'Publish in French' }).click();
  await expect(page.getByRole('button', { name: 'Unpublish in French' })).toBeVisible();

  // Sara reads in French, passes in French, and keeps her progress in English
  await page.getByLabel('Profile').selectOption({ label: 'New profile…' });
  await createProfile(page, 'Sara');
  await page.getByLabel('Invite code or link').fill(token);
  await page.getByRole('button', { name: 'Join' }).click();
  await expect(page.getByTestId('my-roles')).toBeVisible();
  await openPage(page, 'Courses');
  await page.getByLabel('Language').selectOption({ label: 'Français' });
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
  await page.getByRole('link', { name: 'Les bases du web' }).click();
  await page.getByRole('link', { name: 'Commencer' }).click();
  await expect(page.getByText('Un port est une porte.')).toBeVisible();
  await page.getByLabel('Le port 443').check();
  await page.getByRole('button', { name: 'Valider' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Réussi' })).toBeVisible();
  await page.getByLabel('Langue').selectOption({ label: 'English' });
  await expect(page.getByText('A port is a door.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Mark lesson as complete' })).toBeEnabled();
  await page.reload();
  await expect(page.getByText('A port is a door.')).toBeVisible();
  await expect(page.getByText('1 attempt, best 100%')).toBeVisible();
});

test('the browser suggests what is missing, and says so where it cannot', async ({ page }) => {
  // The real one needs a model download: this one marks what it was given
  await page.addInitScript(`
    globalThis.Translator = {
      availability: async () => 'downloadable',
      create: async ({ targetLanguage }) => ({
        translate: async (text) => targetLanguage + ': ' + text,
        destroy() {},
      }),
    };
  `);
  await page.goto('/');
  await createProfile(page, 'Tom');
  await page.getByLabel('Organisation name').fill('ACME');
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  await openPage(page, 'Courses');
  const create = page.getByRole('form', { name: 'New course' });
  await create.getByLabel('Title').fill('Web basics');
  await create.getByRole('button', { name: 'Create' }).click();
  await page.getByRole('link', { name: 'Translate' }).click();
  await page.getByRole('button', { name: 'Suggest the missing passage' }).click();
  await expect(page.getByText('1 passage suggested.')).toBeVisible();
  await expect(page.getByRole('textbox', { name: /Web basics/ })).toHaveValue('fr: Web basics');
  await page.getByRole('button', { name: 'Mark as checked: Web basics' }).click();
  await expect(page.getByText('1 of 1 passages done')).toBeVisible();

  await page.addInitScript('delete globalThis.Translator');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Translate into French' })).toBeVisible();
  await expect(page.getByRole('button', { name: /^Suggest/ })).toHaveCount(0);
});

test('a translator works on a file, and the course takes it back', async ({ page }) => {
  await page.goto('/');
  await createProfile(page, 'Tom');
  await page.getByLabel('Organisation name').fill('ACME');
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  await openPage(page, 'Courses');
  const create = page.getByRole('form', { name: 'New course' });
  await create.getByLabel('Title').fill('Détection & <réponse>');
  await create.getByRole('button', { name: 'Create' }).click();
  await page.getByRole('link', { name: 'Translate' }).click();
  await page.getByText('Translate in another tool').click();
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download the file' }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe('detection-reponse-en-fr.xlf');
  const text = await readFile(await file.path(), 'utf8');
  expect(text).toContain('<source>Détection &amp; &lt;réponse&gt;</source>');

  // Some tools save in UTF-16
  const translated = text
    .replace('</source>', '</source><target state="translated">Traduit &amp; relu</target>')
    .replace('encoding="UTF-8"', 'encoding="UTF-16"');
  await page.getByLabel('Import a translated file').setInputFiles({
    name: 'back.xlf',
    mimeType: 'application/xliff+xml',
    buffer: Buffer.from(`\uFEFF${translated}`, 'utf16le'),
  });
  await expect(page.getByText('back.xlf: 1 passage to import')).toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(() => page.evaluate<number>('document.documentElement.scrollWidth')).toBe(390);
  await page.getByRole('button', { name: 'Import', exact: true }).click();
  await expect(page.getByText('1 passage imported.')).toBeVisible();
  await expect(page.getByRole('textbox', { name: /Détection/ })).toHaveValue('Traduit & relu');
});
