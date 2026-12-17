import { expect, test } from '@playwright/test';
import { openPage } from './nav';

test.use({ locale: 'en-GB' });

// A Chromium without Ed25519 and X25519 in WebCrypto, like Opera builds on an older one.
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    const subtle = crypto.subtle;
    const curves = (args: unknown[]) =>
      args.some((a) => {
        const name = typeof a === 'string' ? a : (a as { name?: string } | null)?.name;
        return name === 'Ed25519' || name === 'X25519';
      });
    const patched = new Proxy(subtle, {
      get(target, prop) {
        const value = Reflect.get(target, prop, target) as unknown;
        if (typeof value !== 'function') return value;
        const fn = value as (...a: unknown[]) => unknown;
        return (...args: unknown[]) =>
          curves(args)
            ? Promise.reject(new DOMException('Unrecognized name', 'NotSupportedError'))
            : fn.apply(target, args);
      },
    });
    Object.defineProperty(crypto, 'subtle', { value: patched, configurable: true });
  });
});

test('the app works on a browser without Ed25519 and X25519', async ({ page }) => {
  const logs: string[] = [];
  page.on('console', (m) => logs.push(m.text()));
  await page.goto('/');
  await page.getByLabel('Display name').fill('Tom');
  await page.getByRole('button', { name: 'Create my profile' }).click();
  await expect(page.getByText('Hello Tom')).toBeVisible();
  await page.getByLabel('Organisation name').fill('ACME');
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  await expect(page.getByTestId('my-roles')).toContainText('ACME');
  expect(logs.some((l) => l.includes('JavaScript Ed25519/X25519 fallback'))).toBe(true);

  // Keys kept on the device still sign after a reload, and the log still checks out
  await page.reload();
  await expect(page.getByTestId('my-roles')).toContainText('ACME');
  await openPage(page, 'Groups');
  const form = page.getByRole('form', { name: 'Create group' });
  await form.getByLabel('Name').fill('Blue team');
  await form.getByRole('button', { name: 'Create group' }).click();
  await expect(page.getByRole('article', { name: 'Blue team' })).toBeVisible();
});

test('a browser that cannot run the app says so instead of a blank page', async ({ page }) => {
  await page.route('**/src/app/main.tsx', (route) => route.abort());
  await page.route('**/assets/index-*.js', (route) => route.abort());
  await page.goto('/');
  await expect(page.getByRole('alert')).toContainText('cannot start in this browser');
});
