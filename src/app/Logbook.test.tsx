import { screen, within } from '@testing-library/react';
import { classroomDrafts as c } from '@/modules/classroom';
import { groupDrafts } from '@/modules/groups';
import { tenancyOf } from '@/modules/tenancy';
import { cyberTrainers, trainersDrafts as tr } from '@/modules/trainers';
import { acmeWith, startApp } from './testing/journey';

const local = (day: string, time: string) => new Date(`${day}T${time}:00`);

describe('the pre-filled logbook', () => {
  afterEach(() => vi.useRealTimers());

  it('asks for last week on Home, with the hours taught already in the form', async () => {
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

    const form = await screen.findByRole('form', { name: 'Log a week' });
    expect(within(form).getByLabelText('Any day of the week')).toHaveValue('2026-01-05');
    expect(within(form).getByLabelText('Hours taught')).toHaveValue(3.5);
    expect(within(form).getByText(/2 sessions taught that week: 3\.5 h/)).toBeInTheDocument();
    // Typed hours win over the sessions
    await user.clear(within(form).getByLabelText('Hours taught'));
    await user.type(within(form).getByLabelText('Hours taught'), '5');
    await user.type(within(form).getByLabelText('Deliberate practice (h)'), '1');
    await user.type(within(form).getByLabelText('Action point'), 'Ask before telling');
    await user.selectOptions(within(form).getByLabelText('Skill worked on'), 'S1');
    await user.click(within(form).getByRole('button', { name: 'Save the week' }));
    expect(await screen.findByRole('cell', { name: '2026-01-05' })).toBeInTheDocument();
    expect(screen.getByRole('row', { name: /^2026-01-05 5 1/ })).toBeInTheDocument();
    // Now this week is the one to log
    expect(screen.getByRole('status', { name: '' })).toHaveTextContent(
      "The week of 2026-01-12 isn't in your logbook yet.",
    );
    // Last week's action point and skill carry over
    const next = screen.getByRole('form', { name: 'Log a week' });
    expect(within(next).getByLabelText('Any day of the week')).toHaveValue('2026-01-12');
    expect(within(next).getByLabelText('Action point')).toHaveValue('Ask before telling');
    expect(within(next).getByLabelText('Skill worked on')).toHaveValue('S1');
    expect(within(next).getByText(/^Carried over from the week of 2026-01-05/)).toBeVisible();
    await user.clear(within(next).getByLabelText('Action point'));
    expect(within(next).queryByText(/^Carried over/)).not.toBeInTheDocument();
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
