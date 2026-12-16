import { generateSigningIdentity } from '@/core';
import { awardOf, recognitionDrafts as r, recognitionModule } from '../recognition';
import { acme } from '../testing/org';
import { cyberTrainers, trainersDrafts as t, trainersModule } from '../trainers';
import {
  achievementFor,
  achievementId,
  achievementKey,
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
  const h = await acme([recognitionModule, trainersModule, credentialsModule]);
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
  const what = achievementFor(h.s(), 'acme', req, 'en')!;
  const unsigned = buildCredential({
    tenant: 'acme',
    organisation: 'ACME Academy',
    issuerKey: h.issuerKey.publicKey,
    achievement: what.achievement,
    ...(req.recipient ? { recipient: req.recipient } : {}),
    learnerKey: learnerKey(h.s(), req.user)!,
    request,
    awardedAt: what.awardedAt,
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

  it('names the recipient: the name in clear, the email only as a salted hash', async () => {
    const h = await setup();
    const award = awardOf(h.s(), 'acme', 'sara', 'recon')!.event;
    await h.run(d.createIssuer('olga', 'acme', h.issuerKey.publicKey));
    const salt = 'c2FsdC1mb3ItdGhlLWVtYWls';
    const hash = `sha256$${'ab'.repeat(32)}`;
    // An email in clear is refused: every member could read it
    await expect(
      h.run(
        d.request('sara', 'acme', 'req0', 'recon', award, {
          recipient: { name: 'Sara Martin', email: { hash: 'sara@acme.test', salt } },
        }),
      ),
    ).rejects.toThrow('salted sha256');
    await h.run(
      d.request('sara', 'acme', 'req1', 'recon', award, {
        recipient: { name: 'Sara Martin', email: { hash, salt } },
      }),
    );
    const credential = await signFor(h, 'req1');
    expect(credential.credentialSubject.identifier).toEqual([
      { type: 'IdentityObject', identityHash: 'Sara Martin', identityType: 'name', hashed: false },
      {
        type: 'IdentityObject',
        identityHash: hash,
        identityType: 'emailAddress',
        hashed: true,
        salt,
      },
    ]);
    expect(await verify(credential)).toEqual({ ok: true, signer: h.issuerKey.publicKey });
    // Signed for someone else's name: refused
    const renamed = await sign(
      {
        ...credential,
        proof: undefined,
        credentialSubject: {
          ...credential.credentialSubject,
          identifier: [{ ...credential.credentialSubject.identifier![0]!, identityHash: 'Eve' }],
        },
      },
      webCryptoSigner(h.issuerKey),
      '2026-12-15T10:00:00Z',
    );
    await expect(h.run(d.issue('olga', 'acme', 'req1', renamed))).rejects.toThrow();
    await h.run(d.issue('olga', 'acme', 'req1', credential));
  });

  it('issues credentials for trainer micro-badges, achievements and grades', async () => {
    const h = await setup();
    await h.run(d.createIssuer('olga', 'acme', h.issuerKey.publicKey));
    await h.run(t.importFramework('olga', 'acme', cyberTrainers));
    await h.run(t.enrol('olga', 'acme', 'tom', ['adam']));
    const event = (type: string) =>
      h.runtime
        .log()
        .filter((e) => e.event.type === type && e.status === 'applied')
        .at(-1)!.event.id;
    await h.run(t.awardBadge('tom', 'acme', 'tom', 'H1.1'));
    const badgeAward = event('trainers.microbadge.awarded');
    await h.run(t.awardAchievement('adam', 'acme', 'tom', 'first-blood'));
    const achievementAward = event('trainers.achievement.awarded');
    await h.run(t.awardGrade('olga', 'acme', 'tom', 1));
    const gradeAward = event('trainers.grade.awarded');
    const recipient = { name: 'Tom Durand' };

    // Only for what they hold, and only for themselves
    await expect(
      h.run(d.request('tom', 'acme', 'r0', 'H2.1', badgeAward, { kind: 'trainer-badge' })),
    ).rejects.toThrow();
    await expect(
      h.run(d.request('tina', 'acme', 'r0', 'H1.1', badgeAward, { kind: 'trainer-badge' })),
    ).rejects.toThrow();
    await h.run(
      d.request('tom', 'acme', 'r1', 'H1.1', badgeAward, { kind: 'trainer-badge', recipient }),
    );
    await h.run(
      d.request('tom', 'acme', 'r2', 'first-blood', achievementAward, {
        kind: 'trainer-achievement',
        recipient,
      }),
    );
    await h.run(
      d.request('tom', 'acme', 'r3', '1', gradeAward, { kind: 'trainer-grade', recipient }),
    );
    const names: string[] = [];
    for (const [request, kind, id] of [
      ['r1', 'trainer-badge', 'H1.1'],
      ['r2', 'trainer-achievement', 'first-blood'],
      ['r3', 'trainer-grade', '1'],
    ] as const) {
      const credential = await signFor(h, request);
      expect(credential.credentialSubject.achievement.id).toBe(
        achievementId('acme', achievementKey(kind, id)),
      );
      expect(await verify(credential)).toEqual({ ok: true, signer: h.issuerKey.publicKey });
      await h.run(d.issue('olga', 'acme', request, credential));
      names.push(String(credential.name));
    }
    expect(names).toEqual(['H1.1 · Action verb', 'First Blood', 'Authorised trainer (User)']);
    expect(requestFor(h.s(), 'acme', 'tom', 'H1.1', 'trainer-badge')?.issued).toBeTruthy();
    // Not the same achievement as an organisation badge with the same id
    expect(achievementKey('trainer-badge', 'H1.1')).not.toBe(achievementKey('badge', 'H1.1'));

    // A micro-badge taken back can't be asked for any more
    await h.run(t.revoke('adam', 'acme', 'tom', 'badge', 'H1.1'));
    await expect(
      h.run(d.request('tom', 'acme', 'r4', 'H1.1', badgeAward, { kind: 'trainer-badge' })),
    ).rejects.toThrow();
  });

  it('derives stable, well-formed ids', () => {
    const id = uuidFrom('x');
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-8[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(uuidFrom('x')).toBe(id);
    expect(uuidFrom('y')).not.toBe(id);
  });
});
