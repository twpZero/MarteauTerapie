import { expect, type Page } from '@playwright/test';

const SPACES = ['Learn', 'Teach', 'Manage', 'Me'];

/**
 * Opens a page the way people do: the tab if the current space shows it, otherwise each
 * space of the main menu in turn until one has a tab with that name.
 */
export async function openPage(page: Page, name: string, options: { timeout?: number } = {}) {
  await expect(async () => {
    const here = page
      .getByRole('navigation', { name: /^Sections of / })
      .getByRole('link', { name, exact: true });
    if (await here.count()) return here.click();
    const main = page.getByRole('navigation', { name: 'Main' });
    for (const space of SPACES) {
      const link = main.getByRole('link', { name: space, exact: true });
      if (!(await link.count())) continue;
      await link.click();
      const tabs = page.getByRole('navigation', { name: `Sections of ${space}` });
      await tabs.waitFor();
      const tab = tabs.getByRole('link', { name, exact: true });
      if (await tab.count()) return tab.click();
    }
    throw new Error(`No tab named ${name} in the menu`);
  }).toPass({ timeout: options.timeout ?? 10_000 });
}

/** Whether the main menu offers a tab with that name in any space. */
export async function menuHas(page: Page, name: string) {
  const main = page.getByRole('navigation', { name: 'Main' });
  for (const space of SPACES) {
    const link = main.getByRole('link', { name: space, exact: true });
    if (!(await link.count())) continue;
    await link.click();
    const tabs = page.getByRole('navigation', { name: `Sections of ${space}` });
    await tabs.waitFor();
    if (await tabs.getByRole('link', { name, exact: true }).count()) return true;
  }
  return false;
}
