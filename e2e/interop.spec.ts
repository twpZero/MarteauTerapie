import { readFile } from 'node:fs/promises';
import { expect, test, type Page, type Route } from '@playwright/test';

test.use({ locale: 'en-GB' });

async function createProfile(page: Page, name: string) {
  await page.getByLabel('Display name').fill(name);
  await page.getByRole('button', { name: 'Create my profile' }).click();
  await expect(page.getByText(`Hello ${name}`)).toBeVisible();
}

interface Sent {
  verb: { display: Record<string, string> };
  actor: { name: string };
  object: { definition: { name: Record<string, string> } };
}

/** A learning record store, mocked at the network level, with CORS like a real one. */
async function fakeLrs(page: Page) {
  const statements: Sent[] = [];
  const cors = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-Experience-API-Version',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
  };
  await page.route('https://lrs.example.org/xapi/**', async (route: Route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    // xAPI's /about needs no credentials
    if (url.pathname.endsWith('/about')) {
      return route.fulfill({ headers: cors, json: { version: ['1.0.3'] } });
    }
    if (request.headers().authorization !== `Basic ${btoa('key:secret')}`) {
      return route.fulfill({ status: 401, headers: cors });
    }
    if (request.method() === 'GET')
      return route.fulfill({ headers: cors, json: { statements: [] } });
    statements.push(...(request.postDataJSON() as Sent[]));
    return route.fulfill({ status: 200, headers: cors, json: [] });
  });
  return statements;
}

test('a badge becomes a verifiable credential, and learning reaches the LRS', async ({ page }) => {
  test.setTimeout(60_000);
  const lrs = await fakeLrs(page);
  await page.goto('/');
  await createProfile(page, 'Tom');
  await page.getByLabel('Organisation name').fill('ACME');
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  await page.getByRole('link', { name: 'Organisation' }).click();
  await page.getByRole('button', { name: 'Create invite' }).click();
  const token = await page.getByTestId('invite-token').innerText();

  await page.getByRole('link', { name: 'Courses', exact: true }).click();
  const create = page.getByRole('form', { name: 'New course' });
  await create.getByLabel('Title').fill('Recon 101');
  await create.getByRole('button', { name: 'Create' }).click();
  await page.getByLabel('Lesson title').fill('robots.txt');
  await page.getByRole('button', { name: 'Add lesson' }).click();
  await page.getByRole('link', { name: '← Edit course' }).click();
  await page.getByRole('button', { name: 'Publish' }).click();
  await page.getByRole('button', { name: 'Share' }).click();
  await page.getByRole('link', { name: 'Badges' }).click();
  await page.getByRole('link', { name: 'Manage recognition' }).click();
  await page.getByRole('button', { name: 'New badge' }).click();
  const badge = page.getByRole('form', { name: 'New badge' });
  await badge.getByLabel('Name').fill('First steps');
  await badge.getByLabel('Add requirement').selectOption({ label: 'Recon 101' });
  await badge.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByRole('link', { name: 'First steps' })).toBeVisible();

  // Tom makes this device the issuer, and connects the LRS
  await page.getByRole('link', { name: 'Integrations' }).click();
  await page.getByRole('button', { name: 'Issue credentials from this device' }).click();
  await expect(page.getByTestId('issuer-did')).toHaveText(/^did:key:z6Mk/);
  const form = page.getByRole('form', { name: 'Learning record store' });
  await form.getByLabel('xAPI endpoint').fill('https://lrs.example.org/xapi/');
  await form.getByLabel('Key').fill('key');
  await form.getByLabel('Secret').fill('wrong');
  await form.getByRole('button', { name: 'Check connection' }).click();
  await expect(form.getByRole('alert')).toHaveText('The LRS refused this key and secret.');
  await form.getByLabel('Secret').fill('secret');
  await form.getByRole('button', { name: 'Check connection' }).click();
  await expect(form.getByRole('status')).toHaveText('Connected. The LRS supports xAPI 1.0.3.');
  await form.getByRole('button', { name: 'Save and start sending' }).click();
  await expect(page.getByText('Sending to')).toBeVisible();

  // Sara learns and earns the badge
  await page.getByLabel('Profile').selectOption({ label: 'New profile…' });
  await createProfile(page, 'Sara');
  await page.getByLabel('Invite code or link').fill(token);
  await page.getByRole('button', { name: 'Join' }).click();
  await page.getByRole('link', { name: 'Courses', exact: true }).click();
  await page.getByRole('link', { name: 'Recon 101' }).click();
  await page.getByRole('link', { name: 'Start' }).click();
  await page.getByRole('button', { name: 'Mark lesson as complete' }).click();
  await expect(page.getByText('Lesson completed')).toBeVisible();

  // The LRS gets the learning, and nothing else
  await expect
    .poll(() =>
      lrs.map((s) => `${s.actor.name} ${s.verb.display['en-US']} ${s.object.definition.name.en}`),
    )
    .toEqual(['Sara completed robots.txt', 'Sara completed Recon 101', 'Sara earned First steps']);

  // Sara asks for her credential; Tom's device signs it once he is back
  await page.getByRole('link', { name: 'Badges' }).click();
  await page
    .getByRole('region', { name: 'Earned' })
    .getByRole('link', { name: 'First steps' })
    .click();
  await page.getByRole('button', { name: 'Get the credential' }).click();
  await expect(page.getByTestId('credential-pending')).toBeVisible();
  await page.getByLabel('Profile').selectOption({ label: 'Tom' });
  await page.getByRole('link', { name: 'Integrations' }).click();
  await expect(page.getByTestId('pending-count')).toHaveText('0 waiting to be signed');
  await page.getByLabel('Profile').selectOption({ label: 'Sara' });
  await page.getByRole('link', { name: 'Badges' }).click();
  await page
    .getByRole('region', { name: 'Earned' })
    .getByRole('link', { name: 'First steps' })
    .click();
  await expect(page.getByTestId('credential-status')).toHaveText('Signature verified');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: 'Download credential' }).click(),
  ]);
  expect(download.suggestedFilename()).toBe('first-steps.credential.json');
  const file = await download.path();
  const credential = JSON.parse(await readFile(file, 'utf8')) as Record<string, unknown>;
  expect(credential.type).toEqual(['VerifiableCredential', 'OpenBadgeCredential']);

  // Anyone can check the downloaded file, even without a profile
  const stranger = await page.context().browser()!.newPage();
  await stranger.goto('/#/verify');
  await stranger.getByLabel('Credential file').setInputFiles(file);
  await stranger.getByRole('button', { name: 'Check' }).click();
  const result = stranger.getByTestId('verify-result');
  await expect(result).toContainText('Valid signature from the issuer named in the credential.');
  await expect(result).toContainText('First steps');
  await expect(result).toContainText('ACME');
});
