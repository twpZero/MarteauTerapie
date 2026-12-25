import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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

async function switchTo(user: User, name: string) {
  await user.selectOptions(screen.getByLabelText('Profile'), name);
}

describe('competency journey', () => {
  it('imports frameworks, aligns a course and grows a learner skill tree', async () => {
    const device = memoryDevice();
    const runtime = createRuntime({ signerFor: (id) => device.keys.get(id) });
    await runtime.start();
    window.location.hash = '#/';
    render(<App runtime={runtime} device={device} locale="en" />);
    const user = userEvent.setup();

    await createProfile(user, 'Tom');
    await user.type(screen.getByLabelText('Organisation name'), 'ACME');
    await user.click(screen.getByRole('button', { name: 'Create' }));
    await openPage(user, 'Organisation');
    await user.click(await screen.findByRole('button', { name: 'Create invite' }));
    const token = (await screen.findByTestId('invite-token')).textContent!;

    // Empty skill tree invites managers to import the built-in frameworks
    await openPage(user, 'Skills');
    expect(await screen.findByText('No competencies yet.')).toBeInTheDocument();
    await user.click(screen.getAllByRole('link', { name: 'Manage the framework' })[0]!);
    await user.click(await screen.findByRole('button', { name: 'Import all' }));
    await waitFor(() => expect(screen.getAllByText('Imported')).toHaveLength(5));

    // A competency of our own, under Networking fundamentals
    await user.click(screen.getByRole('button', { name: 'New competency' }));
    const form = screen.getByRole('form', { name: 'New competency' });
    await user.type(within(form).getByLabelText('Name'), 'Packet crafting');
    await user.selectOptions(within(form).getByLabelText('Part of'), 'Networking fundamentals');
    await user.click(within(form).getByRole('button', { name: 'Save' }));
    expect(await screen.findByRole('link', { name: 'Packet crafting' })).toBeInTheDocument();

    // The tree nests it and can be regrouped by a dimension
    await user.click(screen.getByRole('link', { name: '← Skills' }));
    await user.click(await screen.findByRole('link', { name: 'List' }));
    const tree = await screen.findByRole('link', { name: 'Networking fundamentals' });
    const item = tree.closest('li')!;
    expect(within(item).getByRole('link', { name: 'Packet crafting' })).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Group by'), 'NICE work role');
    expect(screen.getByText('Protection and Defense (PD)')).toBeInTheDocument();
    await user.type(screen.getByLabelText('Search'), 'forensic');
    expect(screen.getByText(/^\d+ competencies$/)).toBeInTheDocument();
    await user.clear(screen.getByLabelText('Search'));
    await user.type(screen.getByLabelText('Search'), 'crafting');
    expect(screen.getByText('1 competency')).toBeInTheDocument();

    // A course that grants Networking fundamentals level 1
    await openPage(user, 'Courses');
    const create = await screen.findByRole('form', { name: 'New course' });
    await user.type(within(create).getByLabelText('Title'), 'Networks 101');
    await user.click(within(create).getByRole('button', { name: 'Create' }));
    await screen.findByRole('heading', { name: 'Edit course' });
    await user.type(screen.getByLabelText('Lesson title'), 'TCP/IP');
    await user.click(screen.getByRole('button', { name: 'Add lesson' }));
    await screen.findByRole('heading', { name: 'Edit lesson' });
    await user.click(screen.getByRole('link', { name: /Edit course/ }));
    const align = await screen.findByRole('region', { name: 'Competencies granted' });
    // The picker says what teaches each skill, and finds it by words
    await user.type(within(align).getByLabelText('Find a skill to grant'), 'networking');
    expect(within(align).getByRole('status')).toHaveTextContent(/skills? found/);
    await user.click(within(align).getByRole('button', { name: 'Add Networking fundamentals' }));
    const grant = within(align).getByRole('form', { name: 'Grant Networking fundamentals' });
    await user.click(within(grant).getByRole('button', { name: 'Add' }));
    expect(await within(align).findByText(/level 1, 10 points/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Publish' }));
    await user.click(screen.getByRole('button', { name: 'Share' }));
    await screen.findByText(/Everyone in the organisation · View/);

    // Sara learns and earns it
    await user.selectOptions(screen.getByLabelText('Profile'), 'New profile…');
    await createProfile(user, 'Sara');
    await user.type(screen.getByLabelText('Invite code or link'), token);
    await user.click(screen.getByRole('button', { name: 'Join' }));
    await screen.findByTestId('my-roles');
    await openPage(user, 'Courses');
    await user.click(await screen.findByRole('link', { name: 'Networks 101' }));
    await user.click(await screen.findByRole('link', { name: 'Start' }));
    await user.click(await screen.findByRole('button', { name: 'Mark lesson as complete' }));
    await openPage(user, 'Skills');
    await user.click(await screen.findByRole('link', { name: 'List' }));
    expect(screen.queryByRole('link', { name: 'Manage the framework' })).not.toBeInTheDocument();
    await user.click(screen.getByLabelText('Only skills I have'));
    expect(screen.getByText('1 competency')).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Networking fundamentals' }));
    expect(await screen.findAllByRole('img', { name: 'Level 1 of 5' })).not.toHaveLength(0);
    // What each level means, and where Sara is
    const levels = await screen.findByRole('region', { name: 'Levels' });
    // The levels themselves, not the key points inside their sheets
    const steps = [...within(levels).getAllByRole('list')[0]!.children] as HTMLElement[];
    expect(steps).toHaveLength(5);
    expect(steps[0]).toHaveAttribute('aria-current', 'step');
    expect(steps[0]).toHaveTextContent('Level 1 · Discovery');
    expect(steps[0]).toHaveTextContent(
      'Novice · e-CF e-1 · about 20 h of practice · from 10 points',
    );
    expect(steps[4]).toHaveTextContent('10,000 h of practice and more');
    expect(within(levels).getByText(/Hours of practice are a rough guide/)).toBeInTheDocument();
    expect(steps[0]).toHaveTextContent(/Can read a simple packet capture with a guide/);
    expect(within(steps[1]!).getByText('Next')).toBeInTheDocument();
    expect(steps[4]).toHaveTextContent('Level 5 · Reference');
    expect(await screen.findByText(/Earned by finishing Networks 101/)).toBeInTheDocument();
    expect(screen.queryByRole('form', { name: 'Recognise a learner' })).not.toBeInTheDocument();

    // A know-how item says what each level looks like on the job, with a TWI sheet
    await openPage(user, 'Skills');
    await user.click(await screen.findByRole('link', { name: 'List' }));
    await user.type(screen.getByLabelText('Search'), 'exploit vulnerabilities');
    await user.click(screen.getByRole('link', { name: 'Identify and exploit vulnerabilities' }));
    const guided = await screen.findByRole('region', { name: 'Levels' });
    const first = within(guided).getAllByRole('listitem')[0]!;
    expect(first).toHaveTextContent(/Can exploit a known flaw on a lab machine/);
    await user.click(within(first).getByText('How to reach level 1'));
    expect(within(first).getByText('Important step')).toBeVisible();
    expect(within(first).getByText('Run a public exploit against a lab target')).toBeVisible();
    expect(within(first).getByText('read the exploit before running it')).toBeVisible();
    expect(within(first).getByText('Flag captured and commands written down')).toBeVisible();

    // Tom recognises Sara on Linux; Sara sees it
    await switchTo(user, 'Tom');
    await openPage(user, 'Skills');
    await user.click(await screen.findByRole('link', { name: 'List' }));
    await user.click(await screen.findByRole('link', { name: 'Linux administration' }));
    const review = screen.getByRole('form', { name: 'Recognise a learner' });
    await user.selectOptions(within(review).getByLabelText('Learner'), 'Sara');
    await user.type(within(review).getByLabelText('Note'), 'Great lab work');
    await user.click(within(review).getByRole('button', { name: 'Grant' }));
    expect(await within(review).findByRole('status')).toHaveTextContent('Done.');
    await switchTo(user, 'Sara');
    await openPage(user, 'Skills');
    await user.click(await screen.findByRole('link', { name: 'List' }));
    await user.click(await screen.findByRole('link', { name: 'Linux administration' }));
    expect(await screen.findByText(/Granted by Tom/)).toBeInTheDocument();
    expect(screen.getByText(/Great lab work/)).toBeInTheDocument();
  });
});
