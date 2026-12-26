import type { Certificate, CertificateBatch } from '@/modules/timekeeping';
import { correctionLink, searchBatches, statusOf } from './registry';

const cert = (id: string, learner: string, more: Partial<Certificate> = {}): Certificate => ({
  id,
  learner,
  by: 'olga',
  at: '2026-03-02T10:00:00.000Z',
  from: '2026-03-01',
  to: '2026-03-02',
  minutes: 60,
  modality: 'inPerson',
  course: 'web',
  ...more,
});
const batch = (title: string, certificates: Certificate[]): CertificateBatch => ({
  key: title,
  title,
  from: '2026-03-01',
  to: '2026-03-02',
  at: '2026-03-02T10:00:00.000Z',
  certificates,
});
const names: Record<string, string> = { a: 'René Dubois', b: 'Sara Martin' };
const nameOf = (c: Certificate) => names[c.learner]!;

describe('certificate search', () => {
  const batches = [
    batch('Sécurité web', [
      cert('01XXXXXXXXXXXXXXXX7K3F9Q2C', 'a', { employer: 'ACME' }),
      cert('01XXXXXXXXXXXXXXXX11112222', 'b', { at: '2025-03-02T10:00:00.000Z' }),
    ]),
    batch('Réseau', [cert('01XXXXXXXXXXXXXXXX33334444', 'b')]),
  ];
  const find = (q: string, year = '') =>
    searchBatches(batches, q, year, nameOf).map((b) => [
      b.title,
      ...b.certificates.map((c) => c.learner),
    ]);

  it('finds by name, training, employer or reference, whatever the accents', () => {
    expect(find('')).toHaveLength(2);
    expect(find('rene')).toEqual([['Sécurité web', 'a']]);
    expect(find('martin reseau')).toEqual([['Réseau', 'b']]);
    expect(find('acme')).toEqual([['Sécurité web', 'a']]);
    expect(find('MT-7K3F-9Q2C')).toEqual([['Sécurité web', 'a']]);
    expect(find('7k3f')).toEqual([['Sécurité web', 'a']]);
    expect(find('nobody')).toEqual([]);
  });

  it('narrows by the year signed', () => {
    expect(find('securite', '2025')).toEqual([['Sécurité web', 'b']]);
  });

  it('tells where a certificate stands and where to correct it', () => {
    expect(statusOf(cert('1', 'a'))).toBe('inForce');
    expect(statusOf(cert('1', 'a', { replacedBy: '2' }))).toBe('replaced');
    expect(
      statusOf(cert('1', 'a', { revoked: { by: 'olga', at: '2026-03-03', reason: 'x' } })),
    ).toBe('revoked');
    expect(correctionLink(cert('1', 'a'))).toBe(
      '/time/a/certificate/web?from=2026-03-01&to=2026-03-02&replaces=1',
    );
    expect(
      correctionLink(cert('1', 'a', { course: undefined, group: 'blue', title: 'SOC week' })),
    ).toBe('/time/a/training?from=2026-03-01&to=2026-03-02&replaces=1&group=blue&title=SOC+week');
    expect(correctionLink(cert('1', 'a', { course: undefined, path: 'soc' }))).toContain(
      'path=soc',
    );
  });
});
