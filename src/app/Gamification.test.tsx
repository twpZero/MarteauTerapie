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

async function openRewards(user: User) {
  await user.click(screen.getByRole('link', { name: /^Rewards:/ }));
  await screen.findByRole('heading', { name: 'Rewards', level: 1 });
}

describe('gamification journey', () => {
  it('pays XP and coins for a course, sells an avatar part and ranks members', async () => {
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

    // Teaching pays too: Tom published the course
    await openRewards(user);
    expect(
      within(screen.getByRole('region', { name: 'Recent rewards' })).getByText(
        /Published the course “Recon 101”/,
      ),
    ).toBeInTheDocument();

    // Tom switches the leaderboard on and pays more for lessons
    await user.click(screen.getByRole('link', { name: 'Rewards settings' }));
    const settings = await screen.findByRole('form', { name: 'How rewards work here' });
    const teaching = within(settings).getByRole('table', { name: 'For teaching' });
    expect(
      within(teaching).getByLabelText('XP: Publishing a course (once per course)'),
    ).toHaveValue(150);
    await user.click(within(settings).getByLabelText('Show a leaderboard'));
    const coins = within(settings).getByLabelText('Coins: Completing a lesson');
    await user.clear(coins);
    await user.type(coins, '15');
    await user.click(within(settings).getByRole('button', { name: 'Save' }));
    await within(settings).findByText('Saved');

    // Sara joins and finishes the course
    await user.selectOptions(screen.getByLabelText('Profile'), 'New profile…');
    await createProfile(user, 'Sara');
    await user.type(screen.getByLabelText('Invite code or link'), token);
    await user.click(screen.getByRole('button', { name: 'Join' }));
    await screen.findByTestId('my-roles');
    expect(screen.getByRole('link', { name: 'Rewards: streak of 0 days, 0 coins' })).toBeVisible();
    await user.click(screen.getByRole('link', { name: 'Courses' }));
    await user.click(await screen.findByRole('link', { name: 'Recon 101' }));
    await user.click(await screen.findByRole('link', { name: 'Start' }));
    await user.click(await screen.findByRole('button', { name: 'Mark lesson as complete' }));
    await screen.findByText('Lesson completed');
    expect(screen.getByRole('link', { name: 'Rewards: streak of 1 day, 35 coins' })).toBeVisible();

    await openRewards(user);
    const summary = screen.getByRole('region', { name: 'Your rewards' });
    expect(within(summary).getByText('120')).toBeInTheDocument(); // 20 + 100 XP
    expect(within(summary).getByText('🪙 35')).toBeInTheDocument();
    const history = screen.getByRole('region', { name: 'Recent rewards' });
    expect(within(history).getByText(/Completed the course “Recon 101”/)).toBeInTheDocument();
    expect(within(history).getByText(/Completed the lesson “robots.txt”/)).toBeInTheDocument();

    // She buys a colour and wears it
    const shop = screen.getByRole('region', { name: 'Shop' });
    expect(within(shop).getByRole('button', { name: 'Buy Space invader' })).toBeDisabled();
    await user.click(within(shop).getByRole('button', { name: 'Buy Magenta' }));
    expect(await within(shop).findByText('Owned')).toBeInTheDocument();
    expect(within(summary).getByText('🪙 5')).toBeInTheDocument();
    const avatar = screen.getByRole('form', { name: 'Your avatar' });
    await user.click(within(avatar).getByRole('img', { name: '#be185d' }));
    await user.click(within(avatar).getByRole('button', { name: 'Save' }));
    await within(avatar).findByText('Saved');

    // Tom gives coins; Sara sees them
    await user.selectOptions(screen.getByLabelText('Profile'), 'Tom');
    await openRewards(user);
    const give = screen.getByRole('form', { name: 'Give coins' });
    await user.clear(within(give).getByLabelText('Coins'));
    await user.type(within(give).getByLabelText('Coins'), '50');
    await user.type(within(give).getByLabelText('Note'), 'CTF winner');
    await user.click(within(give).getByRole('button', { name: 'Give' }));
    await within(give).findByText('Saved');
    const board = screen.getByRole('region', { name: 'Leaderboard' });
    expect(within(board).getByRole('rowheader', { name: /Sara/ })).toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Profile'), 'Sara');
    await openRewards(user);
    expect(screen.getByText(/From Tom/)).toHaveTextContent('CTF winner');
    // Sara leaves the leaderboard
    const mine = screen.getByRole('region', { name: 'Leaderboard' });
    await user.click(within(mine).getByLabelText('Show me on the leaderboard'));
    await waitFor(() =>
      expect(within(mine).queryByRole('rowheader', { name: /Sara/ })).not.toBeInTheDocument(),
    );
    expect(within(mine).getByRole('rowheader', { name: /Tom/ })).toBeInTheDocument();
  });
});
