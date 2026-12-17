import { screen, within } from '@testing-library/react';
import { classroomDrafts as c } from '@/modules/classroom';
import { groupDrafts } from '@/modules/groups';
import { tenancyOf } from '@/modules/tenancy';
import { cyberTrainers, trainersDrafts as tr } from '@/modules/trainers';
import { acmeWith, startApp } from './testing/journey';

const local = (day: string, time: string) => new Date(`${day}T${time}:00`);

describe('the flight log', () => {
  afterEach(() => vi.useRealTimers());

  it('asks for last week on Home, counting the sessions taught on their own', async () => {
    // Wednesday 7 January
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(local('2026-01-07', '08:00'));
    const { user, runtime } = await startApp();
    await acmeWith(user, ['Sara']);
    const [tenant, org] = Object.entries(tenancyOf(runtime.state).tenants)[0]!;
    const tom = Object.values(org.members).find((m) => m.roles.includes('owner'))!.userId;
    const sara = Object.values(org.members).find((m) => m.userId !== tom)!.userId;
    await runtime.dispatch(tr.importFramework(tom, tenant, cyberTrainers));
    await runtime.dispatch(tr.enrol(tom, tenant, tom, []));
    await runtime.dispatch(groupDrafts.create(tom, tenant, 'blue', 'Blue team'));
    await runtime.dispatch(groupDrafts.addMember(tom, tenant, 'blue', sara));
    for (const [id, day, from, to] of [
      ['wed', '2026-01-07', '09:00', '11:00'],
      ['fri', '2026-01-09', '14:00', '15:30'],
    ] as const) {
      await runtime.dispatch(
        c.schedule(tom, tenant, id, {
          title: `Drill ${id}`,
          groups: ['blue'],
          start: local(day, from).toISOString(),
          end: local(day, to).toISOString(),
          meeting: { kind: 'none' },
        }),
      );
    }

    // The next Tuesday, on Home
    vi.setSystemTime(local('2026-01-13', '12:00'));
    await user.click(screen.getByRole('link', { name: 'Courses' }));
    await user.click(screen.getByRole('link', { name: 'Home' }));
    const inbox = await screen.findByRole('region', { name: /^Needs you/ });
    const text = "The week of 2026-01-05 isn't in your logbook yet: 2 sessions taught, 3.5 h";
    expect(within(inbox).getByText(text)).toBeInTheDocument();
    await user.click(within(inbox).getByRole('link', { name: `Log it: ${text}` }));

    // The sessions count on their own: the record only adds what happened elsewhere
    const form = await screen.findByRole('form', { name: 'Add a flight record' });
    expect(within(form).getByLabelText('Day')).toHaveValue('2026-01-11');
    const elsewhere = 'Face-to-face hours outside platform sessions';
    expect(within(form).getByLabelText(elsewhere)).toHaveValue(0);
    expect(
      within(form).getByText(/^2 platform sessions that week already count on their own: 3\.5 h/),
    ).toBeInTheDocument();
    await user.clear(within(form).getByLabelText(elsewhere));
    await user.type(within(form).getByLabelText(elsewhere), '1.5');
    await user.type(within(form).getByLabelText('Deliberate practice (h)'), '1');
    await user.type(within(form).getByLabelText('Action point'), 'Ask before telling');
    await user.selectOptions(within(form).getByLabelText('Skill worked on'), 'S1');
    await user.click(within(form).getByRole('button', { name: 'Save the record' }));

    const week = await screen.findByRole('article', { name: 'Week of 2026-01-05' });
    expect(
      within(week).getByText(
        '2 platform sessions, 3.5 h · 1.5 h elsewhere · 1 h of deliberate practice',
      ),
    ).toBeInTheDocument();
    const summary = screen.getByLabelText('Logbook', { selector: 'dl' });
    expect(within(summary).getByText('5')).toBeInTheDocument();
    expect(
      within(summary).getByText(
        '3.5 h in platform sessions · 1.5 h elsewhere · 0 h before the logbook',
      ),
    ).toBeInTheDocument();
    expect(screen.getByText(/^Working on:/).parentElement).toHaveTextContent(
      /Ask before telling · S1 · .* since 2026-01-11/,
    );
    // Now this week is the one to log
    expect(screen.getByRole('status', { name: '' })).toHaveTextContent(
      "The week of 2026-01-12 isn't in your logbook yet.",
    );

    // Another record the same week adds to it, carrying the action point over
    const next = screen.getByRole('form', { name: 'Add a flight record' });
    expect(within(next).getByLabelText('Day')).toHaveValue('2026-01-13');
    expect(within(next).getByLabelText('Action point')).toHaveValue('Ask before telling');
    expect(within(next).getByLabelText('Skill worked on')).toHaveValue('S1');
    expect(within(next).getByText(/^Carried over from 2026-01-11/)).toBeVisible();
    await user.clear(within(next).getByLabelText('Day'));
    await user.type(within(next).getByLabelText('Day'), '2026-01-06');
    await user.type(within(next).getByLabelText('Deliberate practice (h)'), '0.5');
    await user.click(within(next).getByRole('button', { name: 'Save the record' }));
    expect(
      await within(week).findByText(
        '2 platform sessions, 3.5 h · 1.5 h elsewhere · 1.5 h of deliberate practice',
      ),
    ).toBeInTheDocument();
    await user.click(within(week).getByRole('button', { name: 'Remove the record of 2026-01-06' }));
    expect(
      await within(week).findByText(
        '2 platform sessions, 3.5 h · 1.5 h elsewhere · 1 h of deliberate practice',
      ),
    ).toBeInTheDocument();
    expect(within(week).queryByText('2026-01-06')).not.toBeInTheDocument();
  });

  it('tells the coach when a trainer goes quiet or is due an observation', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(local('2026-01-01', '09:00'));
    const { user, runtime } = await startApp();
    await acmeWith(user, ['Sara']);
    const [tenant, org] = Object.entries(tenancyOf(runtime.state).tenants)[0]!;
    const tom = Object.values(org.members).find((m) => m.roles.includes('owner'))!.userId;
    const sara = Object.values(org.members).find((m) => m.userId !== tom)!.userId;
    await runtime.dispatch(tr.importFramework(tom, tenant, cyberTrainers));
    await runtime.dispatch(tr.enrol(tom, tenant, sara, [tom]));

    vi.setSystemTime(local('2026-02-03', '12:00'));
    await user.click(screen.getByRole('link', { name: 'Courses' }));
    await user.click(screen.getByRole('link', { name: 'Home' }));
    const inbox = await screen.findByRole('region', { name: /^Needs you/ });
    expect(
      within(inbox).getByRole('link', { name: "Check in: Sara hasn't logged a week yet" }),
    ).toHaveAttribute('href', `#/trainers/${sara}`);
    expect(
      within(inbox).getByRole('link', {
        name: "Plan an observation: Sara hasn't been observed yet",
      }),
    ).toBeInTheDocument();
  });
});
