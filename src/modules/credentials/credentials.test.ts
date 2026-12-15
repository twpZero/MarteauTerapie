import { generateSigningIdentity } from '@/core';
import {
  awardOf,
  recognitionDrafts as r,
  recognitionModule,
  tenantRecognition,
} from '../recognition';
import { acme } from '../testing/org';
import {
  achievementId,
  buildCredential,
  credentialDrafts as d,
  credentialsModule,
  didKey,
  issuerOf,
  learnerKey,
  pendingRequests,
  requestFor,
  uuidFrom,
} from '.';
import { sign, verify, webCryptoSigner } from './proof';

async function setup() {
  const h = await acme([recognitionModule, credentialsModule]);
  const run = h.runtime.dispatch.bind(h.runtime);
  await run(
    r.saveBadge('olga', 'acme', 'recon', {
      name: 'Recon ready',
      description: 'Maps a network without being noticed.',
      icon: '🛰',
      color: '#1a7f5a',
      audience: 'everyone',
    }),
  );
  await run(r.award('olga', 'acme', 'recon', 'sara'));
  const issuerKey = await generateSigningIdentity();
  return { ...h, run, issuerKey, s: () => h.runtime.state };
}

/** What the issuer's device does for a pending request. */
async function signFor(h: Awaited<ReturnType<typeof setup>>, request: string) {
  const req = pendingRequests(h.s(), 'acme').find((x) => x.id === request)!;
  const unsigned = buildCredential({
    tenant: 'acme',
    organisation: 'ACME Academy',
    issuerKey: h.issuerKey.publicKey,
    badge: tenantRecognition(h.s(), 'acme').badges[req.badge]!,
    learnerKey: learnerKey(h.s(), req.user)!,
    request,
    awardedAt: awardOf(h.s(), 'acme', req.user, req.badge)!.at,
  });
  return sign(unsigned, webCryptoSigner(h.issuerKey), '2026-12-15T10:00:00Z');
}

describe('badge credentials', () => {
  it('lets a learner ask for an Open Badges credential that the issuer device signs', async () => {
    const h = await setup();
    const award = awardOf(h.s(), 'acme', 'sara', 'recon')!.event;
    // No issuer yet, and teachers cannot set one up
    await expect(h.run(d.request('sara', 'acme', 'req1', 'recon', award))).rejects.toThrow();
    await expect(h.run(d.createIssuer('tom', 'acme', h.issuerKey.publicKey))).rejects.toThrow();
    await h.run(d.createIssuer('adam', 'acme', h.issuerKey.publicKey));
    expect(issuerOf(h.s(), 'acme')?.did).toBe(didKey(h.issuerKey.publicKey));

    // Only for a badge you hold, once per award
    await expect(h.run(d.request('sam', 'acme', 'req0', 'recon', award))).rejects.toThrow();
    await h.run(d.request('sara', 'acme', 'req1', 'recon', award));
    await expect(h.run(d.request('sara', 'acme', 'req2', 'recon', award))).rejects.toThrow();
    expect(requestFor(h.s(), 'acme', 'sara', 'recon')?.issued).toBeUndefined();

    const credential = await signFor(h, 'req1');
    expect(credential.credentialSubject.id).toBe(didKey(learnerKey(h.s(), 'sara')!));
    expect(credential.credentialSubject.achievement.id).toBe(achievementId('acme', 'recon'));
    expect(credential.issuer).toEqual({
      id: didKey(h.issuerKey.publicKey),
      type: ['Profile'],
      name: 'ACME Academy',
    });
    expect(await verify(credential)).toEqual({ ok: true, signer: h.issuerKey.publicKey });

    // Only an issuer may publish it
    await expect(h.run(d.issue('tom', 'acme', 'req1', credential))).rejects.toThrow();
    await h.run(d.issue('olga', 'acme', 'req1', credential));
    expect(requestFor(h.s(), 'acme', 'sara', 'recon')?.issued?.credential).toEqual(credential);
    expect(pendingRequests(h.s(), 'acme')).toEqual([]);
    // Not twice
    await expect(h.run(d.issue('olga', 'acme', 'req1', credential))).rejects.toThrow();
  });

  it('refuses credentials that do not match the request or the issuer', async () => {
    const h = await setup();
    const award = awardOf(h.s(), 'acme', 'sara', 'recon')!.event;
    await h.run(d.createIssuer('olga', 'acme', h.issuerKey.publicKey));
    await h.run(d.request('sara', 'acme', 'req1', 'recon', award));
    const good = await signFor(h, 'req1');
    const otherKey = await generateSigningIdentity();
    const forged = await sign(good, webCryptoSigner(otherKey), '2026-12-15T10:00:00Z');
    await expect(h.run(d.issue('olga', 'acme', 'req1', forged))).rejects.toThrow();
    const wrongLearner = {
      ...good,
      credentialSubject: { ...good.credentialSubject, id: didKey(otherKey.publicKey) },
    };
    await expect(h.run(d.issue('olga', 'acme', 'req1', wrongLearner))).rejects.toThrow();
    await expect(h.run(d.issue('olga', 'acme', 'req1', { nope: true } as never))).rejects.toThrow();
  });

  it('derives stable, well-formed ids', () => {
    const id = uuidFrom('x');
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-8[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(uuidFrom('x')).toBe(id);
    expect(uuidFrom('y')).not.toBe(id);
  });
});
