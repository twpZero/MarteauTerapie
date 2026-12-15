import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from './App';
import { createRuntime } from './createRuntime';
import { memoryDevice } from './memoryDevice';

type User = ReturnType<typeof userEvent.setup>;

async function createProfile(user: User, name: string) {
  await user.type(await screen.findByLabelText('Display name'), name);
  await user.click(screen.getByRole('button', { name: 'Create my profile' }));
  await screen.findByText(`Hello ${name}`);
}

async function run(user: User, command: string) {
  const terminal = screen.getByRole('log', { name: 'Terminal' });
  await user.type(screen.getByLabelText('Command'), `${command}{Enter}`);
  await within(terminal).findByText(`$ ${command}`, { exact: false });
  // The prompt is read-only while the range answers.
  await waitFor(() => expect(screen.getByLabelText('Command')).not.toHaveAttribute('readonly'));
  return terminal;
}

describe('lab journey', () => {
  it('adds a practice lab to a lesson, plays it in a terminal and passes the lesson', async () => {
    const device = memoryDevice();
    const runtime = createRuntime({ signerFor: (id) => device.keys.get(id) });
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

    // Tom adds the web recon scenario to a lesson
    await user.click(screen.getByRole('link', { name: 'Courses' }));
    const create = await screen.findByRole('form', { name: 'New course' });
    await user.type(within(create).getByLabelText('Title'), 'Recon 101');
    await user.click(within(create).getByRole('button', { name: 'Create' }));
    await screen.findByRole('heading', { name: 'Edit course' });
    await user.type(screen.getByLabelText('Lesson title'), 'Web recon');
    await user.click(screen.getByRole('button', { name: 'Add lesson' }));
    await screen.findByRole('heading', { name: 'Edit lesson' });
    await user.click(screen.getByRole('button', { name: 'Add lab' }));
    const builder = screen.getByRole('form', { name: 'Add lab' });
    expect(within(builder).getByLabelText('Range')).toHaveDisplayValue('Practice range');
    const scenario = within(builder).getByLabelText('Scenario');
    await within(scenario).findByRole('option', { name: /Web server recon/ });
    await user.selectOptions(scenario, 'web-recon');
    expect(within(builder).getByLabelText('Exercise title')).toHaveValue('Web server recon');
    expect(within(builder).getByLabelText('Time limit (minutes)')).toHaveValue(30);
    await user.click(within(builder).getByRole('button', { name: 'Save exercise' }));
    expect(await screen.findByText('(lab)')).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: /Edit course/ }));
    await user.click(await screen.findByRole('button', { name: 'Publish' }));
    await user.click(screen.getByRole('button', { name: 'Share' }));
    await screen.findByText(/Everyone in the organisation · View/);

    // Sara joins and plays the lab
    await user.selectOptions(screen.getByLabelText('Profile'), 'New profile…');
    await createProfile(user, 'Sara');
    await user.type(screen.getByLabelText('Invite code or link'), token);
    await user.click(screen.getByRole('button', { name: 'Join' }));
    await screen.findByTestId('my-roles');
    await user.click(screen.getByRole('link', { name: 'Courses' }));
    await user.click(await screen.findByRole('link', { name: 'Recon 101' }));
    await user.click(await screen.findByRole('link', { name: 'Start' }));
    const lab = await screen.findByRole('article', { name: 'Web server recon' });
    expect(within(lab).getByText('Score: 0 of 50 points')).toBeInTheDocument();
    expect(within(lab).queryByLabelText(/^Answer:/)).not.toBeInTheDocument();
    await user.click(within(lab).getByRole('button', { name: 'Start lab' }));
    await within(lab).findByRole('timer', { name: 'Time left' });
    expect(within(lab).getByRole('timer')).toHaveTextContent(/^(30:00|29:5\d) left$/);

    let terminal = await run(user, 'curl web01/robots.txt');
    expect(terminal).toHaveTextContent('Disallow: /backup-2024/');
    terminal = await run(user, 'curl web01/backup-2024/notes.txt');
    expect(terminal).toHaveTextContent('FLAG{r0b0ts_are_not_a_lock}');

    const robots = within(lab).getByLabelText(
      'Answer: Read the notes behind the path robots.txt hides',
    );
    await user.type(robots, 'FLAG{{wrong}{Enter}');
    expect(await within(lab).findByText('That is not it. Try again.')).toBeInTheDocument();
    await user.clear(robots);
    await user.type(robots, 'flag{{r0b0ts_are_not_a_lock}{Enter}');
    expect(await within(lab).findByText('Met, 20 points')).toBeInTheDocument();

    // A hint halves the points
    await user.click(
      within(lab).getByRole('button', {
        name: 'Show hint: Which TCP port is the database listening on?',
      }),
    );
    expect(await within(lab).findByText('Hint: Scan the target: nmap web01')).toBeInTheDocument();
    expect(within(lab).getByText('5 points')).toBeInTheDocument();
    terminal = await run(user, 'nmap web01');
    expect(terminal).toHaveTextContent('5432/tcp open postgresql');
    await user.type(
      within(lab).getByLabelText('Answer: Which TCP port is the database listening on?'),
      '5432{Enter}',
    );
    expect(await within(lab).findByText('Met, 5 points')).toBeInTheDocument();

    await run(user, 'curl web01/backup-2024/shop.sql');
    await user.type(
      within(lab).getByLabelText('Answer: Find the database password left in a backup'),
      'Winter2024!{Enter}',
    );
    expect(await within(lab).findByText('Score: 45 of 50 points')).toBeInTheDocument();
    expect(within(lab).getByText('Passed')).toBeInTheDocument();

    // The lab passed, so the lesson can be completed
    await user.click(within(lab).getByRole('button', { name: 'Stop lab' }));
    expect(await within(lab).findByRole('button', { name: 'Start lab' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Mark lesson as complete' }));
    await screen.findByText('Lesson completed');

    // The labs page sums it up
    await user.click(screen.getByRole('link', { name: 'Labs' }));
    const mine = await screen.findByRole('region', { name: 'Your labs' });
    const row = within(mine).getByRole('row', { name: /Web server recon/ });
    expect(row).toHaveTextContent('3 of 3 met · Score: 45 of 50 points');
    expect(row).toHaveTextContent('Passed');
    expect(await screen.findByText('Contain a crypto miner')).toBeInTheDocument();
    // Students do not manage ranges
    expect(screen.queryByRole('region', { name: 'Connected ranges' })).not.toBeInTheDocument();
  });
});
