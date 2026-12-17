import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { requestFor } from '@/modules/credentials';
import { identityOf } from '@/modules/identity';
import { recognitionDrafts as r } from '@/modules/recognition';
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

describe('badge credentials', () => {
  it('signs an Open Badges credential on the issuer device and checks it', async () => {
    const device = memoryDevice();
    const runtime = createRuntime({ signerFor: (id) => device.keys.get(id) });
    await runtime.start();
    window.location.hash = '#/';
    render(<App runtime={runtime} device={device} locale="en" />);
    const user = userEvent.setup();
    const idOf = (name: string) =>
      Object.values(identityOf(runtime.state).users).find((u) => u.displayName === name)!.id;

    await createProfile(user, 'Tom');
    await user.type(screen.getByLabelText('Organisation name'), 'ACME');
    await user.click(screen.getByRole('button', { name: 'Create' }));
    await openPage(user, 'Organisation');
    await user.click(await screen.findByRole('button', { name: 'Create invite' }));
    const token = (await screen.findByTestId('invite-token')).textContent!;
    await user.selectOptions(screen.getByLabelText('Profile'), 'New profile…');
    await createProfile(user, 'Sara');
    await user.type(screen.getByLabelText('Invite code or link'), token);
    await user.click(screen.getByRole('button', { name: 'Join' }));
    await screen.findByTestId('my-roles');

    const org = Object.keys(tenancyOf(runtime.state).tenants)[0]!;
    const [tom, sara] = [idOf('Tom'), idOf('Sara')];
    await runtime.dispatch(
      r.saveBadge(tom, org, 'recon', {
        name: 'Recon ready',
        description: 'Maps a network quietly.',
        icon: '🛰',
        color: '#1a7f5a',
        audience: 'everyone',
      }),
    );
    await runtime.dispatch(r.award(tom, org, 'recon', sara));

    // Sara holds the badge, but the organisation does not issue credentials yet
    window.location.hash = '#/badges/recon';
    expect(
      await screen.findByText('Your organisation does not issue credentials yet.'),
    ).toBeInTheDocument();

    // Tom makes this device the issuer
    await user.selectOptions(screen.getByLabelText('Profile'), 'Tom');
    await openPage(user, 'Integrations');
    await user.click(
      await screen.findByRole('button', { name: 'Issue credentials from this device' }),
    );
    expect(await screen.findByTestId('issuer-did')).toHaveTextContent(/^did:key:z6Mk/);
    expect(await screen.findByText(/^The issuer key is on this device/)).toHaveAttribute(
      'role',
      'status',
    );

    // Sara asks for her credential; it waits for someone who can sign
    await user.selectOptions(screen.getByLabelText('Profile'), 'Sara');
    window.location.hash = '#/badges/recon';
    // In her full name, with her email hashed on this device
    const name = await screen.findByLabelText('Your name, as it should appear');
    expect(name).toHaveValue('Sara');
    await user.clear(name);
    await user.type(name, 'Sara Martin');
    await user.type(screen.getByLabelText('Email (optional)'), 'Sara@Example.org');
    await user.click(screen.getByRole('button', { name: 'Get the credential' }));
    expect(await screen.findByTestId('credential-pending')).toBeInTheDocument();
    const asked = requestFor(runtime.state, org, sara, 'recon')!;
    expect(asked.recipient?.name).toBe('Sara Martin');
    expect(asked.recipient?.email?.hash).toMatch(/^sha256\$[0-9a-f]{64}$/);
    expect(JSON.stringify(runtime.state.get('credentials'))).not.toMatch(/example\.org/i);
    expect(
      within(screen.getByRole('navigation', { name: 'Main' })).queryByRole('link', {
        name: /Manage/,
      }),
    ).not.toBeInTheDocument();

    // Back on Tom's profile, the device signs it in the background
    await user.selectOptions(screen.getByLabelText('Profile'), 'Tom');
    await waitFor(
      () => expect(requestFor(runtime.state, org, sara, 'recon')?.issued).toBeTruthy(),
      {
        timeout: 5000,
      },
    );
    await user.selectOptions(screen.getByLabelText('Profile'), 'Sara');
    window.location.hash = '#/badges/recon';
    expect(await screen.findByText('Signature verified', {}, { timeout: 5000 })).toHaveAttribute(
      'data-testid',
      'credential-status',
    );
    expect(screen.getByRole('button', { name: 'Download credential' })).toBeInTheDocument();

    // Anyone can check it; a changed one fails
    const credential = requestFor(runtime.state, org, sara, 'recon')!.issued!.credential;
    await user.click(screen.getByRole('link', { name: 'Check a credential' }));
    const paste = await screen.findByLabelText('Or paste it');
    await user.click(paste);
    await user.paste(JSON.stringify(credential));
    await user.click(screen.getByRole('button', { name: 'Check' }));
    const result = await screen.findByTestId('verify-result', {}, { timeout: 5000 });
    expect(result).toHaveTextContent('Valid signature');
    expect(result).toHaveTextContent('Recon ready');
    expect(result).toHaveTextContent('ACME');
    expect(result).toHaveTextContent('Sara Martin');
    expect(result).toHaveTextContent('with a hashed email address');

    await user.clear(paste);
    await user.click(paste);
    await user.paste(JSON.stringify({ ...credential, name: 'Something else' }));
    await user.click(screen.getByRole('button', { name: 'Check' }));
    expect(await screen.findByTestId('verify-result', {}, { timeout: 5000 })).toHaveTextContent(
      'The signature does not match',
    );
  }, 20_000);
});
