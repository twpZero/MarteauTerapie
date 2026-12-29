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

describe('yearly report', () => {
  afterEach(() => vi.useRealTimers());

  it('asks once for what sessions do not say, then gives frames that add up', async () => {
    const { user, runtime, tenant, tom, sara, sam } = await setup();
    vi.setSystemTime(at('17:30'));
    for (const learner of [sara, sam])
      await runtime.dispatch(c.mark(tom, tenant, 's1', { learner, status: 'present' }));
    await runtime.dispatch(
      d.certify(tom, tenant, sara, {
        title: 'Incident drill',
        sessions: ['s1'],
        from: '2026-01-07',
        to: '2026-01-07',
        minutes: 480,
        modality: 'inPerson',
      }),
    );
    visit('/certificates');
    await user.click(await screen.findByRole('link', { name: 'Yearly report' }));
    expect(await screen.findByText(/No session or certificate/)).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Accounting year'), '2026');
    expect(await screen.findByText(/must each reach 2 trainees/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Apply to the 2 left' }));
    // One trainer and one training
    for (let left = 2; left > 0; left--) {
      await waitFor(() =>
        expect(screen.getAllByRole('button', { name: 'Apply to the one left' })).toHaveLength(left),
      );
      await user.click(screen.getAllByRole('button', { name: 'Apply to the one left' })[0]!);
    }
    expect(await screen.findByText(/give the same totals/)).toHaveTextContent('2 trainees');
    const f4 = screen.getByRole('table', { name: 'F-4. Specialities' });
    expect(within(f4).getByRole('row', { name: /^326 Informatique/ })).toHaveTextContent('2');
    const f1 = screen.getByRole('table', { name: 'F-1. Trainees by status' });
    await user.selectOptions(screen.getByLabelText(/^Sam/), 'jobseeker');
    await waitFor(() =>
      expect(within(f1).getByRole('row', { name: /looking for a job/ })).toHaveTextContent(/18$/),
    );
    await user.selectOptions(screen.getByLabelText('Aim'), 'rncp');
    expect(await screen.findByText(/must each reach|give the same totals/)).toBeInTheDocument();
    await user.selectOptions(await screen.findByLabelText('Level'), '5');
    const f3 = screen.getByRole('table', { name: 'F-3. What trainings aim at' });
    expect(await within(f3).findByRole('row', { name: /Level 5/ })).toHaveTextContent('2');
    const list = screen.getByRole('region', { name: 'List of trainees' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
    expect(list).toHaveTextContent('no certificate yet');
  });
});
