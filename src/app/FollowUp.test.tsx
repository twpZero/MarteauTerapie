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

describe('session follow-up', () => {
  afterEach(() => vi.useRealTimers());

  it('plans a catch-up for who was absent, and notes who left', async () => {
    const { user, runtime, tenant, tom, sara, sam, room } = await setup();
    await runtime.dispatch(c.mark(tom, tenant, 's1', { learner: sara, status: 'present' }));
    await runtime.dispatch(c.mark(tom, tenant, 's1', { learner: sam, status: 'absent' }));
    vi.setSystemTime(at('17:30'));
    visit('/sessions/s1/wrap-up');
    await user.click(await screen.findByRole('link', { name: 'Plan a catch-up for 1 person' }));
    const form = await screen.findByRole('form', { name: 'Schedule a session' });
    expect(within(form).getByLabelText('Title')).toHaveValue('Catch-up: Drill');
    expect(within(form).getByLabelText('Sam')).toBeChecked();
    expect(within(form).queryByLabelText(/^Practice at work/)).not.toBeInTheDocument();
    await user.type(within(form).getByLabelText('Date'), '2026-01-09');
    await user.click(within(form).getByRole('button', { name: 'Schedule a session' }));
    expect(await screen.findByRole('link', { name: 'Completes Drill' })).toBeInTheDocument();
    expect(Object.values(room().sessions).at(-1)).toMatchObject({
      learners: [sam],
      groups: [],
      purpose: 'catchUp',
      follows: 's1',
      focus: [pressure],
    });

    await user.click(screen.getByRole('link', { name: 'Completes Drill' }));
    const follow = await screen.findByRole('region', { name: 'Follow-up' });
    expect(within(follow).getByRole('link', { name: /^catch-up on/ })).toBeInTheDocument();
    await user.click(within(follow).getByText('Someone left the training'));
    await user.selectOptions(within(follow).getByLabelText('Who'), 'Sara');
    await user.selectOptions(within(follow).getByLabelText('Reason'), 'Personal');
    await user.click(within(follow).getByRole('button', { name: 'Record the departure' }));
    const undo = await within(follow).findByRole('button', { name: 'Undo the departure of Sara' });

    // Her certificate says so, and keeps her hours
    visit('/certificates/new?session=s1');
    expect(
      within(await screen.findByRole('article', { name: 'Certificate of completion' })).getByText(
        /only the hours followed are counted/,
      ),
    ).toBeInTheDocument();
    expect(undo).not.toBeInTheDocument();
    expect(screen.getByText('left on January 7, 2026')).toBeInTheDocument();
    visit('/sessions/s1');
    await user.click(await screen.findByRole('button', { name: 'Undo the departure of Sara' }));
    await waitFor(() => expect(room().left.s1).toEqual({}));
  });

  it('plans practice at work with the session that looks back on it', async () => {
    const { user, room, sara } = await setup();
    visit('/sessions');
    await user.click(await screen.findByRole('button', { name: 'Schedule a session' }));
    const form = await screen.findByRole('form', { name: 'Schedule a session' });
    await user.type(within(form).getByLabelText('Title'), 'On call');
    await user.type(within(form).getByLabelText('Date'), '2026-02-02');
    await user.selectOptions(within(form).getByLabelText('Invite someone by name'), 'Sara');
    await user.click(within(form).getByLabelText(/^Practice at work/));
    const back = within(form).getByRole('group', { name: 'Looking back on the practice' });
    expect(within(back).getByLabelText('Date')).toHaveValue('2026-02-02');
    await user.click(within(form).getByRole('button', { name: 'Schedule a session' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'On call' })).toBeInTheDocument();
    const [practice, reflection] = Object.values(room().sessions).slice(-2);
    expect(practice).toMatchObject({ purpose: 'practice', learners: [sara] });
    expect(reflection).toMatchObject({
      title: 'Looking back: On call',
      purpose: 'reflection',
      follows: practice!.id,
      learners: [sara],
    });
  });
});
