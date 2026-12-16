import {
  generateExportableSigningIdentity,
  generateSigningIdentity,
  importSigningIdentity,
  openWithPassphrase,
  sealWithPassphrase,
} from '@/core';
import { harness } from '../testing/harness';
import { addDeviceKey, identityOf, recoveriesOf, setRecoveryKey, updateProfile } from '.';

describe('identity: recovery kits', () => {
  it('seals a kit under a passphrase', async () => {
    const sealed = await sealWithPassphrase({ secret: 'x' }, 'correct horse', 1000);
    expect(sealed.kdf).toMatchObject({ name: 'PBKDF2', iterations: 1000 });
    await expect(openWithPassphrase(sealed, 'correct horse')).resolves.toEqual({ secret: 'x' });
    await expect(openWithPassphrase(sealed, 'wrong horse')).rejects.toThrow();
  });

  it('adds a new device with the kit, once, and logs it', async () => {
    const h = await harness();
    await h.user('alice');
    const { identity, secret } = await generateExportableSigningIdentity();
    await h.runtime.dispatch(setRecoveryKey('alice', identity.publicKey));
    expect(identityOf(h.runtime.state).users.alice?.recovery?.publicKey).toBe(identity.publicKey);

    // The kit's key, as a new device reads it from the kit
    const kitKey = await importSigningIdentity(secret, identity.publicKey);
    const phone = await generateSigningIdentity();
    // It adds a device, and nothing else
    await expect(
      h.runtime.dispatch(updateProfile('alice', 'Mallory'), { signer: kitKey }),
    ).rejects.toThrow('a recovery key only adds a device');
    await expect(
      h.runtime.dispatch(addDeviceKey('alice', phone.publicKey), { signer: kitKey }),
    ).rejects.toThrow('a recovery key only adds a device');
    // A device can't pretend it was recovered
    await expect(h.runtime.dispatch(addDeviceKey('alice', phone.publicKey, 'kit'))).rejects.toThrow(
      'Not allowed',
    );
    await h.runtime.dispatch(addDeviceKey('alice', phone.publicKey, 'kit'), { signer: kitKey });
    h.keys.set('alice', phone);
    await h.runtime.dispatch(updateProfile('alice', 'Alice again'));
    expect(identityOf(h.runtime.state).users.alice?.keys).toHaveLength(2);
    expect(recoveriesOf(h.runtime.state, ['alice'])).toMatchObject([
      { user: 'alice', via: 'kit', by: 'alice', publicKey: phone.publicKey },
    ]);
    expect(recoveriesOf(h.runtime.state, ['bob'])).toEqual([]);
  });

  it('retires the previous kit when a new one is made', async () => {
    const h = await harness();
    await h.user('alice');
    const first = await generateExportableSigningIdentity();
    const second = await generateExportableSigningIdentity();
    await h.runtime.dispatch(setRecoveryKey('alice', first.identity.publicKey));
    await expect(
      h.runtime.dispatch(setRecoveryKey('alice', first.identity.publicKey)),
    ).rejects.toThrow('Not allowed');
    await h.runtime.dispatch(setRecoveryKey('alice', second.identity.publicKey));
    const tablet = await generateSigningIdentity();
    await expect(
      h.runtime.dispatch(addDeviceKey('alice', tablet.publicKey, 'kit'), {
        signer: first.identity,
      }),
    ).rejects.toThrow('key does not belong to alice');
    await h.runtime.dispatch(addDeviceKey('alice', tablet.publicKey, 'kit'), {
      signer: second.identity,
    });
  });

  it('refuses recoveries that claim an administrator or come without a kit', async () => {
    const h = await harness();
    await h.user('alice');
    const tablet = await generateSigningIdentity();
    const kit = await generateExportableSigningIdentity();
    await expect(
      h.runtime.dispatch(addDeviceKey('alice', tablet.publicKey, 'kit'), { signer: kit.identity }),
    ).rejects.toThrow('key does not belong to alice');
    await expect(
      h.runtime.dispatch({
        ...addDeviceKey('alice', tablet.publicKey),
        payload: { publicKey: tablet.publicKey, via: 'admin', by: 'adam' },
      }),
    ).rejects.toThrow('Not allowed');
    await expect(
      h.runtime.dispatch({
        ...addDeviceKey('alice', tablet.publicKey),
        payload: { publicKey: tablet.publicKey, via: 'email', by: 3, tenant: 4 },
      }),
    ).rejects.toThrow('via must be kit or admin; by must be a user; tenant must be an id');
  });
});
