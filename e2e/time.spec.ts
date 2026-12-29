import { expect, test, type Page } from '@playwright/test';
import { openPage } from './nav';

test.use({ locale: 'en-GB', viewport: { width: 1280, height: 900 } });

async function createProfile(page: Page, name: string) {
  await page.getByLabel('Display name').fill(name);
  await page.getByRole('button', { name: 'Create my profile' }).click();
  await expect(page.getByText(`Hello ${name}`)).toBeVisible();
}

// Two devices: HR's (the owner) and a learner's. The learner's device measures her active
// time in a lesson and seals it with her own key, which the owner's device handed out;
// the owner reads it, then signs a certificate of completion.
test('a learner’s active time reaches HR, who signs a certificate of completion', async ({
  browser,
}, testInfo) => {
  test.setTimeout(150_000);
  const olga = await (await browser.newContext()).newPage();
  const sara = await (await browser.newContext()).newPage();

  await olga.goto('/');
  await createProfile(olga, 'Olga');
  await olga.getByLabel('Organisation name').fill('ACME');
  await olga.getByRole('button', { name: 'Create', exact: true }).click();
  await expect(olga.getByRole('link', { name: /^Sync: Connected/ })).toBeVisible();
  await openPage(olga, 'Organisation');
  await olga.getByRole('button', { name: 'Create invite' }).click();
  const link = await olga.getByTestId('invite-link').innerText();

  // A course with a 30-minute lesson, shared with everyone
  await openPage(olga, 'Courses');
  const create = olga.getByRole('form', { name: 'New course' });
  await create.getByLabel('Title').fill('Web basics');
  await create.getByRole('button', { name: 'Create' }).click();
  await olga.getByLabel('Lesson title').fill('HTTP');
  await olga.getByRole('button', { name: 'Add lesson' }).click();
  await olga.getByLabel('Standard duration (minutes)').fill('30');
  await olga.getByRole('button', { name: 'Save lesson' }).click();
  await olga.getByRole('link', { name: '← Edit course' }).click();
  await olga.getByRole('button', { name: 'Publish' }).click();
  await olga.getByRole('button', { name: 'Share' }).click();
  await expect(olga.getByText('Everyone in the organisation · View')).toBeVisible();

  await sara.goto(link.slice(link.indexOf('#')).replace(/^/, '/'));
  await sara.getByLabel('Display name').fill('Sara');
  await sara.getByRole('button', { name: 'Create my profile' }).click();
  await expect(sara.getByRole('heading', { name: 'Join ACME' })).toBeVisible({ timeout: 30_000 });
  await sara.getByRole('button', { name: 'Join' }).click();
  await expect(sara.getByTestId('my-roles')).toBeVisible();

  // Sara works through the lesson for a little while
  await openPage(sara, 'Courses');
  await sara.getByRole('link', { name: 'Web basics' }).click({ timeout: 30_000 });
  await sara.getByRole('link', { name: 'Start' }).click();
  await expect(sara.getByText(/Your active time on this page counts/)).toBeVisible();
  for (let i = 0; i < 5; i += 1) {
    await sara.mouse.move(200 + i * 40, 300);
    await sara.waitForTimeout(4_000);
  }
  await sara.getByRole('button', { name: 'Mark lesson as complete' }).click();
  await expect(sara.getByText('Lesson completed')).toBeVisible();

  // Her own page: what is recorded, and her time once her key has arrived
  await openPage(sara, 'Learning time');
  await expect(sara.getByRole('heading', { name: 'My learning time' })).toBeVisible();
  await expect(sara.getByRole('complementary', { name: 'What is recorded' })).toBeVisible();
  await expect(sara.getByRole('table', { name: 'Connection log' })).toContainText(
    'Web basics › HTTP',
    { timeout: 45_000 },
  );
  await expect(sara.getByLabel('Summary')).toContainText('30 min');
  await sara.screenshot({ path: testInfo.outputPath('my-learning-time.png'), fullPage: true });

  // HR sees her hours, fills in the provider details and signs her certificate
  await openPage(olga, 'Learning time');
  const team = olga.getByRole('table', { name: 'Learning time' });
  await expect(team.getByRole('row', { name: /Sara/ })).toContainText('30 min', {
    timeout: 30_000,
  });
  await openPage(olga, 'Certificates');
  const provider = olga.getByRole('form', { name: 'Training provider details' });
  await provider.getByLabel('Organisation name').fill('ACME Training');
  await provider.getByLabel('Activity declaration number').fill('11 75 12345 75');
  await provider.getByLabel('Signatory', { exact: true }).fill('Olga Owner');
  await provider.getByLabel('Signatory’s role').fill('Director');
  await provider.getByLabel('City (for “made at”)').fill('Lyon');
  await provider.getByRole('button', { name: 'Save' }).click();
  await openPage(olga, 'Learning time');
  await olga.screenshot({ path: testInfo.outputPath('learning-time-team.png'), fullPage: true });

  await team.getByRole('link', { name: 'Sara' }).click();
  await expect(olga.getByRole('table', { name: 'Connection log' })).toContainText('HTTP', {
    timeout: 30_000,
  });
  await olga.getByRole('link', { name: 'Certificate for Web basics' }).click();
  await olga.getByRole('button', { name: 'Sign the certificate' }).click();
  const certificate = olga.getByRole('article', { name: 'Certificate of completion' });
  await expect(certificate).toContainText('Signed electronically by Olga');
  await expect(certificate).toContainText('0.5 hours followed');
  await certificate.screenshot({ path: testInfo.outputPath('certificate.png') });

  // Someone without an account checks it from the link behind its code
  await olga.getByRole('button', { name: 'Add the code to certificates' }).click();
  const code = certificate.getByRole('link', { name: 'Check it now' });
  const checkLink = (await code.getAttribute('href'))!;
  const employer = await (await browser.newContext()).newPage();
  await employer.goto(checkLink);
  const result = employer.getByTestId('document-result');
  await expect(result).toContainText('Sara');
  await expect(result).toContainText('0.5 hours followed');
  await employer.goto(checkLink.replace('?d=eyJ', '?d=eyK'));
  await expect(result).toContainText('doesn’t match any signature');

  // The certificate reaches Sara's device
  await sara.reload();
  await expect(sara.getByRole('link', { name: 'Web basics' })).toBeVisible({ timeout: 30_000 });
  await openPage(sara, 'Certificates');
  await sara.getByRole('link', { name: 'Web basics' }).click();
  await expect(sara.getByRole('article', { name: 'Certificate of completion' })).toContainText(
    'Signed electronically by Olga',
  );

  // HR finds it by its employer, then withdraws it with a reason
  await openPage(olga, 'Certificates');
  await olga.getByRole('searchbox', { name: 'Search' }).fill('acme web');
  await olga.getByRole('link', { name: 'Sara' }).click();
  await olga.getByText('Cancel…').click();
  await olga.getByLabel('Reason').fill('Wrong employer');
  await olga.getByRole('button', { name: 'Cancel this certificate' }).click();
  await expect(certificate).toContainText('Wrong employer');
});
