import { generateSigningIdentity, toBase64Url, utf8 } from '@/core';
import {
  buildTrainingCredential,
  certificationUrl,
  keyFingerprint,
  readDocument,
  signDocument,
  type DocumentClaims,
} from '.';
import { sign, verify, webCryptoSigner } from './proof';

const claims: DocumentClaims = {
  reference: 'MT-7K3F-9Q2C',
  name: 'Zoé Lefèvre',
  training: 'Réponse à incident',
  from: '2026-12-01',
  to: '2026-12-03',
  minutes: 1260,
  provider: 'ACME Academy',
  signed: '2026-12-04',
  certification: 'RS5801',
};

it('puts a whole document in a link, and refuses one that was changed', async () => {
  const key = await generateSigningIdentity();
  const token = await signDocument(claims, key);
  expect(token.length).toBeLessThan(600);
  expect(await readDocument(token)).toEqual({ claims, publicKey: key.publicKey });

  const [, , sig] = token.split('.');
  const forged = toBase64Url(utf8.encode(JSON.stringify({ ...claims, minutes: 4200 })));
  expect(await readDocument(`${forged}.${key.publicKey}.${sig}`)).toBeUndefined();
  // Someone else's key doesn't match the signature either
  const other = await generateSigningIdentity();
  expect(await readDocument(token.replace(key.publicKey, other.publicKey))).toBeUndefined();
  for (const bad of ['', 'a.b.c', token.slice(0, -4), `${token}.x`])
    expect(await readDocument(bad)).toBeUndefined();
  // Signed properly, but not a document
  expect(await readDocument(await signDocument({ name: 'x' } as never, key))).toBeUndefined();
});

it('shows a key as eight groups to compare', async () => {
  const key = await generateSigningIdentity();
  expect(keyFingerprint(key.publicKey)).toMatch(/^([0-9A-F]{4} ){7}[0-9A-F]{4}$/);
});

it('makes an Open Badges credential of a certificate, with or without an account', async () => {
  const key = await generateSigningIdentity();
  const input = {
    tenant: 'acme',
    issuerKey: key.publicKey,
    certificate: 'c1',
    training: 'b1',
    at: '2026-12-04T10:00:00.000Z',
    claims,
  };
  const doc = buildTrainingCredential({ ...input, learnerKey: key.publicKey });
  expect(doc.credentialSubject.achievement.alignment?.[0]).toMatchObject({
    targetCode: 'RS5801',
    targetUrl: 'https://www.francecompetences.fr/recherche/rs/5801/',
  });
  const signed = await sign(doc, webCryptoSigner(key), input.at);
  expect(await verify(signed)).toEqual({ ok: true, signer: key.publicKey });
  expect(await verify({ ...signed, name: 'Another' })).toMatchObject({ ok: false });

  const { certification: _, ...plain } = claims;
  const guest = buildTrainingCredential({ ...input, claims: plain });
  expect(guest.credentialSubject.id).toBeUndefined();
  expect(guest.credentialSubject.achievement.alignment).toBeUndefined();
  expect(await verify(await sign(guest, webCryptoSigner(key), input.at))).toMatchObject({
    ok: true,
  });
  expect(certificationUrl('RNCP37989')).toBe(
    'https://www.francecompetences.fr/recherche/rncp/37989/',
  );
});
