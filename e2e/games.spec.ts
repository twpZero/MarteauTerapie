import { expect, test, type Page } from '@playwright/test';

test.use({ locale: 'en-GB' });

/** A tiny game like the ones Claude writes: keeps a best score and reports a win. */
const game = `<!doctype html>
<html lang="en">
  <head><meta charset="utf-8"><title>Port quest</title></head>
  <body>
    <p id="isolation"></p>
    <p id="best"></p>
    <button id="win">Win the round</button>
    <script>
      let isolated = false;
      try { parent.document.title; } catch (e) { isolated = true; }
      document.getElementById('isolation').textContent = isolated ? 'isolated' : 'NOT isolated';
      const show = () =>
        (document.getElementById('best').textContent = 'best ' + (localStorage.getItem('best') || 0));
      show();
      document.getElementById('win').onclick = () => {
        localStorage.setItem('best', '80');
        show();
        window.parent.postMessage({ type: 'marteauterapie:result', score: 80, passed: true }, '*');
      };
    </script>
  </body>
</html>`;

async function createProfile(page: Page, name: string) {
  await page.getByLabel('Display name').fill(name);
  await page.getByRole('button', { name: 'Create my profile' }).click();
  await expect(page.getByText(`Hello ${name}`)).toBeVisible();
}

test('an uploaded game runs sandboxed and its result passes the exercise', async ({ page }) => {
  await page.goto('/');
  await createProfile(page, 'Tom');
  await page.getByLabel('Organisation name').fill('ACME');
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  await page.getByRole('link', { name: 'Courses', exact: true }).click();
  const create = page.getByRole('form', { name: 'New course' });
  await create.getByLabel('Title').fill('Ports');
  await create.getByRole('button', { name: 'Create' }).click();
  await page.getByLabel('Lesson title').fill('Scanning');
  await page.getByRole('button', { name: 'Add lesson' }).click();

  await page.getByRole('button', { name: 'Add scored game' }).click();
  const builder = page.getByRole('form', { name: 'Add scored game' });
  await builder.getByLabel('Exercise title').fill('Port quest');
  await builder.getByLabel('Game file (.html)').setInputFiles({
    name: 'port-quest.html',
    mimeType: 'text/html',
    buffer: Buffer.from(game),
  });
  await expect(builder.getByLabel('Game HTML')).toHaveValue(game);
  await builder.getByLabel('Score needed to pass (%)').fill('70');
  await builder.getByRole('button', { name: 'Save exercise' }).click();
  await expect(page.getByText('(game)')).toBeVisible();

  await page.getByRole('link', { name: 'Preview' }).click();
  const frame = page.frameLocator('iframe[title="Port quest"]');
  await expect(frame.getByText('isolated', { exact: true })).toBeVisible();
  await expect(frame.getByText('best 0')).toBeVisible();
  await frame.getByRole('button', { name: 'Win the round' }).click();
  await expect(frame.getByText('best 80')).toBeVisible();
  await expect(page.getByRole('status')).toHaveText('Passed');
  await expect(page.getByText('1 attempt, best 80%')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Mark lesson as complete' })).toBeEnabled();
});
