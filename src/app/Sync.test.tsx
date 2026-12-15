import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { generateSigningIdentity, InMemoryEventStore, type SigningIdentity } from '@/core';
import { memoryConnections, SyncManager, type ConnectionFactory } from '@/adapters/sync';
import { GLOBAL_TENANT, identityOf, registerUser } from '@/modules/identity';
import { tenancyDrafts, tenancyOf } from '@/modules/tenancy';
import { App } from './App';
import { createRuntime } from './createRuntime';
import { memoryDevice } from './memoryDevice';

type User = ReturnType<typeof userEvent.setup>;

function memorySettings() {
  const values = new Map<string, unknown>();
  return {
    get: <T,>(k: string) => values.get(k) as T | undefined,
    set: async (k: string, v: unknown) => void values.set(k, v),
  };
}

/** A device with its own log and keys, syncing over the shared in-memory network. */
async function device(
  connect: ConnectionFactory,
  signer?: (id: string) => SigningIdentity | undefined,
) {
  const store = new InMemoryEventStore();
  const keys = new Map<string, SigningIdentity>();
  const runtime = createRuntime({ store, signerFor: signer ?? ((id) => keys.get(id)) });
  await runtime.start();
  const sync = new SyncManager({
    store,
    connect,
    settings: memorySettings(),
    isShared: (e) => e.context.tenant === GLOBAL_TENANT,
  });
  return { runtime, sync, keys };
}

async function createProfile(user: User, name: string) {
  await user.type(await screen.findByLabelText('Display name'), name);
  await user.click(screen.getByRole('button', { name: 'Create my profile' }));
  await screen.findByText(`Hello ${name}`);
}

function params(link: string) {
  return new URLSearchParams(link.slice(link.indexOf('?') + 1));
}

describe('live sync', () => {
  it('invites someone on another device with a link, and pairs a second device', async () => {
    const connect = memoryConnections();
    const local = memoryDevice();
    const tom = await device(connect, (id) => local.keys.get(id));
    const ui = { ...local, sync: tom.sync };
    const runtime = tom.runtime;
    window.location.hash = '#/';
    render(<App runtime={runtime} device={ui} locale="en" />);
    const user = userEvent.setup();

    // Tom creates an organisation: it syncs from the start
    await createProfile(user, 'Tom');
    await user.type(screen.getByLabelText('Organisation name'), 'ACME');
    await user.click(screen.getByRole('button', { name: 'Create' }));
    expect(
      await screen.findByRole('link', { name: 'Sync: Connected, waiting for another device' }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Organisation' }));
    expect(screen.getByTestId('sync-status')).toHaveTextContent('waiting for another device');
    await user.click(await screen.findByRole('button', { name: 'Create invite' }));
    const link = (await screen.findByTestId('invite-link')).textContent!;
    const invite = params(link);
    expect(link).toContain('#/join?');
    expect(invite.get('key')).toBe(tom.sync.keyFor(invite.get('org')!));

    // Sara, on her own device, opens the link: the organisation arrives, she joins
    const sara = await device(connect);
    const key = await generateSigningIdentity();
    sara.keys.set('user-sara', key);
    await sara.runtime.dispatch(registerUser('user-sara', 'Sara', key.publicKey));
    const org = invite.get('org')!;
    sara.sync.introduce(org, 'user-sara');
    sara.sync.setPresence({ user: 'user-sara' });
    await sara.sync.enable(org, invite.get('key')!);
    await waitFor(() => expect(tenancyOf(sara.runtime.state).tenants[org]?.name).toBe('ACME'));
    await sara.runtime.dispatch(tenancyDrafts.join('user-sara', org, invite.get('code')!));

    // Tom sees Sara online and as a member
    expect(
      await screen.findByRole('link', { name: 'Sync: live, 1 other device online' }),
    ).toBeInTheDocument();
    expect(await within(screen.getByTestId('online')).findByText('Sara')).toBeInTheDocument();
    expect(await screen.findByRole('cell', { name: 'Sara' })).toBeInTheDocument();

    // Tom adds a second device: it asks with its own key, Tom compares the code and approves
    await user.click(screen.getByRole('link', { name: 'Devices' }));
    expect(await screen.findByTestId('device-count')).toHaveTextContent(
      'Your profile is on 1 device.',
    );
    await user.click(screen.getByRole('button', { name: 'Add another device' }));
    const pair = params(screen.getByTestId('pair-link').textContent!);
    const laptop = await device(connect);
    const laptopKey = await generateSigningIdentity();
    const [pairOrg, pairKey] = pair.get('org')!.split('~') as [string, string];
    await laptop.sync.enable(pairOrg, pairKey);
    laptop.sync.setPresence({
      pairing: {
        user: pair.get('user')!,
        nonce: pair.get('nonce')!,
        publicKey: laptopKey.publicKey,
      },
    });
    await screen.findByTestId('pair-code-approve');
    await user.click(screen.getByRole('button', { name: 'Approve this device' }));
    await waitFor(() =>
      expect(identityOf(laptop.runtime.state).keyOwner[laptopKey.publicKey]).toBe(pair.get('user')),
    );
    expect(await screen.findByTestId('device-count')).toHaveTextContent(
      'Your profile is on 2 devices.',
    );

    tom.sync.stop();
    sara.sync.stop();
    laptop.sync.stop();
  });
});
