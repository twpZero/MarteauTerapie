import { screen, within } from '@testing-library/react';
import { classroomDrafts as c, classroomOf, type RubricInput } from '@/modules/classroom';
import { competencyDrafts as k, ecsfFramework, ecsfItemId, ecsfSkills } from '@/modules/competency';
import { groupDrafts } from '@/modules/groups';
import { tenancyOf } from '@/modules/tenancy';
import { cyberTrainers, trainersDrafts as tr, trainersOf } from '@/modules/trainers';
import { acmeWith, startApp } from './testing/journey';

const local = (day: string, time: string) => new Date(`${day}T${time}:00`);

const rubric: RubricInput = {
  title: 'Debrief',
  criteria: [
    {
      id: 'calm',
      title: 'Stays calm',
      weight: 1,
      levels: [
        { id: 'no', label: 'No', points: 0 },
        { id: 'yes', label: 'Yes', points: 1 },
      ],
    },
  ],
};

describe('session wrap-up', () => {
  afterEach(() => vi.useRealTimers());

  it('gathers the register, ratings, evaluations and the logbook on one screen', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(local('2026-01-07', '08:00'));
    const { user, runtime } = await startApp();
    await acmeWith(user, ['Sara', 'Sam']);
    const [tenant, org] = Object.entries(tenancyOf(runtime.state).tenants)[0]!;
    const members = Object.values(org.members);
    const tom = members.find((m) => m.roles.includes('owner'))!.userId;
    const learners = members.filter((m) => m.userId !== tom).map((m) => m.userId);
    const pressure = ecsfItemId('soft', 'Work under pressure');
    for (const draft of [
      k.importFramework(tom, tenant, ecsfFramework),
      k.importFramework(tom, tenant, ecsfSkills),
      tr.importFramework(tom, tenant, cyberTrainers),
      tr.enrol(tom, tenant, tom, []),
      groupDrafts.create(tom, tenant, 'blue', 'Blue team'),
      ...learners.map((u) => groupDrafts.addMember(tom, tenant, 'blue', u)),
      c.saveRubric(tom, tenant, 'r1', rubric),
      c.schedule(tom, tenant, 's1', {
        title: 'Drill',
        groups: ['blue'],
        start: local('2026-01-07', '09:00').toISOString(),
        end: local('2026-01-07', '11:00').toISOString(),
        meeting: { kind: 'none' },
        rubric: 'r1',
        focus: [pressure],
      }),
    ]) {
      await runtime.dispatch(draft);
    }

    // After the session, the inbox leads to the wrap-up
    vi.setSystemTime(local('2026-01-07', '12:00'));
    await user.click(screen.getByRole('link', { name: 'Courses' }));
    await user.click(screen.getByRole('link', { name: 'Home' }));
    const inbox = await screen.findByRole('region', { name: /^Needs you/ });
    await user.click(
      within(inbox).getByRole('link', { name: 'Wrap up: Register of Drill: 0 of 2 marked' }),
    );
    expect(await screen.findByRole('heading', { level: 1, name: 'Wrap up: Drill' })).toBeVisible();
    const steps = screen.getByRole('list', { name: 'To finish' });
    expect(
      within(steps)
        .getAllByRole('listitem')
        .map((li) => li.textContent),
    ).toEqual([
      '○ Register: 0 of 2 marked · to do',
      '○ Ratings: 0 of 0 learners present rated · to do',
      '○ Evaluations: 0 of 0 learners present evaluated · to do',
      "○ Logbook: what you'll change next time · to do",
    ]);
    expect(screen.getByRole('status', { name: '' })).toHaveTextContent('4 things left to finish.');

    // One learner by hand, the other with the button
    const sam = screen.getByRole('group', { name: 'Attendance of Sam' });
    await user.click(within(sam).getByRole('button', { name: 'Absent' }));
    await user.click(
      await screen.findByRole('button', { name: 'Mark the 1 learner left present' }),
    );
    expect(await screen.findByText('Everyone is marked.')).toBeInTheDocument();
    expect(within(steps).getAllByRole('listitem')[0]).toHaveTextContent(
      '✓ Register: 2 of 2 marked · done',
    );

    // Ratings and evaluations only for who was there
    const ratings = screen.getByRole('region', { name: "Ratings of the session's focus" });
    expect(within(ratings).getByRole('columnheader', { name: 'Sara' })).toBeInTheDocument();
    expect(within(ratings).queryByRole('columnheader', { name: 'Sam' })).not.toBeInTheDocument();
    await user.selectOptions(
      within(ratings).getByLabelText('Rate everyone on Work under pressure'),
      '3',
    );
    await user.click(within(ratings).getByRole('button', { name: 'Save 1 rating' }));
    expect(await within(steps).findByText(/Ratings: 1 of 1 learners present rated/)).toBeVisible();
    const present = learners.find(
      (u) => classroomOf(runtime.state, tenant).attendance.s1?.[u]?.status === 'present',
    )!;
    await runtime.dispatch(
      c.evaluate(tom, tenant, 'e1', {
        learner: present,
        rubric: 'r1',
        session: 's1',
        scores: { calm: 'yes' },
      }),
    );
    expect(
      await within(steps).findByText(/Evaluations: 1 of 1 learners present evaluated/),
    ).toBeVisible();

    // The action point goes to the logbook, where the session's hours count on their own
    const logbook = screen.getByRole('form', { name: 'Action point for the logbook' });
    expect(logbook).toHaveTextContent(
      "Adds an entry dated 2026-01-07 to your logbook. The session's 2 h count on their own.",
    );
    await user.type(within(logbook).getByLabelText('Action point'), 'Give the timer to a learner');
    await user.selectOptions(within(logbook).getByLabelText('Skill worked on'), 'S1');
    await user.click(within(logbook).getByRole('button', { name: 'Save the action point' }));
    expect(await screen.findByText(/^In your logbook since 2026-01-07:/)).toHaveTextContent(
      'Give the timer to a learner',
    );
    expect(screen.getByText('All wrapped up. Thank you!')).toBeInTheDocument();
    expect(trainersOf(runtime.state, tenant).trainers[tom]!.flights).toMatchObject([
      {
        date: '2026-01-07',
        teaching: 0,
        deliberate: 0,
        session: 's1',
        skill: 'S1',
        actionPoint: 'Give the timer to a learner',
      },
    ]);
  });
});
