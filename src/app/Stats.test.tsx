import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { InMemoryEventStore, type EventDraft } from '@/core';
import { accessDrafts } from '@/modules/access';
import { catalogDrafts as c, type QuizSpec } from '@/modules/catalog';
import { classroomDrafts as cl } from '@/modules/classroom';
import { groupDrafts } from '@/modules/groups';
import { identityOf } from '@/modules/identity';
import { tenancyOf } from '@/modules/tenancy';
import { App } from './App';
import { createRuntime } from './createRuntime';
import { memoryDevice } from './memoryDevice';
import { openPage } from './testing/journey';

type User = ReturnType<typeof userEvent.setup>;

async function createProfile(user: User, name: string) {
  await user.type(await screen.findByLabelText('Display name'), name);
  await user.click(screen.getByRole('button', { name: 'Create my profile' }));
  await screen.findByText(`Hello ${name}`);
}

async function join(user: User, name: string, token: string) {
  await user.selectOptions(screen.getByLabelText('Profile'), 'New profile…');
  await createProfile(user, name);
  await user.type(screen.getByLabelText('Invite code or link'), token);
  await user.click(screen.getByRole('button', { name: 'Join' }));
  await screen.findByTestId('my-roles');
}

const quiz: QuizSpec = {
  passScore: 1,
  questions: [
    {
      id: 'q1',
      prompt: 'HTTPS port?',
      choices: [
        { id: 'a', text: '443' },
        { id: 'b', text: '80' },
      ],
      correct: ['a'],
    },
  ],
};

describe('statistics journey', () => {
  it('shows a teacher their group and course, and a stats viewer the organisation', async () => {
    const device = memoryDevice();
    const runtime = createRuntime({
      store: new InMemoryEventStore(),
      signerFor: (id) => device.keys.get(id),
    });
    await runtime.start();
    window.location.hash = '#/';
    render(<App runtime={runtime} device={device} locale="en" />);
    const user = userEvent.setup();

    await createProfile(user, 'Tom');
    await user.type(screen.getByLabelText('Organisation name'), 'ACME');
    await user.click(screen.getByRole('button', { name: 'Create' }));
    await openPage(user, 'Organisation');
    const uses = await screen.findByLabelText('Number of uses');
    await user.clear(uses);
    await user.type(uses, '2');
    await user.click(screen.getByRole('button', { name: 'Create invite' }));
    const learners = (await screen.findByTestId('invite-token')).textContent!;
    await user.selectOptions(screen.getByLabelText('Role'), 'Stats viewer');
    await user.clear(uses);
    await user.type(uses, '1');
    await user.click(screen.getByRole('button', { name: 'Create invite' }));
    await waitFor(() => expect(screen.getByTestId('invite-token').textContent).not.toBe(learners));
    const viewer = screen.getByTestId('invite-token').textContent!;
    await join(user, 'Sara', learners);
    await join(user, 'Sam', learners);
    await join(user, 'Ana', viewer);
    expect(screen.getByTestId('my-roles')).toHaveTextContent('Stats viewer');
    expect(
      within(screen.getByRole('navigation', { name: 'Main' })).getByRole('link', { name: /Teach/ }),
    ).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Profile'), 'Tom');

    // What happened this term, recorded directly
    const users = identityOf(runtime.state).users;
    const id = (name: string) => Object.keys(users).find((u) => users[u]!.displayName === name)!;
    const [tom, sara, sam] = [id('Tom'), id('Sara'), id('Sam')];
    const tenant = Object.keys(tenancyOf(runtime.state).tenants)[0]!;
    const run = (d: EventDraft) => act(() => runtime.dispatch(d).then(() => undefined));
    await run(groupDrafts.create(tom, tenant, 'blue', 'Blue team'));
    await run(groupDrafts.addMember(tom, tenant, 'blue', sara));
    await run(groupDrafts.addMember(tom, tenant, 'blue', sam));
    await run(c.createCourse(tom, tenant, 'web', { title: 'Web basics' }));
    await run(c.createLesson(tom, tenant, 'web', 'l1', 'HTTP'));
    await run(
      c.createExercise(tom, tenant, 'l1', 'x1', { title: 'Ports', kind: 'quiz', spec: quiz }),
    );
    await run(c.publishCourse(tom, tenant, 'web'));
    await run(
      accessDrafts.grant(
        tom,
        tenant,
        { kind: 'course', id: 'web' },
        { to: { kind: 'group', id: 'blue' }, permission: 'view' },
      ),
    );
    await run(c.attempt(sara, tenant, 'x1', { answers: { q1: ['a'] } }));
    await run(c.completeLesson(sara, tenant, 'web', 'l1'));
    await run(c.attempt(sam, tenant, 'x1', { answers: { q1: ['b'] } }));
    await run(
      cl.schedule(tom, tenant, 's1', {
        title: 'Recon lab',
        groups: ['blue'],
        start: '2026-01-05T09:00:00.000Z',
        end: '2026-01-05T11:00:00.000Z',
        meeting: { kind: 'none' },
      }),
    );
    await run(cl.mark(tom, tenant, 's1', { learner: sara, status: 'present' }));
    await run(cl.mark(tom, tenant, 's1', { learner: sam, status: 'absent' }));

    // The teacher's overview
    await openPage(user, 'Statistics');
    expect(
      await screen.findByRole('heading', { name: 'Statistics', level: 1 }),
    ).toBeInTheDocument();
    const tiles = screen.getByLabelText('Key figures');
    expect(within(tiles).getByText('Learners').nextSibling).toHaveTextContent('2');
    expect(within(tiles).getByText('Attendance rate').nextSibling).toHaveTextContent('50%');
    expect(within(tiles).getByText('Completion').nextSibling).toHaveTextContent('50%');
    // What each teacher ran and wrote: one session of 2 h, one course, no lab
    const teachers = screen.getByRole('table', { name: 'Trainers' });
    const tomRow = within(within(teachers).getByRole('rowheader', { name: 'Tom' }).closest('tr')!);
    expect(tomRow.getAllByRole('cell').map((cell) => cell.textContent)).toEqual([
      '1',
      '2',
      '1',
      '0',
      '0',
      '0',
      expect.any(String),
    ]);

    // The group: who completed what, and each session
    await user.click(screen.getByRole('link', { name: 'Blue team' }));
    const matrix = await screen.findByRole('table', { name: 'Course completion' });
    const saraRow = within(matrix).getByRole('row', { name: /Sara/ });
    expect(saraRow).toHaveTextContent('Completed');
    expect(within(matrix).getByRole('row', { name: /Sam/ })).toHaveTextContent('0/1 lessons');
    expect(screen.getByRole('row', { name: /Recon lab/ })).toHaveTextContent('50%');

    // The course: where learners stop and how the quiz went
    await user.click(within(matrix).getByRole('link', { name: 'Web basics' }));
    expect(
      await screen.findByRole('heading', { name: 'Web basics', level: 1 }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('listitem', { name: /HTTP: Reached by 2, completed by 1/ }),
    ).toHaveTextContent('50%');
    const ports = within(screen.getByRole('row', { name: /Ports/ })).getAllByRole('cell');
    expect(ports.map((cell) => cell.textContent)).toEqual(['2', '50%', '1', '50%']);

    // A learner
    await user.click(screen.getByRole('link', { name: '← Statistics' }));
    await user.click(await screen.findByRole('link', { name: 'Blue team' }));
    await user.click(await screen.findByRole('link', { name: 'Sam' }));
    expect(await screen.findByRole('heading', { name: 'Sam', level: 1 })).toBeInTheDocument();
    expect(screen.getByRole('row', { name: /Recon lab/ })).toHaveTextContent('Absent');

    // Learners have no statistics page
    await user.selectOptions(screen.getByLabelText('Profile'), 'Sara');
    await waitFor(() =>
      expect(
        within(screen.getByRole('navigation', { name: 'Main' })).queryByRole('link', {
          name: /Teach/,
        }),
      ).not.toBeInTheDocument(),
    );
    expect(await screen.findByRole('heading', { name: '404' })).toBeInTheDocument();
  });
});
