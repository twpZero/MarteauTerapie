import { fireEvent, screen, within } from '@testing-library/react';
import {
  acmeWith,
  createGroup,
  importFrameworks,
  scheduleSession,
  startApp,
} from './testing/journey';

describe('live session mode', () => {
  it('a teacher marks, notes, rates and pins learners from one card each', async () => {
    const { user } = await startApp();
    await acmeWith(user, ['Sara', 'Sam']);
    await createGroup(user, 'Blue team', ['Sara', 'Sam']);
    await importFrameworks(user);
    await scheduleSession(
      user,
      'Incident drill',
      'Blue team',
      [{ search: 'under pressure', item: 'Work under pressure' }],
      { today: true },
    );

    // The home page asks for the register and leads to live mode
    await user.click(screen.getByRole('link', { name: 'Home' }));
    const inbox = await screen.findByRole('region', { name: /Needs you/ });
    expect(
      within(inbox).getByText('Register of Incident drill: 0 of 2 marked'),
    ).toBeInTheDocument();
    await user.click(
      within(inbox).getByRole('link', {
        name: 'Live mode: Register of Incident drill: 0 of 2 marked',
      }),
    );
    expect(
      await screen.findByRole('heading', { name: 'Live: Incident drill' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/2 not marked/)).toBeInTheDocument();
    const list = screen.getByRole('navigation', { name: 'Learners' });
    expect(
      within(list)
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['Sam', 'Sara']);

    // Attendance in one tap; late minutes come from the clock
    const sara = screen.getByRole('article', { name: 'Sara' });
    const attendance = within(sara).getByRole('group', { name: 'Attendance of Sara' });
    await user.click(within(attendance).getByRole('button', { name: 'Late' }));
    expect(await within(attendance).findByRole('button', { name: 'Late', pressed: true }));
    expect(within(sara).getByText(/min late/)).toBeInTheDocument();
    expect(screen.getByText(/1 not marked/)).toBeInTheDocument();

    // A note needs a status first
    const sam = screen.getByRole('article', { name: 'Sam' });
    await user.type(within(sam).getByLabelText('Note about Sam'), 'Missed the bus');
    expect(within(sam).getByText(/Mark attendance first/)).toBeInTheDocument();
    expect(within(sam).getByRole('button', { name: 'Save note' })).toBeDisabled();
    await user.type(within(sara).getByLabelText('Note about Sara'), 'Led the triage');
    await user.click(within(sara).getByRole('button', { name: 'Save note' }));
    await user.click(within(attendance).getByRole('button', { name: 'Present' }));
    expect(await within(attendance).findByRole('button', { name: 'Present', pressed: true }));
    expect(within(sara).getByLabelText('Note about Sara')).toHaveValue('Led the triage');

    // Focus ratings in one tap; tapping the same rating withdraws it
    const ratings = within(sara).getByRole('list', { name: 'Focus ratings of Sara' });
    await user.click(within(ratings).getByRole('button', { name: 'Work under pressure: Expert' }));
    expect(
      await within(ratings).findByRole('button', {
        name: 'Work under pressure: Expert',
        pressed: true,
      }),
    ).toBeInTheDocument();
    await user.click(within(ratings).getByRole('button', { name: 'Work under pressure: Expert' }));
    expect(
      await within(ratings).findByRole('button', {
        name: 'Work under pressure: Expert',
        pressed: false,
      }),
    ).toBeInTheDocument();

    // Pinned learners come first
    await user.click(within(sara).getByRole('button', { name: 'Pin Sara' }));
    expect(
      within(list)
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['★ Sara', 'Sam']);
    expect(within(sara).getByRole('button', { name: 'Pin Sara' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await user.click(within(list).getByRole('button', { name: 'Sam' }));
    expect(screen.getByRole('article', { name: 'Sam' })).toHaveFocus();

    // Once everyone is marked, the inbox is clear
    await user.click(
      within(screen.getByRole('article', { name: 'Sam' })).getByRole('button', { name: 'Absent' }),
    );
    await user.click(screen.getByRole('link', { name: 'Home' }));
    expect(await screen.findByText('Nothing waits for you. Well done.')).toBeInTheDocument();
  });

  it('keeps a note when attendance is tapped while it is being saved', async () => {
    const { user, runtime } = await startApp();
    await acmeWith(user, ['Sara']);
    await createGroup(user, 'Blue team', ['Sara']);
    await scheduleSession(user, 'Incident drill', 'Blue team', [], { today: true });
    await user.click(screen.getByRole('link', { name: 'Live mode' }));
    const sara = await screen.findByRole('article', { name: 'Sara' });
    await user.click(within(sara).getByRole('button', { name: 'Late' }));
    await within(sara).findByRole('button', { name: 'Late', pressed: true });
    await user.type(within(sara).getByLabelText('Note about Sara'), 'Led the triage');

    const dispatch = runtime.dispatch.bind(runtime);
    vi.spyOn(runtime, 'dispatch').mockImplementation(async (draft) => {
      await new Promise((resolve) => setTimeout(resolve, 100));
      return dispatch(draft);
    });
    fireEvent.click(within(sara).getByRole('button', { name: 'Save note' }));
    fireEvent.click(within(sara).getByRole('button', { name: 'Present' }));
    await within(sara).findByRole('button', { name: 'Present', pressed: true });
    expect(within(sara).getByLabelText('Note about Sara')).toHaveValue('Led the triage');
  });
});
