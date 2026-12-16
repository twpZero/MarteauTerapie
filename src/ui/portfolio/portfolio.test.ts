import { generateSigningIdentity } from '@/core';
import { didKey } from '@/modules/credentials';
import {
  decodePortfolio,
  encodePortfolio,
  signPortfolio,
  verifyPortfolio,
  type Portfolio,
} from './portfolio';

const portfolio: Portfolio = {
  v: 1,
  name: 'Sara',
  organisation: 'ACME',
  at: '2026-12-01T10:00:00.000Z',
  badges: [{ name: 'Net head', icon: '🛰', at: '2026-11-02T10:00:00.000Z' }],
  profiles: [{ name: 'Cyber Incident Responder', reached: 4, total: 20, target: true }],
};

describe('portfolio', () => {
  it('is signed by its holder and travels compressed in a link', async () => {
    const key = await generateSigningIdentity();
    const signed = await signPortfolio(portfolio, key);
    expect(signed.holder).toBe(didKey(key.publicKey));
    expect(await verifyPortfolio(signed)).toBe(true);

    const data = await encodePortfolio(signed);
    expect(data).toMatch(/^[A-Za-z0-9_-]+$/);
    const back = await decodePortfolio(data);
    expect(back).toEqual(signed);
    expect(await verifyPortfolio(back!)).toBe(true);
    // A downloaded file reads the same
    expect(await decodePortfolio(JSON.stringify(signed))).toEqual(signed);
  });

  it('notices a change, a foreign key and damaged data', async () => {
    const signed = await signPortfolio(portfolio, await generateSigningIdentity());
    expect(
      await verifyPortfolio({ ...signed, profiles: [{ name: 'CISO', reached: 9, total: 9 }] }),
    ).toBe(false);
    const other = await generateSigningIdentity();
    expect(await verifyPortfolio({ ...signed, holder: didKey(other.publicKey) })).toBe(false);
    expect(await verifyPortfolio({ ...signed, holder: 'did:web:example.com' })).toBe(false);

    const data = await encodePortfolio(signed);
    expect(await decodePortfolio(data.slice(0, data.length / 2))).toBeUndefined();
    expect(await decodePortfolio('not a portfolio')).toBeUndefined();
    expect(await decodePortfolio('{"v":2}')).toBeUndefined();
  });
});
