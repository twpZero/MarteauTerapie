import { screen, within } from '@testing-library/react';
import { competencyDrafts as d, ecsfItemId } from '@/modules/competency';
import { identityOf } from '@/modules/identity';
import { tenancyOf } from '@/modules/tenancy';
import { acmeWith, createGroup, importFrameworks, startApp } from './testing/journey';

describe('skill picker', () => {
  it('browses an area and shows what teaches each skill and who started it', async () => {
    const { user, runtime } = await startApp();
    await acmeWith(user, ['Sara']);
    await importFrameworks(user);
    await createGroup(user, 'Blue team', ['Sara']);
    const tenant = Object.values(tenancyOf(runtime.state).tenants)[0]!;
    const users = identityOf(runtime.state).users;
    const id = (name: string) =>
      Object.keys(tenant.members).find((u) => users[u]?.displayName === name)!;
    const threats = ecsfItemId('knowledge', 'Cyber threats');
    await runtime.dispatch(d.grant(id('Tom'), tenant.id, threats, id('Sara'), { level: 1 }));

    // A course teaches Cyber threats
    await user.click(screen.getByRole('link', { name: 'Courses' }));
    const create = await screen.findByRole('form', { name: 'New course' });
    await user.type(within(create).getByLabelText('Title'), 'Threats 101');
    await user.click(within(create).getByRole('button', { name: 'Create' }));
    const align = await screen.findByRole('region', { name: 'Competencies granted' });
    expect(within(align).getByRole('status')).toHaveTextContent(/^Search by words/);
    await user.selectOptions(
      within(align).getByLabelText('Area'),
      'Cyber Threat Intelligence Specialist',
    );
    expect(within(align).getByRole('status')).toHaveTextContent(/^\d+ skills found$/);
    await user.click(within(align).getByRole('button', { name: 'Add Cyber threats' }));
    await user.click(
      within(within(align).getByRole('form', { name: 'Grant Cyber threats' })).getByRole('button', {
        name: 'Add',
      }),
    );
    expect(await within(align).findByText(/level 1, 10 points/)).toBeInTheDocument();

    // Planning a session for the group: coverage and the group's progress, gaps on demand
    await user.click(screen.getByRole('link', { name: 'Sessions' }));
    await user.click(await screen.findByRole('button', { name: 'Schedule a session' }));
    const form = screen.getByRole('form', { name: 'Schedule a session' });
    await user.click(within(form).getByLabelText('Blue team'));
    await user.type(within(form).getByLabelText('Find a skill to add'), 'cyber threat');
    const row = within(form).getByRole('button', { name: 'Add Cyber threats' }).closest('li')!;
    expect(row).toHaveTextContent('1 course: Threats 101');
    expect(row).toHaveTextContent('started by 1 of 1');
    const actors = within(form)
      .getByRole('button', { name: 'Add Cyber threat actors' })
      .closest('li')!;
    expect(actors).toHaveTextContent('No course yet');
    expect(actors).toHaveTextContent('started by 0 of 1');
    await user.click(within(form).getByLabelText('Only skills no course teaches yet'));
    expect(within(form).queryByRole('button', { name: 'Add Cyber threats' })).toBeNull();
    await user.click(within(form).getByRole('button', { name: 'Add Cyber threat actors' }));
    expect(within(form).getByLabelText('Remove Cyber threat actors')).toBeChecked();
    expect(within(form).queryByRole('button', { name: 'Add Cyber threat actors' })).toBeNull();
  });
});
