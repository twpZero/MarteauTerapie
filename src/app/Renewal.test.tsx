import { screen, waitFor, within } from '@testing-library/react';
import { classroomDrafts as c, classroomOf } from '@/modules/classroom';
import { competencyDrafts, ecsfFramework, ecsfItemId, ecsfSkills } from '@/modules/competency';
import { groupDrafts } from '@/modules/groups';
import { identityOf } from '@/modules/identity';
import { currentMemberKey, keyringOf } from '@/modules/keyring';
import { tenancyOf } from '@/modules/tenancy';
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

describe('trainings to renew', () => {
  afterEach(() => vi.useRealTimers());

  it('reminds both sides, shows who is up to date and plans the session', async () => {
    const { user, runtime, tenant, tom, sara, sam } = await setup();
    vi.setSystemTime(at('17:30'));
    const sign = (learner: string, to: string, employer: string) =>
      runtime.dispatch(
        d.certify(tom, tenant, learner, {
          title: 'First aid',
          sessions: ['old'],
          from: to,
          to,
          minutes: 420,
          modality: 'inPerson',
          validYears: 1,
          employer,
          results: { skills: [{ id: pressure, title: 'Work under pressure' }], checks: [] },
        }),
      );
    await sign(sara, '2025-02-01', 'Globex');
    await sign(sam, '2025-12-01', 'Initech');

    visit('/');
    const item = await screen.findByText(/First aid: 1 person to train again, before/);
    expect(item).toHaveTextContent('February 1, 2026');
    visit('/certificates');
    await user.click(await screen.findByRole('link', { name: 'Who is up to date' }));
    const due = await screen.findByRole('region', { name: /To renew soon/ });
    expect(due).toHaveTextContent('Sara');
    expect(screen.getByRole('region', { name: /Valid|Up to date/ })).toHaveTextContent('Sam');
    await user.selectOptions(screen.getByLabelText('People'), 'Initech');
    expect(screen.queryByRole('region', { name: /To renew soon/ })).toBeNull();
    expect(screen.queryByRole('link', { name: /Plan the session/ })).toBeNull();
    await user.selectOptions(screen.getByLabelText('People'), 'Globex');
    await user.click(screen.getByRole('link', { name: 'Plan the session for 1 person' }));
    const form = await screen.findByRole('form', { name: 'Schedule a session' });
    expect(within(form).getByLabelText('Title')).toHaveValue('First aid');
    expect(form).toHaveTextContent('Sara');
    expect(form).toHaveTextContent('Work under pressure');
  });
});
