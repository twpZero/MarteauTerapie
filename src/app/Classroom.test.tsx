import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { InMemoryEventStore, isSealedPayload } from '@/core';
import { App } from './App';
import { createRuntime } from './createRuntime';
import { memoryDevice } from './memoryDevice';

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

describe('classroom journey', () => {
  it('a teacher runs a session: register, criteria, evaluation, attendance sheet', async () => {
    const device = memoryDevice();
    const store = new InMemoryEventStore();
    const runtime = createRuntime({ store, signerFor: (id) => device.keys.get(id) });
    await runtime.start();
    window.location.hash = '#/';
    render(<App runtime={runtime} device={device} locale="en" />);
    const user = userEvent.setup();

    await createProfile(user, 'Tom');
    await user.type(screen.getByLabelText('Organisation name'), 'ACME');
    await user.click(screen.getByRole('button', { name: 'Create' }));
    await user.click(await screen.findByRole('link', { name: 'Organisation' }));
    const uses = await screen.findByLabelText('Number of uses');
    await user.clear(uses);
    await user.type(uses, '5');
    await user.click(screen.getByRole('button', { name: 'Create invite' }));
    const token = (await screen.findByTestId('invite-token')).textContent!;
    await join(user, 'Sara', token);
    await join(user, 'Sam', token);
    await user.selectOptions(screen.getByLabelText('Profile'), 'Tom');

    // A group of learners
    await user.click(await screen.findByRole('link', { name: 'Groups' }));
    const groupForm = await screen.findByRole('form', { name: 'Create group' });
    await user.type(within(groupForm).getByLabelText('Name'), 'Blue team');
    await user.click(within(groupForm).getByRole('button', { name: 'Create group' }));
    const card = await screen.findByRole('article', { name: 'Blue team' });
    for (const name of ['Sara', 'Sam']) {
      await user.selectOptions(within(card).getByLabelText('Add member'), name);
      await user.click(within(card).getByRole('button', { name: 'Add' }));
    }
    await waitFor(() => expect(within(card).getByText('3 members')).toBeInTheDocument());

    // Evaluation criteria
    await user.click(screen.getByRole('link', { name: 'Sessions' }));
    await user.click(await screen.findByRole('link', { name: 'Evaluation criteria' }));
    await user.click(await screen.findByRole('button', { name: 'New rubric' }));
    const editor = screen.getByRole('form', { name: 'Rubric' });
    await user.type(within(editor).getByLabelText('Title'), 'Lab report');
    await user.type(within(editor).getByLabelText('Criterion'), 'Method');
    await user.click(within(editor).getByRole('button', { name: 'Save rubric' }));
    expect(await screen.findByRole('table', { name: 'Lab report' })).toBeInTheDocument();

    // A session for the group
    await user.click(screen.getByRole('link', { name: 'Sessions' }));
    await user.click(await screen.findByRole('button', { name: 'Schedule a session' }));
    const form = screen.getByRole('form', { name: 'Schedule a session' });
    await user.type(within(form).getByLabelText('Title'), 'Network scanning');
    await user.type(within(form).getByLabelText('Date'), '2030-03-02');
    await user.type(within(form).getByLabelText('Place'), 'Room B12');
    await user.click(within(form).getByLabelText('Blue team'));
    await user.click(within(form).getByLabelText(/Another tool/));
    await user.type(
      within(form).getByLabelText('Meeting link (https)'),
      'https://meet.example.edu/net',
    );
    await user.selectOptions(within(form).getByLabelText('Evaluation criteria'), 'Lab report');
    await user.click(within(form).getByRole('button', { name: 'Schedule a session' }));
    expect(
      await screen.findByRole('heading', { name: 'Network scanning', level: 1 }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Join the meeting' })).toHaveAttribute(
      'href',
      'https://meet.example.edu/net',
    );

    // The register
    await user.selectOptions(screen.getByLabelText('Attendance of Sara'), 'late');
    await user.type(screen.getByLabelText('Minutes late, Sara'), '10');
    await user.click(screen.getByRole('button', { name: 'Mark the rest present' }));
    expect(screen.getByLabelText('Attendance of Sam')).toHaveValue('present');
    await user.click(screen.getByRole('button', { name: 'Save register' }));
    expect(await screen.findByText('Register saved')).toBeInTheDocument();
    expect(screen.getByText(/Present: 1 · Late: 1 · Absent: 0/)).toBeInTheDocument();

    // An evaluation against the criteria
    await user.click(screen.getByRole('button', { name: 'Evaluate Sara' }));
    const evaluation = screen.getByRole('form', { name: 'Evaluation of Sara' });
    await user.click(within(evaluation).getByLabelText('Fully (2)'));
    await user.type(within(evaluation).getByLabelText('Comment'), 'Careful scans');
    await user.click(within(evaluation).getByRole('button', { name: 'Save evaluation' }));
    // Sealing for the learner takes a while on a busy runner,
    // and the row renders again once it opens: wait for the score to stay
    await waitFor(() => expect(screen.getByText('Score 100%')).toBeInTheDocument(), {
      timeout: 10_000,
    });

    // Stored sealed: the log holds nothing readable about Sara
    const records = (await store.all()).filter((e) =>
      /classroom\.(attendance|evaluation)/.test(e.type),
    );
    expect(records).toHaveLength(3);
    expect(records.every((e) => isSealedPayload(e.payload))).toBe(true);
    expect(JSON.stringify(records)).not.toMatch(/Careful scans|late/);

    // The attendance sheet
    await user.click(screen.getByRole('link', { name: '← Sessions' }));
    await user.click(await screen.findByRole('link', { name: 'Attendance sheets' }));
    const sheet = await screen.findByRole('table', { name: 'Blue team' });
    const sara = within(sheet).getByRole('row', { name: /Sara/ });
    expect(within(sara).getByTitle('Late')).toHaveTextContent('L');
    expect(within(sara).getByText('100%')).toBeInTheDocument();

    // Sara sees her own record and the criteria
    await user.selectOptions(screen.getByLabelText('Profile'), 'Sara');
    await user.click(await screen.findByRole('link', { name: 'Sessions' }));
    expect(await screen.findByTestId('my-attendance')).toHaveTextContent(
      'Your attendance: 100% over 1 session',
    );
    await user.click(screen.getByRole('link', { name: 'Network scanning' }));
    expect(await screen.findByTestId('my-status')).toHaveTextContent('Late (10 min late)');
    expect(screen.getByText(/Score 100% · Careful scans/)).toBeInTheDocument();
    expect(screen.getByRole('table', { name: 'Lab report' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Attendance register' })).not.toBeInTheDocument();
  });
});
