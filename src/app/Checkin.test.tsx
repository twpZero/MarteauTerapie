import { screen, waitFor, within } from '@testing-library/react';
import { checkinDrafts } from '@/modules/checkin';
import { classroomDrafts as c, classroomOf } from '@/modules/classroom';
import { competencyDrafts, ecsfFramework, ecsfItemId, ecsfSkills } from '@/modules/competency';
import { groupDrafts } from '@/modules/groups';
import { identityOf } from '@/modules/identity';
import { currentMemberKey, keyringOf } from '@/modules/keyring';
import { tenancyOf } from '@/modules/tenancy';
import { timekeepingDrafts, timekeepingOf } from '@/modules/timekeeping';
import { acmeWith, startApp, switchTo } from './testing/journey';

const pressure = ecsfItemId('soft', 'Work under pressure');

const at = (time: string) => new Date(`2026-01-07T${time}:00`);

async function setup() {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(at('08:00'));
  const app = await startApp();
  const { user, runtime } = app;
  await acmeWith(user, ['Sara', 'Sam']);
  const [tenant, org] = Object.entries(tenancyOf(runtime.state).tenants)[0]!;
  const tom = Object.values(org.members).find((m) => m.roles.includes('owner'))!.userId;
  const learners = Object.keys(org.members).filter((u) => u !== tom);
  for (const draft of [
    competencyDrafts.importFramework(tom, tenant, ecsfFramework),
    competencyDrafts.importFramework(tom, tenant, ecsfSkills),
    groupDrafts.create(tom, tenant, 'blue', 'Blue team'),
    ...learners.map((u) => groupDrafts.addMember(tom, tenant, 'blue', u)),
    c.schedule(tom, tenant, 's1', {
      title: 'Drill',
      groups: ['blue'],
      start: at('09:00').toISOString(),
      end: at('17:00').toISOString(),
      meeting: { kind: 'none' },
      focus: [pressure],
    }),
  ])
    await runtime.dispatch(draft);
  const named = (name: string) =>
    learners.find((u) => identityOf(runtime.state).users[u]?.displayName === name)!;
  // Learners' devices make themselves known when opened
  for (const name of ['Sara', 'Sam']) {
    await switchTo(user, name);
    await waitFor(() =>
      expect(Object.values(keyringOf(runtime.state, tenant).boxes)).toContain(named(name)),
    );
  }
  await switchTo(user, 'Tom');
  // Tom's device hands each learner the key their records are sealed with
  await waitFor(() =>
    learners.forEach((u) => expect(currentMemberKey(runtime.state, tenant, u)).toBeTruthy()),
  );
  const room = () => classroomOf(runtime.state, tenant);
  return { ...app, tenant, tom, room, sara: named('Sara'), sam: named('Sam') };
}
const visit = (path: string) => {
  window.location.hash = `#${path}`;
};

describe('session check-in', () => {
  afterEach(() => vi.useRealTimers());

  it('a learner places themselves and gives an opinion; the trainer and attestation follow', async () => {
    const { user, runtime, tenant, tom, sara, sam, room } = await setup();
    vi.setSystemTime(at('09:02'));
    await switchTo(user, 'Sara');
    visit('/sessions/s1');
    const before = await screen.findByRole('form', { name: 'Where I stand' });
    const skill = within(before).getByRole('group', { name: 'Work under pressure' });
    expect(within(before).getByRole('button', { name: 'Send my answers' })).toBeDisabled();
    await user.click(within(skill).getByLabelText('Discovering'));
    await user.click(within(before).getByRole('button', { name: 'Send my answers' }));
    expect(await screen.findByText('Thank you, your answers are saved.')).toBeInTheDocument();

    // At the end, the home page asks for one minute
    vi.setSystemTime(at('17:01'));
    visit('/');
    await user.click(await screen.findByRole('link', { name: /How was Drill\? One minute/ }));
    const after = await screen.findByRole('form', { name: 'Where I stand now' });
    await user.click(within(after).getByLabelText('Proficient'));
    const useful = within(after).getByRole('group', { name: 'I will use this at work' });
    await user.click(within(useful).getByLabelText('5'));
    await user.type(within(after).getByLabelText('What should change? (optional)'), 'More labs');
    await user.click(within(after).getByRole('button', { name: 'Send my answers' }));
    expect(await screen.findByText('Thank you, your answers are saved.')).toBeInTheDocument();

    await switchTo(user, 'Tom');
    await runtime.dispatch(
      checkinDrafts.opinion(sam, tenant, 's1', { when: 'end', scores: { useful: 4 } }),
    );
    for (const learner of [sara, sam])
      await runtime.dispatch(c.mark(tom, tenant, 's1', { learner, status: 'present' }));
    expect(Object.keys(room().attendance.s1!)).toHaveLength(2);
    visit('/sessions/s1/wrap-up');
    await screen.findByRole('heading', { level: 1, name: 'Wrap up: Drill' });
    const says = await screen.findByRole('region', { name: 'What learners say' });
    expect(within(says).getByRole('row', { name: /^Sara/ })).toHaveTextContent(
      'SaraWork under pressureDiscoveringProficient—',
    );
    expect(within(says).getByText('Averages show from 3 answers.')).toBeInTheDocument();
    expect(within(says).getByText('More labs')).toHaveTextContent('More labs — Sara');

    // The attestation shows the progress, unless the person signing leaves it out
    await runtime.dispatch(
      timekeepingDrafts.provider(tom, tenant, {
        name: 'ACME',
        city: 'Lyon',
        signatory: 'Tom',
        signatoryRole: 'Director',
      }),
    );
    await user.click(screen.getByRole('link', { name: 'Prepare certificates' }));
    await user.click(await screen.findByRole('checkbox', { name: 'Sam' }));
    const row = () =>
      within(screen.getByRole('article', { name: 'End-of-training attestation' })).getByRole(
        'row',
        { name: /Work under pressure/ },
      );
    await waitFor(() => expect(row()).toHaveTextContent('Discovering → Proficient'));
    await user.click(screen.getByText('More settings'));
    const keep = screen.getByLabelText(/^Show how each person sees their progress/);
    await user.click(keep);
    expect(row()).not.toHaveTextContent('→');
    await user.click(keep);
    await user.click(screen.getByRole('button', { name: /^Sign the/ }));
    await waitFor(() =>
      expect(
        Object.values(timekeepingOf(runtime.state, tenant).certificates).at(-1)?.results?.skills,
      ).toEqual([
        {
          id: pressure,
          title: 'Work under pressure',
          self: { before: 1, after: 3 },
        },
      ]),
    );
  });
});
