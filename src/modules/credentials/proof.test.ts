import { generateSigningIdentity, toBase64Url } from '@/core';
import {
  base58btc,
  didKey,
  fromBase58btc,
  publicKeyMultibase,
  publicKeyOfDid,
  seedOfSecretMultibase,
} from './didKey';
import { sign, verify, webCryptoSigner, type Signer } from './proof';
import examples from './testdata/examples-v2.json';

// W3C VC Data Integrity EdDSA Cryptosuites v1.0, appendix B.1 (eddsa-rdfc-2022).
const VECTOR = {
  publicKeyMultibase: 'z6MkrJVnaZkeFzdQyMZu1cgjg7k1pZZ6pvBQ7XJPt4swbTQ2',
  secretKeyMultibase: 'z3u2en7t5LR2WtQH5PfFqMqwVHBeXouLzo6haApm8XHqvjxq',
  created: '2023-02-24T23:36:38Z',
  proofValue:
    'z2YwC8z3ap7yx1nZYCg4L3j3ApHsF8kgPdSb5xoS1VR7vPG3F561B52hYnQF9iseabecm3ijx4K1FBTQsCZahKZme',
  credential: {
    '@context': [
      'https://www.w3.org/ns/credentials/v2',
      'https://www.w3.org/ns/credentials/examples/v2',
    ],
    id: 'urn:uuid:58172aac-d8ba-11ed-83dd-0b3aef56cc33',
    type: ['VerifiableCredential', 'AlumniCredential'],
    name: 'Alumni Credential',
    description: 'A minimum viable example of an Alumni Credential.',
    issuer: 'https://vc.example/issuers/5678',
    validFrom: '2023-01-01T00:00:00Z',
    credentialSubject: { id: 'did:example:abcdefgh', alumniOf: 'The School of Examples' },
  },
};
const contexts = { 'https://www.w3.org/ns/credentials/examples/v2': examples };

async function vectorSigner(): Promise<Signer> {
  const pkcs8 = new Uint8Array([
    ...[
      0x30, 0x2e, 0x02, 0x01, 0x00, 0x30, 0x05, 0x06, 0x03, 0x2b, 0x65, 0x70, 0x04, 0x22, 0x04,
      0x20,
    ],
    ...seedOfSecretMultibase(VECTOR.secretKeyMultibase),
  ]);
  const key = await crypto.subtle.importKey('pkcs8', pkcs8, { name: 'Ed25519' }, false, ['sign']);
  const pub = fromBase58btc(VECTOR.publicKeyMultibase.slice(1)).slice(2);
  return {
    publicKey: toBase64Url(pub),
    sign: async (data) => new Uint8Array(await crypto.subtle.sign({ name: 'Ed25519' }, key, data)),
  };
}

describe('did:key', () => {
  it('round-trips Ed25519 keys and base58', async () => {
    const id = await generateSigningIdentity();
    expect(publicKeyMultibase(id.publicKey)).toMatch(/^z6Mk/);
    expect(publicKeyOfDid(didKey(id.publicKey))).toBe(id.publicKey);
    expect(base58btc(new Uint8Array([0, 0, 1, 255]))).toBe('119p');
    expect([...fromBase58btc('119p')]).toEqual([0, 0, 1, 255]);
    expect(() => publicKeyOfDid('did:web:example.org')).toThrow();
    expect(() => publicKeyOfDid('did:key:zQ3s')).toThrow();
  });
});

describe('eddsa-rdfc-2022', () => {
  it('reproduces the W3C test vector', async () => {
    const signer = await vectorSigner();
    expect(publicKeyMultibase(signer.publicKey)).toBe(VECTOR.publicKeyMultibase);
    const signed = await sign(VECTOR.credential, signer, VECTOR.created, { contexts });
    expect(signed.proof.proofValue).toBe(VECTOR.proofValue);
    expect(signed.proof.verificationMethod).toBe(
      `did:key:${VECTOR.publicKeyMultibase}#${VECTOR.publicKeyMultibase}`,
    );
    expect(await verify(signed, { contexts })).toEqual({ ok: true, signer: signer.publicKey });
  });

  it('rejects tampering, foreign keys and unknown contexts', async () => {
    const signer = webCryptoSigner(await generateSigningIdentity());
    const signed = await sign(VECTOR.credential, signer, VECTOR.created, { contexts });
    expect((await verify(signed, { contexts })).ok).toBe(true);
    const tampered = {
      ...signed,
      credentialSubject: { ...signed.credentialSubject, alumniOf: 'Elsewhere' },
    };
    expect(await verify(tampered, { contexts })).toEqual({ ok: false, reason: 'bad-signature' });
    const other = await generateSigningIdentity();
    const swapped = {
      ...signed,
      proof: { ...signed.proof, verificationMethod: `${didKey(other.publicKey)}#x` },
    };
    expect(await verify(swapped, { contexts })).toEqual({ ok: false, reason: 'bad-key' });
    expect(await verify(signed)).toEqual({ ok: false, reason: 'invalid' });
    expect(await verify({ ...signed, proof: undefined })).toEqual({
      ok: false,
      reason: 'no-proof',
    });
    expect(await verify({ ...signed, proof: { ...signed.proof, cryptosuite: 'x' } })).toEqual({
      ok: false,
      reason: 'unsupported',
    });
    expect(await verify('nope')).toEqual({ ok: false, reason: 'invalid' });
  });
});
