import { generateSigningIdentity, signEvent } from '@/core';
import { harness } from '../testing/harness';
import { addDeviceKey, identityOf, registerUser, updateProfile } from '.';

describe('identity module', () => {
  it('registers users with their key and updates profiles', async () => {
    const h = await harness();
    const key = await h.user('alice', ' Alice ');
    await h.runtime.dispatch(updateProfile('alice', 'Alice Martin'));
    const state = identityOf(h.runtime.state);
    expect(state.users.alice).toMatchObject({ displayName: 'Alice Martin', keys: [key.publicKey] });
    expect(state.keyOwner[key.publicKey]).toBe('alice');
  });

  it('validates display names', async () => {
    const h = await harness();
    const key = await generateSigningIdentity();
    h.keys.set('bob', key);
    await expect(h.runtime.dispatch(registerUser('bob', '  ', key.publicKey))).rejects.toThrow(
      'displayName is required',
    );
    await expect(
      h.runtime.dispatch(registerUser('bob', 'x'.repeat(61), key.publicKey)),
    ).rejects.toThrow('at most 60');
  });

  it('refuses double registration, key reuse and registering someone else', async () => {
    const h = await harness();
    const alice = await h.user('alice');
    await expect(
      h.runtime.dispatch(registerUser('alice', 'Again', alice.publicKey)),
    ).rejects.toThrow('Not allowed');
    h.keys.set('mallory', alice);
    await expect(h.runtime.dispatch(registerUser('mallory', 'M', alice.publicKey))).rejects.toThrow(
      'Not allowed',
    );
    const other = await generateSigningIdentity();
    await expect(
      h.runtime.dispatch({ ...registerUser('mallory', 'M', other.publicKey) }),
    ).rejects.toThrow('Not allowed'); // signed with alice's key, registering another key
  });

  it('adds a key for a new device, signed by an existing key', async () => {
    const h = await harness();
    await h.user('alice');
    const laptop = await generateSigningIdentity();
    await h.runtime.dispatch(addDeviceKey('alice', laptop.publicKey));
    h.keys.set('alice', laptop);
    await h.runtime.dispatch(updateProfile('alice', 'From laptop'));
    expect(identityOf(h.runtime.state).users.alice?.keys).toHaveLength(2);
    expect(identityOf(h.runtime.state).users.alice?.displayName).toBe('From laptop');
  });

  it('rejects events from unknown users or signed with someone else’s key', async () => {
    const h = await harness();
    await h.user('alice');
    const bob = await h.user('bob');
    await expect(h.runtime.dispatch(updateProfile('ghost', 'G'))).rejects.toThrow('No signing key');

    // bob signs an event claiming to be alice
    const [registered] = await h.store.all();
    const forged = await signEvent(
      {
        ...registered!,
        id: 'forged',
        type: 'identity.profile.updated',
        payload: { displayName: 'pwned' },
        hlc: registered!.hlc + 'z',
      },
      bob,
    );
    await h.store.append([forged]);
    await h.runtime.rebuild();
    expect(h.runtime.log().find((e) => e.event.id === 'forged')).toMatchObject({
      status: 'rejected',
      reason: 'key does not belong to alice',
    });
    expect(identityOf(h.runtime.state).users.alice?.displayName).toBe('alice');
  });

  it('answers isRegistered for rules', async () => {
    const h = await harness();
    await h.user('alice');
    const q = h.runtime.rules;
    expect(
      q.validate({
        id: 'r',
        when: { type: 'x' },
        if: { query: 'identity.isRegistered', eq: true },
        then: [{ type: 'x', object: { kind: 'k', id: 'i' } }],
      }),
    ).toEqual([]);
  });
});
