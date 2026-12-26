import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { classroomDrafts as c, classroomOf } from '@/modules/classroom';
import { groupDrafts } from '@/modules/groups';
import { currentMemberKey, keyringOf } from '@/modules/keyring';
import { tenancyOf } from '@/modules/tenancy';
import { identityOf } from '@/modules/identity';
import { acmeWith, startApp, switchTo } from './testing/journey';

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
    groupDrafts.create(tom, tenant, 'blue', 'Blue team'),
    ...learners.map((u) => groupDrafts.addMember(tom, tenant, 'blue', u)),
    c.schedule(tom, tenant, 's1', {
      title: 'Drill',
      groups: ['blue'],
      start: at('09:00').toISOString(),
      end: at('17:00').toISOString(),
      meeting: { kind: 'none' },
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

describe('session sign-in', () => {
  afterEach(() => vi.useRealTimers());

  it('learners sign with the code or on the trainer’s device, and the sheet follows', async () => {
    const { user, tenant, room, sara, sam } = await setup();
    vi.setSystemTime(at('09:02'));
    visit('/sessions/s1');
    await user.click(await screen.findByRole('link', { name: 'Sign-in' }));
    expect(await screen.findByRole('heading', { name: '0 of 2 signed' })).toBeInTheDocument();
    const code = (await screen.findByTestId('signin-code')).textContent!;
    expect(code).toMatch(/^\d{3} \d{3}$/);
    expect(screen.getByRole('img', { name: 'QR code to sign in' })).toBeInTheDocument();

    // Sara scans it, on a phone that shows another profile first
    visit(`/sign-in/${tenant}/s1?code=${code.replace(' ', '')}`);
    await user.click(await screen.findByRole('button', { name: 'Sign in as Sam' }));
    const card = await screen.findByRole('form', { name: 'Sign in' });
    expect(card).toHaveTextContent('I confirm I am here this morning.');
    expect(within(card).queryByLabelText('Code shown by the trainer')).not.toBeInTheDocument();

    // Sara types it instead: a mistake shows at once
    await switchTo(user, 'Sara');
    visit('/sessions/s1');
    const field = await screen.findByLabelText('Code shown by the trainer');
    const wrong = code.slice(0, 6) + ((Number(code[6]) + 1) % 10);
    await user.type(field, wrong);
    expect(screen.getByRole('alert')).toHaveTextContent('This code has a typing mistake.');
    expect(screen.getByRole('button', { name: 'I’m here' })).toBeDisabled();
    await user.clear(field);
    await user.type(field, code);
    await user.click(screen.getByRole('button', { name: 'I’m here' }));
    expect(await screen.findByText(/signed, waiting for the trainer’s device/)).toBeInTheDocument();
    expect(room().attendance.s1).toBeUndefined();

    // Tom's device confirms on its own, whatever page it shows
    await switchTo(user, 'Tom');
    await waitFor(() => expect(room().attendance.s1?.[sara]?.status).toBe('present'));
    visit('/sessions/s1/sign-in');
    expect(await screen.findByRole('heading', { name: '1 of 2 signed' })).toBeInTheDocument();

    // Sam has no phone
    await user.click(screen.getByRole('button', { name: 'Sign here: Sam' }));
    const pad = screen.getByRole('img', { name: 'Sign here with your finger' });
    fireEvent.pointerDown(pad, { clientX: 20, clientY: 60 });
    fireEvent.pointerMove(pad, { clientX: 80, clientY: 30 });
    fireEvent.pointerMove(pad, { clientX: 81, clientY: 30 });
    fireEvent.pointerUp(pad);
    fireEvent.pointerMove(pad, { clientX: 200, clientY: 90 });
    await user.click(screen.getByRole('button', { name: 'Sign' }));
    expect(await screen.findByRole('heading', { name: '2 of 2 signed' })).toBeInTheDocument();
    expect(Object.values(room().signatures.s1![sam]!)).toMatchObject([
      { how: 'hand', drawn: 'M20 60L80 30' },
    ]);

    // After the session, the afternoon is missing: Tom sees it before signing the sheet
    vi.setSystemTime(at('17:30'));
    visit('/sessions/s1/wrap-up');
    expect(await screen.findByText(/Attendance sheet: 2 to check/)).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Open the attendance sheet' }));
    expect(
      await screen.findByText('Sara is marked present but a signature is missing.'),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Collect the signatures' }));
    for (const name of ['Sara', 'Sam']) {
      await user.click(await screen.findByRole('button', { name: `Sign here: ${name}` }));
      await user.click(screen.getByText('Can’t sign with a finger?'));
      await user.type(screen.getByLabelText('Type your full name'), `${name} Full`);
      await user.click(screen.getByRole('button', { name: 'Sign' }));
    }
    await user.click(screen.getByRole('link', { name: 'Attendance sheet' }));
    const sheet = await screen.findByRole('article', { name: 'Attendance sheet' });
    expect(within(sheet).getByText('Sara Full')).toBeInTheDocument();
    expect(within(sheet).getByRole('img', { name: 'Signature of Sam' })).toBeInTheDocument();
    expect(within(sheet).getByRole('row', { name: /^Sara/ })).toHaveTextContent(
      /Signed with the code, 09:02/,
    );
    await user.click(screen.getByRole('button', { name: 'Sign the sheet as trainer' }));
    expect(
      await within(sheet).findByText(/^Signed electronically on January 7, 2026/),
    ).toBeVisible();
    visit('/sessions/s1/wrap-up');
    expect(await screen.findByText(/Attendance sheet: sign it as trainer/)).toHaveTextContent(
      'done',
    );
  });

  it('an old code waits for the trainer, who can accept it', async () => {
    const { user, runtime, tom, tenant, sara, room } = await setup();
    vi.setSystemTime(at('09:02'));
    await runtime.dispatch(c.openSignIn(tom, tenant, 's1', 'a'.repeat(43)));
    await switchTo(user, 'Sara');
    visit('/sessions/s1');
    await user.type(await screen.findByLabelText('Code shown by the trainer'), '000000');
    await user.click(screen.getByRole('button', { name: 'I’m here' }));
    await screen.findByText(/signed, waiting for the trainer’s device/);
    await switchTo(user, 'Tom');
    visit('/sessions/s1/sign-in');
    await user.click(await screen.findByRole('button', { name: 'Accept the signature of Sara' }));
    expect(await screen.findByRole('heading', { name: '1 of 2 signed' })).toBeInTheDocument();
    expect(Object.values(room().signatures.s1![sara]!)[0]!.how).toBe('vouched');
  });

  it('says what to do on a phone that doesn’t know the person', async () => {
    await startApp();
    visit('/sign-in/elsewhere/s1?code=123456');
    expect(await screen.findByText(/^Your profile isn’t on this phone/)).toBeInTheDocument();
  });

  it('keeps what is typed in the register while it is being saved', async () => {
    const { user, runtime, room, sam } = await setup();
    vi.setSystemTime(at('09:02'));
    visit('/sessions/s1');
    await user.selectOptions(await screen.findByLabelText('Attendance of Sara'), 'present');
    const dispatch = runtime.dispatch.bind(runtime);
    let release = () => {};
    vi.spyOn(runtime, 'dispatch').mockImplementationOnce(async (draft) => {
      await new Promise<void>((resolve) => (release = resolve));
      return dispatch(draft);
    });
    await user.click(screen.getByRole('button', { name: 'Save register' }));
    await user.selectOptions(screen.getByLabelText('Attendance of Sam'), 'late');
    release();
    await screen.findByText('Register saved');
    expect(screen.getByLabelText('Attendance of Sam')).toHaveValue('late');
    await user.click(screen.getByRole('button', { name: 'Save register' }));
    await waitFor(() => expect(room().attendance.s1![sam]!.status).toBe('late'));
  });
});
