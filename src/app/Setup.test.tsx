import { screen, waitFor, within } from '@testing-library/react';
import { competencyDrafts, ecsfFramework } from '@/modules/competency';
import { tenancyOf } from '@/modules/tenancy';
import { createProfile, startApp } from './testing/journey';

describe('organisation setup checklist', () => {
  it('walks a new owner through the first steps and offers framework updates', async () => {
    const { user, runtime } = await startApp();
    await createProfile(user, 'Olga');
    await user.type(screen.getByLabelText('Organisation name'), 'ACME');
    await user.click(screen.getByRole('button', { name: 'Create' }));

    const setup = await screen.findByRole('region', { name: 'Set up ACME' });
    expect(within(setup).getByText('0 of 5 steps done')).toBeInTheDocument();
    await user.click(within(setup).getByRole('button', { name: 'Import all' }));
    await waitFor(() => expect(within(setup).getByText('1 of 5 steps done')).toBeInTheDocument());
    await user.click(within(setup).getByRole('button', { name: 'Enable' }));
    await waitFor(() => expect(within(setup).getByText('2 of 5 steps done')).toBeInTheDocument());
    expect(
      within(setup).getByRole('link', { name: 'Import the skill frameworks' }).closest('li'),
    ).toHaveTextContent(/· done/);
    expect(
      within(setup).getByRole('link', { name: 'Create a group' }).closest('li'),
    ).toHaveTextContent(/· to do/);

    // Each step links to where it's done
    await user.click(within(setup).getByRole('link', { name: 'Create a group' }));
    expect(await screen.findByRole('form', { name: 'Create group' })).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Home' }));

    // An older framework shows up as an update
    const org = Object.keys(tenancyOf(runtime.state).tenants)[0]!;
    const olga = Object.keys(tenancyOf(runtime.state).tenants[org]!.members)[0]!;
    await runtime.dispatch(
      competencyDrafts.importFramework(olga, org, { ...ecsfFramework, version: '0.9' }),
    );
    const again = await screen.findByRole('region', { name: 'Set up ACME' });
    expect(
      await within(again).findByText(
        `European Cybersecurity Skills Framework (ECSF): 0.9 → ${ecsfFramework.version}`,
        {
          exact: false,
        },
      ),
    ).toBeInTheDocument();
    await user.click(within(again).getByRole('button', { name: /^Update European Cybersecurity/ }));
    await waitFor(() => expect(within(again).queryByText(/0\.9 →/)).not.toBeInTheDocument());

    // Hidden on this device
    await user.click(within(again).getByRole('button', { name: 'Hide this checklist' }));
    expect(screen.queryByRole('region', { name: 'Set up ACME' })).not.toBeInTheDocument();
  });
});
