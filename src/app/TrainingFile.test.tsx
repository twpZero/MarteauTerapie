import { screen, waitFor, within } from '@testing-library/react';
import { classroomDrafts as c, classroomOf } from '@/modules/classroom';
import { competencyDrafts, ecsfFramework, ecsfItemId, ecsfSkills } from '@/modules/competency';
import { groupDrafts } from '@/modules/groups';
import { identityOf } from '@/modules/identity';
import { currentMemberKey, keyringOf } from '@/modules/keyring';
import { tenancyOf } from '@/modules/tenancy';
import { checkinDrafts } from '@/modules/checkin';
import { timekeepingDrafts as d } from '@/modules/timekeeping';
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

describe('training file', () => {
  afterEach(() => vi.useRealTimers());

  it('shows what is there and missing, and gives an employer only their people', async () => {
    const { user, runtime, tenant, tom, sara, sam } = await setup();
    const run = (draft: Parameters<typeof runtime.dispatch>[0]) => runtime.dispatch(draft);
    await run(
      checkinDrafts.place(sara, tenant, 's1', { moment: 'before', ratings: { [pressure]: 1 } }),
    );
    vi.setSystemTime(at('17:30'));
    for (const learner of [sara, sam])
      await run(c.mark(tom, tenant, 's1', { learner, status: 'present' }));
    await run(
      c.signByHand(tom, tenant, 's1', { learner: sara, half: `2026-01-07-am`, typed: 'S.' }),
    );
    visit('/sessions/s1/wrap-up');
    await user.click(await screen.findByRole('link', { name: 'Training file' }));
    const file = await screen.findByRole('article', { name: 'Training file' });
    const line = (name: string) => within(file).getByText(name).closest('li')!;
    expect(line('Skills aimed at')).toHaveTextContent('complete · Qualiopi 5');
    expect(line('Where each person stood at the start')).toHaveTextContent(
      '1 of 2 · Qualiopi 8Missing: Sam',
    );
    expect(line('Attendance register')).toHaveTextContent('complete');
    expect(line('Attendance register')).not.toHaveTextContent('Qualiopi');
    expect(line('Online courses followed')).toHaveTextContent('nothing expected');
    expect(within(file).getByRole('link', { name: 'Complete: Skills assessed' })).toHaveAttribute(
      'href',
      '#/sessions/s1/wrap-up',
    );
    const sheet = screen.getByRole('article', { name: 'Attendance sheet' });
    expect(sheet).toHaveTextContent('Register: Present');

    // Signed for two employers
    const sign = (learner: string, employer: string) =>
      run(
        d.certify(tom, tenant, learner, {
          title: 'Drill',
          sessions: ['s1'],
          courses: [],
          from: '2026-01-07',
          to: '2026-01-07',
          minutes: 480,
          modality: 'inPerson',
          batch: 'b1',
          employer,
        }),
      );
    await sign(sara, 'Globex');
    await sign(sam, 'Initech');
    await waitFor(() => expect(line('Certificates signed')).toHaveTextContent('complete'));
    visit('/certificates');
    await user.click(await screen.findByText(/2 people/));
    await user.click(screen.getByRole('link', { name: 'File for Globex' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: 'File for Globex' }),
    ).toBeInTheDocument();
    const main = screen.getByRole('main');
    expect(within(main).getAllByRole('article')).toHaveLength(2);
    expect(main).toHaveTextContent('Sara');
    expect(main).not.toHaveTextContent('Sam');
    expect(main).not.toHaveTextContent('Initech');
    expect(main).not.toHaveTextContent('Work under pressure');
    visit(`/certificates/employer?of=nope&employer=Globex`);
    expect(await screen.findByRole('heading', { name: '404' })).toBeInTheDocument();
  });
});
