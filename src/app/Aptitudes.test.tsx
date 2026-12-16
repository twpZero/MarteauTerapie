import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { InMemoryEventStore } from '@/core';
import { App } from './App';
import { createRuntime } from './createRuntime';
import { memoryDevice } from './memoryDevice';

type User = ReturnType<typeof userEvent.setup>;

async function createProfile(user: User, name: string) {
  await user.type(await screen.findByLabelText('Display name'), name);
  await user.click(screen.getByRole('button', { name: 'Create my profile' }));
  await screen.findByText(`Hello ${name}`);
}

describe('aptitudes journey', () => {
  it('a teacher rates ECSF aptitudes in a session; the learner sees points and coverage', async () => {
    const device = memoryDevice();
    const runtime = createRuntime({
      store: new InMemoryEventStore(),
      signerFor: (id) => device.keys.get(id),
    });
    await runtime.start();
    window.location.hash = '#/';
    render(<App runtime={runtime} device={device} locale="en" />);
    const user = userEvent.setup();

    await createProfile(user, 'Tom');
    await user.type(screen.getByLabelText('Organisation name'), 'ACME');
    await user.click(screen.getByRole('button', { name: 'Create' }));
    await user.click(await screen.findByRole('link', { name: 'Organisation' }));
    await user.click(await screen.findByRole('button', { name: 'Create invite' }));
    const token = (await screen.findByTestId('invite-token')).textContent!;
    await user.selectOptions(screen.getByLabelText('Profile'), 'New profile…');
    await createProfile(user, 'Sara');
    await user.type(screen.getByLabelText('Invite code or link'), token);
    await user.click(screen.getByRole('button', { name: 'Join' }));
    await screen.findByTestId('my-roles');
    await user.selectOptions(screen.getByLabelText('Profile'), 'Tom');

    // A group, the ECSF frameworks and a session that has already started
    await user.click(await screen.findByRole('link', { name: 'Groups' }));
    const groupForm = await screen.findByRole('form', { name: 'Create group' });
    await user.type(within(groupForm).getByLabelText('Name'), 'Red team');
    await user.click(within(groupForm).getByRole('button', { name: 'Create group' }));
    const card = await screen.findByRole('article', { name: 'Red team' });
    await user.selectOptions(within(card).getByLabelText('Add member'), 'Sara');
    await user.click(within(card).getByRole('button', { name: 'Add' }));
    await waitFor(() => expect(within(card).getByText('2 members')).toBeInTheDocument());

    await user.click(screen.getByRole('link', { name: 'Skills' }));
    await user.click((await screen.findAllByRole('link', { name: 'Manage the framework' }))[0]!);
    await user.click(await screen.findByRole('button', { name: 'Import all' }));
    await waitFor(() => expect(screen.getAllByText('Imported')).toHaveLength(5));

    await user.click(screen.getByRole('link', { name: 'Sessions' }));
    await user.click(await screen.findByRole('button', { name: 'Schedule a session' }));
    const form = screen.getByRole('form', { name: 'Schedule a session' });
    await user.type(within(form).getByLabelText('Title'), 'Web pentest lab');
    await user.type(within(form).getByLabelText('Date'), '2025-03-02');
    await user.click(within(form).getByLabelText('Red team'));
    await user.click(within(form).getByRole('button', { name: 'Schedule a session' }));
    const ratings = await screen.findByRole('region', { name: 'Rate aptitudes' });

    // Tom rates Sara on the Penetration Tester profile
    expect(within(ratings).getByLabelText('Learner')).toHaveValue(
      within(ratings).getByRole('option', { name: 'Sara' }).getAttribute('value'),
    );
    await user.selectOptions(within(ratings).getByLabelText('Job profile'), 'Penetration Tester');
    const sheet = within(ratings).getByRole('form', { name: 'Aptitudes of Sara' });
    expect(within(sheet).getByRole('group', { name: /^Knowledge/ })).toBeInTheDocument();
    expect(within(sheet).getByRole('group', { name: /^Know-how/ })).toBeInTheDocument();
    const soft = within(sheet).getByRole('group', { name: /^Soft skills/ });
    const save = within(sheet).getByRole('button', { name: 'Save ratings' });
    expect(save).toBeDisabled();
    await user.selectOptions(
      within(soft).getByLabelText('Think creatively and outside the box'),
      'Expert (+30 pts)',
    );
    await user.selectOptions(
      within(sheet).getByLabelText('Penetration testing tools'),
      'Developing (+10 pts)',
    );
    expect(within(soft).getByText(/1 rated \/ 2/)).toBeInTheDocument();
    await user.click(save);
    expect(await within(sheet).findByRole('status')).toHaveTextContent('Ratings saved.');
    expect(save).toBeDisabled();
    await waitFor(() =>
      expect(within(soft).getAllByRole('img', { name: 'Level 2 of 3' }).length).toBeGreaterThan(0),
    );

    // Sara sees her ratings, her evidence and her profile coverage
    await user.selectOptions(screen.getByLabelText('Profile'), 'Sara');
    await user.click(await screen.findByRole('link', { name: 'Sessions' }));
    await user.click(await screen.findByRole('link', { name: 'Web pentest lab' }));
    const mine = await screen.findByRole('region', { name: 'Aptitudes rated in this session' });
    expect(within(mine).getByText('Expert')).toBeInTheDocument();
    await user.click(
      within(mine).getByRole('link', { name: 'Think creatively and outside the box' }),
    );
    expect(await screen.findByText(/Rated Expert by Tom in Web pentest lab/)).toBeInTheDocument();
    expect(screen.getAllByText(/30 aptitude points/).length).toBeGreaterThan(0);
    expect(screen.getByText(/CC BY 4.0/)).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: '← Skills' }));
    await user.click(await screen.findByRole('link', { name: 'Profile coverage' }));
    const pentester = await screen.findByRole('article', { name: 'Penetration Tester' });
    expect(within(pentester).getByText('1 of 2 reached')).toBeInTheDocument();
    expect(within(pentester).getByText('0 of 9 reached')).toBeInTheDocument();
    expect(within(pentester).getByText('1 of 12 reached')).toBeInTheDocument();
    // Another learner's coverage is for staff only.
    window.location.hash = '#/competencies/profiles?learner=nobody';
    expect(await screen.findByRole('heading', { name: '404' })).toBeInTheDocument();

    // In French, the framework speaks French too
    window.location.hash = '#/competencies/profiles';
    await user.selectOptions(await screen.findByLabelText('Language'), 'fr');
    const fr = await screen.findByRole('article', { name: 'Testeur / Testeuse d’intrusion' });
    expect(within(fr).getByText('Savoir-être')).toBeInTheDocument();
    expect(
      within(fr).getByRole('link', {
        name: 'Faire preuve de créativité et sortir des sentiers battus',
      }),
    ).toBeInTheDocument();
  });
});
