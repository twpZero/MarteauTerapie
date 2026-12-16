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

async function join(user: User, name: string, token: string) {
  await user.selectOptions(screen.getByLabelText('Profile'), 'New profile…');
  await createProfile(user, name);
  await user.type(screen.getByLabelText('Invite code or link'), token);
  await user.click(screen.getByRole('button', { name: 'Join' }));
  await screen.findByTestId('my-roles');
}

async function switchTo(user: User, name: string) {
  await user.selectOptions(screen.getByLabelText('Profile'), name);
}

async function openFeedback(user: User) {
  await user.click(screen.getByRole('link', { name: 'Feedback' }));
  await screen.findByRole('heading', { name: 'Feedback', level: 1 });
}

async function rate(user: User, group: string, value: number) {
  const g = screen.getByRole('group', { name: group });
  await user.click(within(g).getByRole('radio', { name: String(value) }));
}

describe('feedback journey', () => {
  it('collects reviews, turns them into points and lets course ratings earn a badge', async () => {
    const device = memoryDevice();
    const runtime = createRuntime({ signerFor: (id) => device.keys.get(id) });
    await runtime.start();
    window.location.hash = '#/';
    render(<App runtime={runtime} device={device} locale="en" />);
    const user = userEvent.setup();

    // Tom sets up the organisation, the frameworks and a course
    await createProfile(user, 'Tom');
    await user.type(screen.getByLabelText('Organisation name'), 'ACME');
    await user.click(screen.getByRole('button', { name: 'Create' }));
    await user.click(await screen.findByRole('link', { name: 'Organisation' }));
    const uses = await screen.findByLabelText('Number of uses');
    await user.clear(uses);
    await user.type(uses, '5');
    await user.click(screen.getByRole('button', { name: 'Create invite' }));
    const token = (await screen.findByTestId('invite-token')).textContent!;
    await user.click(screen.getByRole('link', { name: 'Skills' }));
    await user.click((await screen.findAllByRole('link', { name: 'Manage the framework' }))[0]!);
    await user.click(await screen.findByRole('button', { name: 'Import all' }));
    await waitFor(() => expect(screen.getAllByText('Imported')).toHaveLength(5));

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

    // A teacher badge from learner ratings
    await user.click(screen.getByRole('link', { name: 'Badges' }));
    await user.click(await screen.findByRole('link', { name: 'Manage recognition' }));
    await user.click(await screen.findByRole('button', { name: 'New badge' }));
    const badge = screen.getByRole('form', { name: 'New badge' });
    await user.type(within(badge).getByLabelText('Name'), 'Liked teacher');
    await user.selectOptions(within(badge).getByLabelText('For'), 'Teachers');
    await user.selectOptions(
      within(badge).getByLabelText('Add requirement'),
      'Number of reviews from learners',
    );
    await user.selectOptions(
      within(badge).getByLabelText('Add requirement'),
      'Average rating received',
    );
    await user.clear(within(badge).getByLabelText('Minimum: an average rating of 1 or more'));
    await user.type(within(badge).getByLabelText(/^Minimum: an average rating/), '4');
    expect(within(badge).getByText('an average rating of 4 or more')).toBeInTheDocument();
    await user.click(within(badge).getByRole('button', { name: 'Save' }));
    await screen.findByRole('link', { name: 'Liked teacher' });

    // Sam and Sara join; Sara finishes and rates the course
    await join(user, 'Sam', token);
    await join(user, 'Sara', token);
    await user.click(screen.getByRole('link', { name: 'Courses' }));
    await user.click(await screen.findByRole('link', { name: 'Recon 101' }));
    expect(screen.queryByRole('heading', { name: 'Rate this course' })).not.toBeInTheDocument();
    await user.click(await screen.findByRole('link', { name: 'Start' }));
    await user.click(await screen.findByRole('button', { name: 'Mark lesson as complete' }));
    await user.click(await screen.findByRole('link', { name: '← Recon 101' }));
    await screen.findByRole('heading', { name: 'Rate this course' });
    await rate(user, 'Your rating', 5);
    await user.type(screen.getByLabelText('Comment'), 'Clear and practical');
    await user.click(screen.getByRole('button', { name: 'Send' }));
    expect(await screen.findByText('★ 5 / 5')).toBeInTheDocument();
    expect(screen.getByText(/1 rating/)).toBeInTheDocument();

    // Sara asks Tom and Sam about her networking skills
    await openFeedback(user);
    expect(screen.getByText('Nothing to review.')).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Ask for feedback' }));
    const form = await screen.findByRole('form', { name: 'Ask for feedback' });
    await user.click(within(form).getByRole('button', { name: 'Send the request' }));
    await user.selectOptions(within(form).getByLabelText(/^Skill/), 'Networking fundamentals');
    await user.type(within(form).getByLabelText('Title'), 'Packet capture analysis');
    await user.clear(within(form).getByLabelText('Criteria, one per line'));
    await user.type(
      within(form).getByLabelText('Criteria, one per line'),
      'Accuracy{Enter}Clarity',
    );
    await user.click(within(form).getByRole('button', { name: 'Send the request' }));
    expect(await within(form).findByText('Choose who should answer.')).toBeInTheDocument();
    await user.click(within(form).getByLabelText('Tom'));
    await user.click(within(form).getByLabelText('Sam'));
    await user.click(within(form).getByRole('button', { name: 'Send the request' }));
    await screen.findByRole('heading', { name: 'Packet capture analysis' });
    expect(screen.getByText('Sam, Tom')).toBeInTheDocument();
    expect(screen.getByText('Results appear after 3 reviews.')).toBeInTheDocument();

    // Tom lowers the minimum to two reviews
    await switchTo(user, 'Tom');
    await openFeedback(user);
    const settings = screen.getByRole('form', { name: 'Feedback settings' });
    await user.clear(within(settings).getByLabelText('Reviews needed'));
    await user.type(within(settings).getByLabelText('Reviews needed'), '2');
    await user.click(within(settings).getByRole('button', { name: 'Save' }));
    await within(settings).findByText('Saved');
    // ...and the course rating gave him his badge
    await user.click(screen.getByRole('link', { name: 'Badges' }));
    const earned = await screen.findByRole('region', { name: 'Earned' });
    expect(within(earned).getByRole('link', { name: 'Liked teacher' })).toBeInTheDocument();

    // Tom and Sam review
    for (const [who, a, b, comment] of [
      ['Tom', 5, 4, 'Solid filtering'],
      ['Sam', 3, 3, ''],
    ] as const) {
      await switchTo(user, who);
      await openFeedback(user);
      const asked = screen.getByRole('region', { name: 'Asked of you' });
      await user.click(within(asked).getByRole('link', { name: 'Packet capture analysis' }));
      await screen.findByRole('heading', { name: 'Give your feedback' });
      await rate(user, 'Accuracy', a);
      await rate(user, 'Clarity', b);
      if (comment) await user.type(screen.getByLabelText('Comment'), comment);
      await user.click(screen.getByRole('button', { name: 'Send' }));
      await screen.findByText('Thanks, it is saved.');
    }

    // Sara sees anonymous results and closes the request
    await switchTo(user, 'Sara');
    await openFeedback(user);
    await user.click(screen.getByRole('link', { name: 'Packet capture analysis' }));
    const results = await screen.findByRole('region', { name: 'Results' });
    // Tom counts double: (2 × 4.5 + 3) / 3 = 4
    expect(within(results).getAllByLabelText('4 out of 5')).toHaveLength(2); // overall and Accuracy
    expect(within(results).getByText('— a teacher')).toBeInTheDocument();
    expect(within(results).queryByText(/Tom/)).not.toBeInTheDocument();
    expect(
      within(results).getByText(
        'Closing now gives 15 aptitude points in “Networking fundamentals”.',
      ),
    ).toBeInTheDocument();
    await user.click(within(results).getByRole('button', { name: 'Close the request' }));
    expect(
      await within(results).findByText('Gave 15 aptitude points in “Networking fundamentals”.'),
    ).toBeInTheDocument();

    // The points show on the skill, with the request as the reason
    await user.click(screen.getByRole('link', { name: 'Networking fundamentals' }));
    const evidence = await screen.findByRole('region', { name: 'My evidence' });
    expect(within(evidence).getByText(/Aptitude points from feedback/)).toHaveTextContent(
      '15 aptitude points',
    );
    expect(within(evidence).getByText(/Packet capture analysis/)).toBeInTheDocument();
  });
});
