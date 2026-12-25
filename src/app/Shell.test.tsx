import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { acmeWith, openPage, startApp } from './testing/journey';

describe('shell', () => {
  it('gives every space and every page of the menu an icon', async () => {
    const { user } = await startApp();
    await acmeWith(user, []);
    const main = screen.getByRole('navigation', { name: 'Main' });
    for (const link of within(main).getAllByRole('link'))
      expect(link.querySelector('svg'), link.textContent!).not.toBeNull();
    for (const space of ['Learn', 'Teach', 'Manage', 'Me']) {
      await user.click(within(main).getByRole('link', { name: space }));
      const tabs = await screen.findByRole('navigation', { name: `Sections of ${space}` });
      for (const link of within(tabs).getAllByRole('link'))
        expect(link.querySelector('svg'), link.textContent!).not.toBeNull();
    }
  });

  it('folds the account away when the page changes', async () => {
    const { user } = await startApp();
    await acmeWith(user, []);
    const account = screen.getByRole('button', { name: 'Account and language' });
    expect(account).toHaveAttribute('aria-expanded', 'false');
    await user.click(account);
    expect(account).toHaveAttribute('aria-expanded', 'true');
    await openPage(user, 'Courses');
    expect(account).toHaveAttribute('aria-expanded', 'false');
  });
});
