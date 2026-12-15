import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from './App';
import { createRuntime } from './createRuntime';
import { memoryDevice } from './memoryDevice';

async function renderApp() {
  const device = memoryDevice();
  const runtime = createRuntime({ signerFor: (id) => device.keys.get(id) });
  await runtime.start();
  window.location.hash = '#/';
  render(<App runtime={runtime} device={device} locale="en" />);
  return { runtime, device, user: userEvent.setup() };
}

async function createProfile(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.type(await screen.findByLabelText('Display name'), name);
  await user.click(screen.getByRole('button', { name: 'Create my profile' }));
  await screen.findByText(`Hello ${name}`);
}

describe('app', () => {
  it('takes a teacher from profile creation to running a group', async () => {
    const { user, runtime } = await renderApp();
    expect(screen.queryByRole('navigation')).not.toBeInTheDocument();

    await createProfile(user, 'Olga');
    await user.type(screen.getByLabelText('Organisation name'), 'ACME Academy');
    await user.click(screen.getByRole('button', { name: 'Create' }));
    expect(await screen.findByTestId('my-roles')).toHaveTextContent(
      'Your roles in ACME Academy: Owner',
    );

    // Invite a teacher
    await user.click(screen.getByRole('link', { name: 'Organisation' }));
    const inviteForm = await screen.findByRole('form', { name: 'New invite' });
    await user.selectOptions(within(inviteForm).getByLabelText('Role'), 'teacher');
    await user.click(within(inviteForm).getByRole('button', { name: 'Create invite' }));
    const token = (await screen.findByTestId('invite-token')).textContent!;

    // A second person on the same device joins with it
    await user.selectOptions(screen.getByLabelText('Profile'), 'New profile…');
    await createProfile(user, 'Tom');
    await user.type(screen.getByLabelText('Invite code or link'), token);
    await user.click(screen.getByRole('button', { name: 'Join' }));
    expect(await screen.findByTestId('my-roles')).toHaveTextContent('Teacher');

    // Tom creates a group and adds himself... and Olga
    await user.click(screen.getByRole('link', { name: 'Groups' }));
    const groupForm = await screen.findByRole('form', { name: 'Create group' });
    await user.type(within(groupForm).getByLabelText('Name'), 'Blue team');
    await user.click(within(groupForm).getByRole('button', { name: 'Create group' }));
    const card = await screen.findByRole('article', { name: 'Blue team' });
    await user.selectOptions(within(card).getByLabelText('Add member'), 'Olga');
    await user.click(within(card).getByRole('button', { name: 'Add' }));
    await waitFor(() => expect(within(card).getByText('2 members')).toBeInTheDocument());

    // Every step was recorded and signed
    await user.click(screen.getByRole('link', { name: 'Activity log' }));
    await screen.findByRole('heading', { name: 'Activity log' });
    const types = runtime.log().map((e) => e.event.type);
    expect(types).toEqual(
      expect.arrayContaining([
        'identity.user.registered',
        'tenancy.tenant.created',
        'tenancy.invite.created',
        'tenancy.member.joined',
        'groups.group.created',
        'groups.member.added',
      ]),
    );
    expect(runtime.log().every((e) => e.status === 'applied' && e.event.sig)).toBe(true);
    fireEvent.change(screen.getByRole('slider'), { target: { value: '0' } });
    expect(screen.getByTestId('state-snapshot')).toHaveTextContent('"users": {}');
  });

  it('lets an owner manage roles and refuses bad invite codes', async () => {
    const { user } = await renderApp();
    await createProfile(user, 'Olga');
    await user.type(screen.getByLabelText('Invite code or link'), 'nope');
    await user.click(screen.getByRole('button', { name: 'Join' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('This invite code is not valid.');
    await user.clear(screen.getByLabelText('Invite code or link'));
    await user.type(screen.getByLabelText('Invite code or link'), 'org-x.inv-unknown-code');
    await user.click(screen.getByRole('button', { name: 'Join' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('This invite code is not valid.');

    await user.type(screen.getByLabelText('Organisation name'), 'ACME');
    await user.click(screen.getByRole('button', { name: 'Create' }));
    await user.click(await screen.findByRole('link', { name: 'Organisation' }));
    const roles = await screen.findByRole('group', { name: 'Roles of Olga' });
    await user.click(within(roles).getByLabelText('Teacher'));
    await waitFor(() => expect(within(roles).getByLabelText('Teacher')).toBeChecked());
    // last owner cannot drop the owner role
    await user.click(within(roles).getByLabelText('Owner'));
    expect(await screen.findByRole('alert')).toHaveTextContent('Not allowed');
    expect(within(roles).getByLabelText('Owner')).toBeChecked();
  });

  it('switches language', async () => {
    const { user } = await renderApp();
    await user.selectOptions(screen.getByLabelText('Language'), 'fr');
    expect(await screen.findByRole('heading', { name: 'Bienvenue' })).toBeInTheDocument();
  });
});
