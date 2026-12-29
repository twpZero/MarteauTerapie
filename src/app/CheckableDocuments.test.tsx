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

describe('checkable documents', () => {
  afterEach(() => vi.useRealTimers());

  it('prints a code anyone can check, and refuses a changed link', async () => {
    const { user, runtime, tenant, tom, sara } = await setup();
    vi.setSystemTime(at('17:30'));
    const signed = await runtime.dispatch(
      d.certify(tom, tenant, sara, {
        title: 'Incident drill',
        sessions: ['s1'],
        from: '2026-01-07',
        to: '2026-01-07',
        minutes: 420,
        modality: 'inPerson',
        certification: 'RS5801',
        learnerName: 'Sara Diallo',
        results: { skills: [], checks: [] },
      }),
    );
    visit(`/certificates/${signed.id}`);
    const attestation = await screen.findByRole('article', { name: /attestation/i });
    expect(attestation).toHaveTextContent('Prepares forRS5801');
    expect(screen.queryByRole('img', { name: 'Code to check this document' })).toBeNull();
    // One click, and certificates signed before get their code too
    await user.click(screen.getByRole('button', { name: 'Add the code to certificates' }));
    const links = await screen.findAllByRole('link', { name: 'Check it now' }, { timeout: 5000 });
    expect(links).toHaveLength(2);
    expect(screen.getAllByRole('img', { name: 'Code to check this document' })).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Download as Open Badges' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add the code to certificates' })).toBeNull();

    const link = links[0]!.getAttribute('href')!.split('#')[1]!;
    visit(link);
    const result = await screen.findByTestId('document-result');
    await waitFor(() => expect(result).toHaveTextContent('Sara Diallo'));
    expect(result).toHaveTextContent('Incident drill');
    expect(result).toHaveTextContent('7 hours');
    expect(result).toHaveTextContent(/fingerprint([0-9A-F]{4} ?){8}/);
    expect(within(result).getByRole('link', { name: 'RS5801' })).toBeInTheDocument();
    visit(link.replace('?d=eyJ', '?d=eyK'));
    expect(await screen.findByText(/doesn’t match any signature/)).toBeInTheDocument();

    // The code is proposed again the next time
    visit('/certificates/new?session=s1&title=Incident%20drill');
    expect(await screen.findByLabelText(/Certification it prepares for/)).toHaveValue('RS5801');
  });
});
