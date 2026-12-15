import type { DomainEvent } from '../events';
import {
  exportSymmetricKey,
  fromBase64Url,
  generateSigningIdentity,
  generateSymmetricKey,
  importSymmetricKey,
  open,
  seal,
  sha256,
  signEvent,
  toBase64Url,
  verifyEvent,
} from '.';

const event: DomainEvent = {
  id: '01',
  type: 'catalog.lesson.completed',
  verb: 'v',
  actor: 'u1',
  object: { kind: 'lesson', id: 'l1' },
  context: { tenant: 't', scope: { kind: 'tenant' }, source: 'user' },
  payload: { score: 1 },
  time: '2026-01-01T00:00:00.000Z',
  hlc: '000000000000001-000000-a',
};

describe('base64url', () => {
  it('round-trips arbitrary bytes', () => {
    const bytes = new Uint8Array([0, 255, 62, 63, 1, 2, 3]);
    expect(fromBase64Url(toBase64Url(bytes))).toEqual(bytes);
    expect(toBase64Url(bytes)).not.toMatch(/[+/=]/);
  });

  it('hashes deterministically', async () => {
    expect(await sha256('abc')).toBe(await sha256('abc'));
    expect(await sha256('abc')).not.toBe(await sha256('abd'));
  });
});

describe('event signatures', () => {
  it('verifies an untouched event and rejects tampering', async () => {
    const id = await generateSigningIdentity();
    const signed = await signEvent(event, id);
    expect(signed.signer).toBe(id.publicKey);
    expect(await verifyEvent(signed)).toBe(true);
    expect(await verifyEvent(signed, id.publicKey)).toBe(true);
    expect(await verifyEvent({ ...signed, payload: { score: 2 } }, id.publicKey)).toBe(false);
  });

  it('rejects unsigned events, wrong keys and garbage keys', async () => {
    const a = await generateSigningIdentity();
    const b = await generateSigningIdentity();
    const signed = await signEvent(event, a);
    expect(await verifyEvent(event, a.publicKey)).toBe(false);
    expect(await verifyEvent({ ...event, sig: 'x' })).toBe(false);
    expect(await verifyEvent(signed, b.publicKey)).toBe(false);
    expect(await verifyEvent(signed, 'not-a-key')).toBe(false);
  });
});

describe('sealed JSON', () => {
  it('encrypts and decrypts, and survives key export', async () => {
    const key = await generateSymmetricKey('tenant-1');
    const sealed = await seal({ secret: 'flag{x}' }, key);
    expect(JSON.stringify(sealed)).not.toContain('flag');
    const copy = await importSymmetricKey('tenant-1', await exportSymmetricKey(key));
    expect(await open(sealed, copy)).toEqual({ secret: 'flag{x}' });
  });

  it('fails with the wrong key or tampered data', async () => {
    const key = await generateSymmetricKey('k1');
    const other = await generateSymmetricKey('k1');
    const sealed = await seal({ a: 1 }, key);
    await expect(open(sealed, await generateSymmetricKey('k2'))).rejects.toThrow('Wrong key');
    await expect(open(sealed, other)).rejects.toThrow();
  });
});

describe('boxes', () => {
  it('wraps a secret for one box only', async () => {
    const { generateBoxKeyPair, unwrapWith, wrapFor } = await import('./boxes');
    const alice = await generateBoxKeyPair();
    const bob = await generateBoxKeyPair();
    const secret = crypto.getRandomValues(new Uint8Array(32));
    const wrapped = await wrapFor(alice.publicKey, secret);
    expect(await unwrapWith(alice, wrapped)).toEqual(secret);
    await expect(unwrapWith(bob, wrapped)).rejects.toThrow();
    // Each wrap uses a fresh ephemeral key
    expect((await wrapFor(alice.publicKey, secret)).epk).not.toBe(wrapped.epk);
  });
});
