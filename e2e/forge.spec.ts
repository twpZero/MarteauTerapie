import { devices, expect, test, type Page } from '@playwright/test';

test.use({ locale: 'en-GB' });

async function createProfile(page: Page, name: string) {
  await page.getByLabel('Display name').fill(name);
  await page.getByRole('button', { name: 'Create my profile' }).click();
  await expect(page.getByText(`Hello ${name}`)).toBeVisible();
}

async function grant(page: Page, skill: string) {
  await page.goto('/#/competencies');
  await page.getByLabel('Search').fill(skill);
  await page.getByRole('link', { name: skill, exact: true }).click();
  const review = page.getByRole('form', { name: 'Recognise a learner' });
  await review.getByLabel('Level').fill('2');
  await review.getByRole('button', { name: 'Grant' }).click();
  await expect(review.getByRole('status')).toHaveText('Done.');
}

test('the skill forge lights the tiles a learner earned, by role or by aptitude', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.goto('/');
  await createProfile(page, 'Tom');
  await page.getByLabel('Organisation name').fill('ACME');
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  await page.getByRole('link', { name: 'Skills', exact: true }).click();
  await page.getByRole('link', { name: 'Manage the framework' }).first().click();
  await page.getByRole('button', { name: 'Import all' }).click();
  await expect(page.getByText('Imported', { exact: true })).toHaveCount(5);
  await page.getByRole('link', { name: 'Organisation', exact: true }).click();
  await page.getByRole('button', { name: 'Create invite' }).click();
  const token = (await page.getByTestId('invite-token').textContent())!;

  await page.getByLabel('Profile').selectOption({ label: 'New profile…' });
  await createProfile(page, 'Sara');
  await page.getByLabel('Invite code or link').fill(token);
  await page.getByRole('button', { name: 'Join' }).click();
  await page
    .getByRole('combobox', { name: 'Target job' })
    .selectOption({ label: 'Penetration Tester' });

  await page.getByLabel('Profile').selectOption({ label: 'Tom' });
  for (const skill of ['Computer networks security', 'Operating systems security']) {
    await grant(page, skill);
  }

  await page.getByLabel('Profile').selectOption({ label: 'Sara' });
  await page.getByRole('link', { name: 'Skills', exact: true }).click();
  await page.getByRole('link', { name: 'Skill forge' }).click();
  await expect(page.getByRole('heading', { level: 2, name: /^Penetration Tester/ })).toContainText(
    'your target job',
  );
  const board = page.getByRole('group', { name: 'Skills of Penetration Tester' });
  await expect(
    board.getByRole('link', { name: 'Computer networks security, level 2 of 5, forged' }),
  ).toBeVisible();
  await expect(
    board.getByRole('link', {
      name: 'Computer systems vulnerabilities, level 0 of 5, ready to start',
    }),
  ).toBeVisible();
  await board.getByRole('link', { name: /^Computer systems vulnerabilities/ }).focus();
  await expect(page.locator('.forge-inspector')).toContainText(
    'Builds on: Operating systems security, Computer networks security',
  );
  if (process.env.FORGE_SHOT)
    await page.screenshot({ path: process.env.FORGE_SHOT, fullPage: true });

  await page.getByRole('button', { name: 'Aptitudes' }).click();
  await page.getByRole('button', { name: /^Soft skills: 0 of 16 started/ }).click();
  await expect(page.getByRole('heading', { level: 2, name: /^Soft skills/ })).toBeVisible();
  await expect(
    page.getByRole('link', { name: /^Work under pressure, level 0 of 5, ready to start/ }),
  ).toBeVisible();

  await page.getByRole('button', { name: 'NICE work roles' }).click();
  await page.getByRole('button', { name: /^Protection and Defense \(PD\):/ }).click();
  await page.getByLabel('Work role').selectOption({ label: 'Vulnerability Analysis' });
  await expect(
    page
      .getByRole('group', { name: 'Skills of Vulnerability Analysis' })
      .getByRole('link', { name: 'Computer networks security, level 2 of 5, forged' }),
  ).toBeVisible();
  if (process.env.FORGE_SHOT)
    await page.screenshot({
      path: process.env.FORGE_SHOT.replace('.png', '-nice.png'),
      fullPage: true,
    });

  // The widest branch wraps its tiers: no tile runs off the board, on a desk or a phone.
  await page.getByRole('button', { name: 'Aptitudes' }).click();
  await page.getByRole('button', { name: /^Knowledge:/ }).click();
  const scroll = page.locator('.forge-board__scroll');
  const fits = () => scroll.evaluate((el) => el.scrollWidth <= el.clientWidth);
  await expect.poll(fits).toBe(true);
  if (process.env.FORGE_SHOT)
    await page.screenshot({
      path: process.env.FORGE_SHOT.replace('.png', '-knowledge.png'),
      fullPage: true,
    });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(fits).toBe(true);
  if (process.env.FORGE_SHOT)
    await page.screenshot({
      path: process.env.FORGE_SHOT.replace('.png', '-mobile.png'),
      fullPage: true,
    });
});

test.describe('on a phone', () => {
  // The device's own browser type cannot be set inside a describe block.
  const { defaultBrowserType: _, ...phone } = devices['Pixel 7'];
  test.use(phone);

  test('a tap shows a tile and its links, a second tap opens it', async ({ page }) => {
    test.setTimeout(90_000);
    await page.goto('/');
    await createProfile(page, 'Tom');
    await page.getByLabel('Organisation name').fill('ACME');
    await page.getByRole('button', { name: 'Create', exact: true }).click();
    await page.getByRole('link', { name: 'Skills', exact: true }).click();
    await page.getByRole('link', { name: 'Manage the framework' }).first().click();
    await page.getByRole('button', { name: 'Import all' }).click();
    await expect(page.getByText('Imported', { exact: true })).toHaveCount(5, {
      timeout: 30_000,
    });
    await page.getByRole('link', { name: 'Skills', exact: true }).click();
    await page.getByRole('link', { name: 'Skill forge' }).click();
    await page.getByRole('button', { name: 'Aptitudes' }).click();
    await page.getByRole('button', { name: /^Knowledge:/ }).click();
    const scroll = page.locator('.forge-board__scroll');
    await expect.poll(() => scroll.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);

    const tile = page
      .getByRole('group', { name: 'Skills of Knowledge' })
      .getByRole('link', { name: /^Computer networks security,/ });
    await tile.tap();
    const inspector = page.locator('.forge-inspector');
    await expect(
      inspector.getByRole('heading', { name: 'Computer networks security' }),
    ).toBeVisible();
    expect(page.url()).toContain('/competencies/forge');
    // Its links are drawn over the others and listed, in sight while the board scrolls
    await expect(page.locator('.forge-link--focus').first()).toBeAttached();
    const next = inspector.getByRole('link', { name: 'Computer systems vulnerabilities' });
    await expect(next).toBeInViewport();
    await page.mouse.wheel(0, 600);
    await expect(next).toBeInViewport();

    await tile.tap();
    await expect(
      page.getByRole('heading', { level: 1, name: 'Computer networks security' }),
    ).toBeVisible();

    // The course editor and its skill picker fit the phone too
    await page.getByRole('link', { name: 'Courses', exact: true }).click();
    const create = page.getByRole('form', { name: 'New course' });
    await create.getByLabel('Title').fill('Threats 101');
    await create.getByRole('button', { name: 'Create' }).click();
    const align = page.getByRole('region', { name: 'Competencies granted' });
    await align.getByLabel('Area').selectOption({ label: 'Penetration Tester' });
    await expect(align.getByRole('status')).toHaveText(/skills found/);
    const html = page.locator('html');
    expect(await html.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  });
});
