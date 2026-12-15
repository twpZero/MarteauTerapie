import { render, screen, within } from '@testing-library/react';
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

async function switchTo(user: User, name: string) {
  await user.selectOptions(screen.getByLabelText('Profile'), name);
}

async function openManage(user: User) {
  await user.click(screen.getByRole('link', { name: 'Badges' }));
  await user.click(await screen.findByRole('link', { name: 'Manage recognition' }));
  await screen.findByRole('heading', { name: 'Recognition' });
}

describe('recognition journey', () => {
  it('defines badges, a level track, a milestone and a rule, then explains the awards', async () => {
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

    // A published course with one lesson
    await user.click(screen.getByRole('link', { name: 'Courses' }));
    const create = await screen.findByRole('form', { name: 'New course' });
    await user.type(within(create).getByLabelText('Title'), 'Recon 101');
    await user.click(within(create).getByRole('button', { name: 'Create' }));
    await screen.findByRole('heading', { name: 'Edit course' });
    await user.type(screen.getByLabelText('Lesson title'), 'robots.txt');
    await user.click(screen.getByRole('button', { name: 'Add lesson' }));
    await screen.findByRole('heading', { name: 'Edit lesson' });
    await user.click(screen.getByRole('link', { name: /Edit course/ }));
    await user.click(await screen.findByRole('button', { name: 'Publish' }));
    await user.click(screen.getByRole('button', { name: 'Share' }));
    await screen.findByText(/Everyone in the organisation · View/);

    await openManage(user);

    // An automatic badge and two badges given by hand or by a rule
    await user.click(screen.getByRole('button', { name: 'New badge' }));
    let form = screen.getByRole('form', { name: 'New badge' });
    await user.type(within(form).getByLabelText('Name'), 'First steps');
    await user.selectOptions(within(form).getByLabelText('Add requirement'), 'Recon 101');
    expect(within(form).getByText('complete “Recon 101”')).toBeInTheDocument();
    await user.click(within(form).getByRole('button', { name: 'Save' }));
    for (const name of ['Helpful peer', 'Early bird']) {
      await user.click(await screen.findByRole('button', { name: 'New badge' }));
      form = screen.getByRole('form', { name: 'New badge' });
      await user.type(within(form).getByLabelText('Name'), name);
      await user.click(within(form).getByRole('button', { name: 'Save' }));
      await screen.findByRole('link', { name });
    }

    // A level track whose first level needs the badge
    await user.click(screen.getByRole('button', { name: 'New level track' }));
    form = screen.getByRole('form', { name: 'New level track' });
    await user.type(within(form).getByLabelText('Name'), 'Rank');
    await user.type(within(form).getByLabelText('Name of level 1'), 'Rookie');
    await user.selectOptions(within(form).getByLabelText('Add requirement'), '🏅 First steps');
    await user.click(within(form).getByRole('button', { name: 'Add a level' }));
    await user.type(within(form).getByLabelText('Name of level 2'), 'Scout');
    const level2 = within(form).getByRole('group', { name: 'Level 2 requires' });
    await user.selectOptions(
      within(level2).getByLabelText('Add requirement'),
      'Number of courses completed',
    );
    await user.clear(within(level2).getByLabelText('Minimum: 1 courses completed'));
    await user.type(within(level2).getByLabelText(/^Minimum:/), '3');
    await user.click(within(form).getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('(Rookie → Scout)')).toBeInTheDocument();

    // A milestone on the first level
    await user.click(screen.getByRole('button', { name: 'New milestone' }));
    form = screen.getByRole('form', { name: 'New milestone' });
    await user.type(within(form).getByLabelText('Name'), 'Onboarded');
    await user.selectOptions(within(form).getByLabelText('Add requirement'), 'Rank');
    expect(within(form).getByText('“Rookie” on “Rank”')).toBeInTheDocument();
    await user.click(within(form).getByRole('button', { name: 'Save' }));
    await screen.findByRole('button', { name: 'Delete: Onboarded' });

    // A rule: finishing Recon 101 gives Early bird
    await user.click(screen.getByRole('button', { name: 'New rule' }));
    form = screen.getByRole('form', { name: 'New rule' });
    await user.type(within(form).getByLabelText('Description'), 'Recon finishers are early birds');
    await user.selectOptions(within(form).getByLabelText('When'), 'a course is completed');
    await user.selectOptions(within(form).getByLabelText('Only for'), 'Recon 101');
    await user.selectOptions(within(form).getByLabelText('What to grant'), '🏅 Early bird');
    await user.click(within(form).getByRole('button', { name: 'Add' }));
    expect(within(form).getByText('the badge “Early bird”')).toBeInTheDocument();
    await user.click(within(form).getByRole('button', { name: 'Save' }));
    expect(
      await screen.findByText('(a course is completed → the badge “Early bird”)'),
    ).toBeInTheDocument();

    // The unlock map shows what leads where
    await user.click(screen.getByRole('link', { name: '← Badges and levels' }));
    await user.click(await screen.findByRole('link', { name: 'Unlock map' }));
    expect(await screen.findByText('No cycle and no missing reference.')).toBeInTheDocument();
    const course = screen.getByRole('rowheader', { name: /Recon 101/ }).closest('tr')!;
    expect(course).toHaveTextContent('🏅 First steps');

    // Sara joins and sees what to earn
    await user.selectOptions(screen.getByLabelText('Profile'), 'New profile…');
    await createProfile(user, 'Sara');
    await user.type(screen.getByLabelText('Invite code or link'), token);
    await user.click(screen.getByRole('button', { name: 'Join' }));
    await screen.findByTestId('my-roles');
    await user.click(screen.getByRole('link', { name: 'Badges' }));
    expect(await screen.findByText('No badges yet.')).toBeInTheDocument();
    expect(screen.getByText('Not started')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Manage recognition' })).not.toBeInTheDocument();

    // ...finishes the course, and earns the badge, the level, the milestone and the rule badge
    await user.click(screen.getByRole('link', { name: 'Courses' }));
    await user.click(await screen.findByRole('link', { name: 'Recon 101' }));
    await user.click(await screen.findByRole('link', { name: 'Start' }));
    await user.click(await screen.findByRole('button', { name: 'Mark lesson as complete' }));
    await screen.findByText('Lesson completed');
    await user.click(screen.getByRole('link', { name: 'Badges' }));
    const earned = await screen.findByRole('region', { name: 'Earned' });
    expect(within(earned).getByRole('link', { name: 'First steps' })).toBeInTheDocument();
    expect(within(earned).getByRole('link', { name: 'Early bird' })).toBeInTheDocument();
    expect(screen.getByText('Rookie (1 of 2)')).toBeInTheDocument();
    expect(screen.getByText('Next: Scout')).toBeInTheDocument();
    const milestones = screen.getByRole('region', { name: 'Milestones' });
    expect(within(milestones).getByText('Reached')).toBeInTheDocument();

    // ...and can see why
    await user.click(within(earned).getByRole('link', { name: 'Early bird' }));
    const why = await screen.findByRole('region', { name: 'Why you have it' });
    expect(within(why).getByText(/Sara completed the course “Recon 101”/)).toBeInTheDocument();
    expect(
      within(why).getByText(/rule: Recon finishers are early birds/, { exact: false }),
    ).toBeInTheDocument();

    // Tom awards a badge by hand, then takes it back
    await switchTo(user, 'Tom');
    await user.click(screen.getByRole('link', { name: 'Badges' }));
    await user.click(await screen.findByRole('link', { name: 'Helpful peer' }));
    const award = await screen.findByRole('form', { name: 'Award this badge' });
    await user.selectOptions(within(award).getByLabelText('Learner'), 'Sara');
    await user.type(within(award).getByLabelText('Note'), 'Helped the whole cohort');
    await user.click(within(award).getByRole('button', { name: 'Award' }));
    expect(await screen.findByText('1 holder')).toBeInTheDocument();

    await switchTo(user, 'Sara');
    await user.click(screen.getByRole('link', { name: 'Badges' }));
    await user.click(await screen.findByRole('link', { name: 'Helpful peer' }));
    expect(await screen.findByText('“Helped the whole cohort”')).toBeInTheDocument();
    expect(screen.getByText(/Tom awarded/)).toBeInTheDocument();

    await switchTo(user, 'Tom');
    await user.click(screen.getByRole('link', { name: 'Badges' }));
    await user.click(await screen.findByRole('link', { name: 'Helpful peer' }));
    await user.click(await screen.findByRole('button', { name: 'Revoke: Sara' }));
    expect(await screen.findByText('0 holders')).toBeInTheDocument();
  });
});
