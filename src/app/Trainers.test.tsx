import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { InMemoryEventStore } from '@/core';
import { identityOf } from '@/modules/identity';
import { tenancyOf } from '@/modules/tenancy';
import { cyberTrainers, trainerOf, trainersDrafts } from '@/modules/trainers';
import { App } from './App';
import { createRuntime } from './createRuntime';
import { memoryDevice } from './memoryDevice';
import { openPage } from './testing/journey';

type User = ReturnType<typeof userEvent.setup>;

async function createProfile(user: User, name: string) {
  await user.type(await screen.findByLabelText('Display name'), name);
  await user.click(screen.getByRole('button', { name: 'Create my profile' }));
  await screen.findByText(`Hello ${name}`);
}

async function join(user: User, name: string, token: string) {
  await user.selectOptions(screen.getByLabelText('Profile'), 'New profile…');
  await createProfile(user, name);
  await user.type(screen.getByLabelText('Invite code or link'), token);
  await user.click(screen.getByRole('button', { name: 'Join' }));
  await screen.findByTestId('my-roles');
}

const openTab = (user: User, name: string) =>
  user.click(
    within(screen.getByRole('navigation', { name: 'Parts of this profile' })).getByRole('link', {
      name,
    }),
  );

describe('trainer programme journey', () => {
  it('sets up the programme, and lets a trainer and their coach work through it', async () => {
    const device = memoryDevice();
    const runtime = createRuntime({
      store: new InMemoryEventStore(),
      signerFor: (id) => device.keys.get(id),
    });
    await runtime.start();
    window.location.hash = '#/';
    render(<App runtime={runtime} device={device} locale="en" />);
    const user = userEvent.setup();

    await createProfile(user, 'Olga');
    await user.type(screen.getByLabelText('Organisation name'), 'ACME');
    await user.click(screen.getByRole('button', { name: 'Create' }));
    await openPage(user, 'Organisation');
    await user.selectOptions(await screen.findByLabelText('Role'), 'Trainer');
    const uses = screen.getByLabelText('Number of uses');
    await user.clear(uses);
    await user.type(uses, '3');
    await user.click(screen.getByRole('button', { name: 'Create invite' }));
    const teachers = (await screen.findByTestId('invite-token')).textContent!;
    await join(user, 'Tom', teachers);
    await join(user, 'Tina', teachers);
    await join(user, 'Theo', teachers);
    // Trainers are in the programme from the start, though nobody has set it up yet
    await openPage(user, 'Trainers');
    expect(await screen.findByText(/is not set up in this organisation yet/)).toBeInTheDocument();

    // The owner starts it, and picks Tina to coach Tom
    await user.selectOptions(screen.getByLabelText('Profile'), 'Olga');
    await openPage(user, 'Trainers');
    await user.click(await screen.findByRole('button', { name: 'Use this framework' }));
    const row = (
      await screen.findByRole('button', { name: 'Save Tom’s coaches', hidden: true })
    ).closest('tr')!;
    await user.click(within(row).getByText('No coach'));
    await user.click(within(row).getByRole('checkbox', { name: 'Tina' }));
    await user.click(within(row).getByRole('button', { name: 'Save Tom’s coaches' }));
    // The role decides who is a trainer: nobody is enrolled or withdrawn by hand
    expect(screen.queryByRole('button', { name: /^Withdraw/ })).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Rank theme'), 'belts');
    expect(await screen.findByRole('link', { name: 'Tom' })).toBeInTheDocument();
    expect(screen.getAllByText('0 of 80 micro-badges')).toHaveLength(3);

    // Tom claims a badge checked on his work, logs a week, and shows his rank
    await user.selectOptions(screen.getByLabelText('Profile'), 'Tom');
    await openPage(user, 'Trainers');
    await user.click(await screen.findByRole('link', { name: 'Tom' }));
    // His logbook comes first, with a reminder while this week is missing
    const parts = await screen.findByRole('navigation', { name: 'On this page' });
    expect(
      within(parts)
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['Logbook', 'Grade', 'Observed sessions', 'Plan']);
    expect(screen.getAllByRole('heading', { level: 2 })[0]).toHaveTextContent('Logbook');
    expect(screen.getByRole('status', { name: '' })).toHaveTextContent(
      /^The week of \d{4}-\d{2}-\d{2} isn't in your logbook yet\.$/,
    );
    await user.click(within(parts).getByRole('button', { name: 'Plan' }));
    expect(document.activeElement).toHaveAttribute('id', 'part-plan');
    // What he taught, then his skills
    await openTab(user, 'Teaching');
    const teaching = await screen.findByLabelText('Teaching');
    expect(within(teaching).getByText('Sessions taught').nextSibling).toHaveTextContent('0');
    await openTab(user, 'Skills');
    // One card per skill: each star with its sentence and the micro-badges preparing it
    await user.click(
      await screen.findByText('H1 · Analyse the need and set objectives', { selector: 'h3' }),
    );
    const h1 = screen.getByRole('list', { name: 'Stars of H1' });
    const h1Stars = within(h1)
      .getAllByRole('listitem')
      .filter((li) => li.parentElement === h1);
    expect(h1Stars).toHaveLength(5);
    expect(within(h1Stars[1]!).getByText('H1.1 · Action verb')).toBeInTheDocument();
    expect(within(h1Stars[1]!).getByText('2 of 5 stars')).toBeInTheDocument();
    await user.click(screen.getByText('H1.1 · Action verb'));
    await user.click(screen.getByRole('button', { name: 'Claim H1.1' }));
    expect(await screen.findByText(/Confirmed by Tom/)).toBeInTheDocument();
    // A peer's badge is not his to claim
    expect(screen.queryByRole('button', { name: 'Claim H2.1' })).not.toBeInTheDocument();
    await openTab(user, 'Coaching');
    const record = screen.getByRole('form', { name: 'Add a flight record' });
    const elsewhere = within(record).getByLabelText('Face-to-face hours outside platform sessions');
    await user.clear(elsewhere);
    await user.type(elsewhere, '12');
    await user.type(within(record).getByLabelText('Deliberate practice (h)'), '2');
    await user.type(within(record).getByLabelText('Action point'), 'Pause before key ideas');
    await user.click(within(record).getByRole('button', { name: 'Save the record' }));
    expect((await screen.findByText(/^Working on:/)).parentElement).toHaveTextContent(
      'Pause before key ideas',
    );
    await openTab(user, 'Overview');
    await user.click(screen.getByRole('checkbox', { name: 'Show my rank to the organisation' }));
    await waitFor(() =>
      expect(
        screen.getByRole('checkbox', { name: 'Show my rank to the organisation' }),
      ).toBeChecked(),
    );

    // Tina, his coach, confirms a peer badge, rates a session and awards grade 1
    await user.selectOptions(screen.getByLabelText('Profile'), 'Tina');
    await openPage(user, 'Trainers');
    await user.click(await screen.findByRole('link', { name: 'Tom' }));
    expect((await screen.findByText(/^Working on:/)).parentElement).toHaveTextContent(
      'Pause before key ideas',
    );
    // His coach starts from the grade, then reads the logbook
    expect(
      screen
        .getAllByRole('heading', { level: 2 })
        .slice(0, 2)
        .map((h) => h.textContent),
    ).toEqual(['Grade', 'Logbook']);
    expect(screen.queryByText(/isn't in your logbook yet/)).not.toBeInTheDocument();
    await openTab(user, 'Skills');
    await user.click(screen.getByText('H2 · Design and structure a sequence', { selector: 'h3' }));
    await user.click(screen.getByText('H2.1 · Full arc'));
    await user.click(screen.getByRole('button', { name: 'Confirm H2.1' }));
    await openTab(user, 'Coaching');
    await user.click(screen.getByText('Record an observed session'));
    const observed = screen.getByRole('form', { name: 'Record an observed session' });
    await user.selectOptions(within(observed).getByLabelText('Skill'), 'S1');
    await user.selectOptions(within(observed).getByLabelText('Highest star fully seen'), '2');
    expect(within(observed).getByText(/Can hold eye contact and pace/)).toBeInTheDocument();
    await user.type(within(observed).getByLabelText('Audience'), 'dev');
    await user.click(within(observed).getByRole('button', { name: 'Save the observation' }));
    expect(await screen.findByRole('table', { name: 'Observed sessions' })).toHaveTextContent(
      'dev',
    );
    // The skill card shows the way to its next star
    await openTab(user, 'Skills');
    const s1 = screen.getByRole('list', { name: 'Stars of S1' });
    expect(within(s1).getByText('★☆☆☆☆: 1 of 3 sessions, 1 of 1 audiences')).toBeInTheDocument();
    expect(within(s1.closest('details')!).getAllByText('0 of 5 stars')).toHaveLength(1);
    await openTab(user, 'Coaching');
    await user.click(screen.getByText('Award a grade after the exam'));
    const exam = screen.getByRole('form', { name: 'Award a grade after the exam' });
    await user.selectOptions(within(exam).getByLabelText('Grade'), '1');
    await user.click(within(exam).getByRole('button', { name: 'Award the grade' }));
    expect(await screen.findByText('Grade 1, awarded by Tina')).toBeInTheDocument();
    expect(
      screen.getByRole('img', { name: /Tom, Yellow belt \(grade 1\), 2 of 80/ }),
    ).toBeInTheDocument();

    // Theo, another trainer, sees the team and the rank Tom shows, not his records
    await user.selectOptions(screen.getByLabelText('Profile'), 'Theo');
    window.location.hash = '#/trainers';
    await screen.findByRole('heading', { name: 'Trainers', level: 1 });
    expect(screen.getByText(/Tom earned the micro-badge H1.1/)).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Tom' }));
    const tabs = await screen.findByRole('navigation', { name: 'Parts of this profile' });
    expect(
      within(tabs)
        .getAllByRole('link')
        .map((x) => x.textContent),
    ).toEqual(['Overview', 'Skills', 'Teaching']);
    await openTab(user, 'Skills');
    expect(screen.getByText(/private to the trainer, their coaches/)).toBeInTheDocument();
    // Badges are public, stars are not
    const h1Card = screen.getByRole('list', { name: 'Stars of H1' }).closest('details')!;
    expect(within(h1Card).getByText('1 of 5 micro-badges')).toBeInTheDocument();
    expect(within(h1Card).queryByText('0 of 5 stars')).not.toBeInTheDocument();

    const users = identityOf(runtime.state).users;
    const tom = Object.keys(users).find((u) => users[u]!.displayName === 'Tom')!;
    const tenant = Object.keys(tenancyOf(runtime.state).tenants)[0]!;
    expect(trainerOf(runtime.state, tenant, tom)!.grades).toHaveLength(1);
  });

  it('offers the framework with one micro-badge per star to an organisation on the older one', async () => {
    const device = memoryDevice();
    const runtime = createRuntime({
      store: new InMemoryEventStore(),
      signerFor: (id) => device.keys.get(id),
    });
    await runtime.start();
    window.location.hash = '#/';
    render(<App runtime={runtime} device={device} locale="fr" />);
    const user = userEvent.setup();
    await user.type(await screen.findByLabelText('Nom affiché'), 'Olga');
    await user.click(screen.getByRole('button', { name: 'Créer mon profil' }));
    await user.type(await screen.findByLabelText('Nom de l’organisation'), 'ACME');
    await user.click(screen.getByRole('button', { name: 'Créer' }));
    await screen.findByRole('link', { name: /Gérer/ });

    const olga = Object.keys(identityOf(runtime.state).users)[0]!;
    const tenant = Object.keys(tenancyOf(runtime.state).tenants)[0]!;
    const older = {
      ...cyberTrainers,
      version: '2027.1',
      badges: cyberTrainers.badges.filter((b) => Number(b.id.split('.')[1]) <= 3),
    };
    await runtime.dispatch(trainersDrafts.importFramework(olga, tenant, older));

    await user.click(
      within(screen.getByRole('navigation', { name: 'Principal' })).getByRole('link', {
        name: /Enseigner/,
      }),
    );
    await user.click(
      within(await screen.findByRole('navigation', { name: 'Rubriques : Enseigner' })).getByRole(
        'link',
        { name: 'Formateurs' },
      ),
    );
    const note = await screen.findByRole('note');
    expect(note).toHaveTextContent('2027.2 ; la vôtre est 2027.1');
    await user.click(within(note).getByRole('button', { name: 'Mettre à jour le référentiel' }));
    await waitFor(() => expect(screen.queryByRole('note')).not.toBeInTheDocument());

    await user.click(screen.getByRole('link', { name: /^Le référentiel/ }));
    const h1 = (await screen.findByText(/H1 · Analyser le besoin/)).closest('details')!;
    const stars = within(h1)
      .getAllByRole('listitem')
      .filter((li) => li.closest('ol'));
    expect(stars).toHaveLength(5);
    expect(within(stars[0]!).getByText(/H1.4/)).toBeInTheDocument();
    expect(within(stars[4]!).getByText(/H1.5/)).toBeInTheDocument();
  });
});
