import { cleanup, screen, waitFor, within } from '@testing-library/react';
import { identityOf, recoveriesOf } from '@/modules/identity';
import { tenancyDrafts, tenancyOf } from '@/modules/tenancy';
import { acmeWith, startApp, switchTo } from './testing/journey';

const PASSPHRASE = 'orange kettle river night';

describe('account recovery', () => {
  let blobs: Blob[];
  beforeEach(() => {
    blobs = [];
    URL.createObjectURL = vi.fn((b: Blob) => {
      blobs.push(b);
      return `blob:${blobs.length}`;
    });
    URL.revokeObjectURL = vi.fn();
  });

  it('makes a kit, then recovers the account on a new device with it', async () => {
    const first = await startApp();
    await acmeWith(first.user, ['Sara']);
    await switchTo(first.user, 'Sara');
    window.location.hash = '#/devices';
    const section = await screen.findByRole('region', { name: 'Recovery kit' });
    expect(within(section).getByText(/You have no recovery kit/)).toBeInTheDocument();
    expect(within(section).getByText('No recovery so far.')).toBeInTheDocument();
    await first.user.type(within(section).getByLabelText('Passphrase'), PASSPHRASE);
    await first.user.type(within(section).getByLabelText('Passphrase again'), 'something else!');
    await first.user.click(within(section).getByRole('button', { name: 'Make a recovery kit' }));
    expect(await within(section).findByRole('alert')).toHaveTextContent(
      'The two passphrases differ.',
    );
    await first.user.clear(within(section).getByLabelText('Passphrase again'));
    await first.user.type(within(section).getByLabelText('Passphrase again'), PASSPHRASE);
    await first.user.click(within(section).getByRole('button', { name: 'Make a recovery kit' }));
    const download = await within(section).findByRole(
      'link',
      { name: 'Download the kit' },
      { timeout: 10_000 },
    );
    expect(download).toHaveAttribute('download', 'recovery-kit-sara.json');
    const kitText = await blobs.at(-1)!.text();
    expect(kitText).not.toContain(PASSPHRASE);
    const sara = Object.values(identityOf(first.runtime.state).users).find(
      (u) => u.displayName === 'Sara',
    )!;
    expect(sara.recovery).toBeDefined();
    cleanup();

    // A new device, already holding the organisation's log
    const second = await startApp({ store: first.store });
    await second.user.click(await screen.findByRole('link', { name: /Recover your account/ }));
    const form = await screen.findByRole('form', { name: 'Recover your account' });
    await second.user.upload(
      within(form).getByLabelText('Recovery kit file'),
      new File(['not json'], 'notes.txt', { type: 'application/json' }),
    );
    expect(within(form).getByRole('alert')).toHaveTextContent("notes.txt isn't a recovery kit.");
    await second.user.upload(
      within(form).getByLabelText('Recovery kit file'),
      new File([kitText], 'recovery-kit-sara.json', { type: 'application/json' }),
    );
    expect(within(form).getByText('Kit of Sara.')).toBeInTheDocument();
    await second.user.type(within(form).getByLabelText('Passphrase'), 'wrong passphrase here');
    await second.user.click(within(form).getByRole('button', { name: 'Recover my account' }));
    expect(
      await within(form).findByText(
        "This passphrase doesn't open the kit.",
        {},
        { timeout: 10_000 },
      ),
    ).toBeInTheDocument();
    await second.user.clear(within(form).getByLabelText('Passphrase'));
    await second.user.type(within(form).getByLabelText('Passphrase'), PASSPHRASE);
    await second.user.click(within(form).getByRole('button', { name: 'Recover my account' }));
    expect(await screen.findByText('Hello Sara', {}, { timeout: 10_000 })).toBeInTheDocument();
    const recovered = identityOf(second.runtime.state).users[sara.id]!;
    expect(recovered.keys).toHaveLength(2);
    expect(second.device.keys.get(sara.id)?.publicKey).toBe(recovered.keys[1]);
    expect(recoveriesOf(second.runtime.state, [sara.id])).toMatchObject([
      { via: 'kit', by: sara.id },
    ]);
    window.location.hash = '#/devices';
    expect(
      await screen.findByText(/A device was added with your recovery kit on/),
    ).toBeInTheDocument();
  });

  it('lets an administrator send a recovery link, and logs the recovery', async () => {
    const { user, runtime, device, store } = await startApp();
    await acmeWith(user, ['Sara']);
    const tenant = Object.keys(tenancyOf(runtime.state).tenants)[0]!;
    const members = Object.values(tenancyOf(runtime.state).tenants[tenant]!.members);
    const tom = members.find((m) => m.roles.includes('owner'))!.userId;
    const sara = members.find((m) => m.userId !== tom)!.userId;
    await device.sync.enable(tenant);
    window.location.hash = '#/organisation';
    const section = await screen.findByRole('region', { name: 'Account recovery' });
    expect(within(section).getByLabelText('Member')).toHaveDisplayValue('Sara');
    await user.click(within(section).getByRole('button', { name: 'Make a recovery link' }));
    const link = within(section).getByTestId('recovery-link').textContent!;
    expect(link).toContain(`user=${sara}`);
    expect(link).toContain('recovery=1');
    expect(within(section).getByText(/Send this link to Sara/)).toBeInTheDocument();

    await runtime.dispatch(tenancyDrafts.recover(tom, tenant, sara, 'new-device-key'));
    window.location.hash = '#/organisation';
    const log = await screen.findByRole('region', { name: 'Account recovery' });
    await waitFor(() =>
      expect(within(log).getByText(/Tom gave Sara a new device on/)).toBeInTheDocument(),
    );
    cleanup();

    // Sara's new device opens the link and is told who approves it
    await startApp({ store });
    window.location.hash = link.slice(link.indexOf('#'));
    expect(await screen.findByText(/The administrator who sent you this link/)).toBeInTheDocument();
  });
});
