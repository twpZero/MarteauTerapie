import { screen, waitFor, within } from '@testing-library/react';
import { classroomDrafts as c, classroomOf } from '@/modules/classroom';
import { competencyDrafts, ecsfFramework, ecsfItemId, ecsfSkills } from '@/modules/competency';
import { groupDrafts } from '@/modules/groups';
import { identityOf } from '@/modules/identity';
import { currentMemberKey, keyringOf } from '@/modules/keyring';
import { tenancyOf } from '@/modules/tenancy';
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

describe('before a training', () => {
  afterEach(() => vi.useRealTimers());

  it('gives everyone their dates, place and contact, to print, copy or add to a calendar', async () => {
    const { user, runtime, tenant, tom, sam } = await setup();
    await runtime.dispatch(
      c.schedule(tom, tenant, 's2', {
        title: 'Second day',
        groups: ['blue'],
        start: '2026-01-08T09:00:00.000Z',
        end: '2026-01-08T12:00:00.000Z',
        location: 'Room 4',
        meeting: { kind: 'jitsi', room: 'abc' },
      }),
    );
    // Sam's one-to-one is nobody else's business
    await runtime.dispatch(
      c.schedule(tom, tenant, 's3', {
        title: 'Talk with Sam',
        groups: [],
        learners: [sam],
        start: '2026-01-08T14:00:00.000Z',
        end: '2026-01-08T14:30:00.000Z',
        location: 'Office',
        meeting: { kind: 'none' },
        purpose: 'oneToOne',
        follows: 's1',
      }),
    );
    visit('/sessions/s1');
    await user.click(
      await screen.findByRole('link', { name: 'Programme and joining instructions' }),
    );
    expect(await screen.findByText(/No place or link yet/)).toHaveTextContent('Drill');
    expect(screen.getByText(/No place or link yet/)).not.toHaveTextContent('Second day');
    await user.type(screen.getByLabelText(/Disability contact/), 'Jane, jane@acme.test');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    const sheet = (name: string) =>
      screen.getByRole('article', { name: `Joining instructions for ${name}` });
    await waitFor(() => expect(sheet('Sara')).toHaveTextContent('Contact Jane, jane@acme.test'));
    expect(sheet('Sara')).toHaveTextContent('Room 4');
    expect(within(sheet('Sara')).getByRole('link')).toHaveAttribute(
      'href',
      'https://meet.jit.si/abc',
    );
    expect(sheet('Sara')).not.toHaveTextContent('Talk with Sam');
    expect(sheet('Sam')).toHaveTextContent('Talk with Sam');
    const programme = screen.getByRole('article', { name: 'Programme' });
    expect(programme).toHaveTextContent('Work under pressure');
    expect(programme).toHaveTextContent('11 h 00 in sessions');
    expect(programme).not.toHaveTextContent('Talk with Sam');

    // The text for an email names nobody and leaves private dates out
    await user.click(screen.getByRole('button', { name: 'Copy the text' }));
    expect(await screen.findByText('Copied. Paste it into your email.')).toBeInTheDocument();
    const text = await navigator.clipboard.readText();
    expect(text).toContain('Room 4 · https://meet.jit.si/abc');
    expect(text).toContain('jane@acme.test');
    expect(text).not.toMatch(/Sara|Sam/);

    let file: Blob | undefined;
    URL.createObjectURL = (blob: Blob) => ((file = blob), 'blob:x');
    URL.revokeObjectURL = () => {};
    await user.selectOptions(screen.getByLabelText('For'), 'Sam');
    expect(screen.queryByRole('article', { name: /for Sara/ })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Calendar file' }));
    expect(file!.type).toContain('text/calendar');
    expect((await file!.text()).match(/BEGIN:VEVENT/g)).toHaveLength(3);

    // A learner finds their own, and only their own
    await switchTo(user, 'Sara');
    visit('/sessions/s1');
    await user.click(await screen.findByRole('link', { name: /My joining instructions/ }));
    expect(await screen.findByRole('article', { name: /for Sara/ })).toBeInTheDocument();
    expect(screen.queryByRole('article', { name: /for Sam/ })).not.toBeInTheDocument();
    expect(screen.queryByText('Talk with Sam')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Copy the text' })).not.toBeInTheDocument();
  });
});
