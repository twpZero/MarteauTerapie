import { generateSymmetricKey, open, seal, type EventDraft } from '@/core';
import { catalogModule } from '../catalog';
import { gamificationModule } from '../gamification';
import { groupsModule } from '../groups';
import { accessModule } from '../access';
import { competencyModule } from '../competency';
import { classroomModule } from '../classroom';
import { assessmentModule } from '../assessment';
import { checkinModule } from '../checkin';
import { acme } from '../testing/org';
import { classroomDrafts as c } from '../classroom';
import {
  certificateErrors,
  renewalsDue,
  repeatedTrainings,
  standingOf,
  standings,
  timekeepingDrafts as d,
  timekeepingModule,
  validUntil,
  type CertificatePayload,
} from '.';

const certificate = (to: string, more: Partial<CertificatePayload> = {}): CertificatePayload => ({
  title: 'First aid',
  sessions: ['s1'],
  from: to,
  to,
  minutes: 420,
  modality: 'inPerson',
  validYears: 1,
  ...more,
});

it('counts validity from the last day, by the calendar', () => {
  expect(validUntil({ to: '2026-01-07', validYears: 2 })).toBe('2028-01-07');
  expect(validUntil({ to: '2028-02-29', validYears: 1 })).toBe('2029-02-28');
  expect(validUntil({ to: '2026-01-07' })).toBeUndefined();
  expect(standingOf(undefined, '2026-01-01')).toBe('valid');
  expect(standingOf('2026-03-02', '2026-01-01')).toBe('valid');
  expect(standingOf('2026-03-01', '2026-01-01')).toBe('due');
  expect(standingOf('2026-01-01', '2026-01-01')).toBe('due');
  expect(standingOf('2025-12-31', '2026-01-01')).toBe('expired');
  expect(certificateErrors(certificate('2026-01-01', { validYears: 4 as never }))).toEqual([
    'validYears',
  ]);
});

it('says who has to do a training again, until it is planned or done', async () => {
  const h = await acme([
    groupsModule,
    accessModule,
    catalogModule,
    competencyModule,
    classroomModule,
    assessmentModule,
    checkinModule,
    gamificationModule,
    timekeepingModule,
  ]);
  const key = await generateSymmetricKey('test');
  h.runtime.useVault({
    seal: async (event) => seal(event.payload, key),
    open: async (_tenant, sealed) => open(sealed, key),
  });
  const run = (draft: EventDraft) => h.runtime.dispatch(draft);
  const NOW = Date.parse('2026-12-01T10:00:00.000Z');
  const everything = () => true;
  await run(d.certify('olga', 'acme', 'sara', certificate('2025-12-20')));
  await run(d.certify('olga', 'acme', 'sam', certificate('2025-10-01', { title: ' first AID ' })));
  await run(d.certify('olga', 'acme', 'sam', certificate('2026-11-01', { title: 'Phishing' })));
  const state = () => h.runtime.state;
  const aid = () => repeatedTrainings(state(), 'acme').find((t) => t.title === 'First aid')!;
  expect(repeatedTrainings(state(), 'acme')).toHaveLength(2);
  expect(aid().certificates).toHaveLength(2);
  const line = (people = ['sara', 'sam', 'tom']) =>
    standings(state(), 'acme', aid(), people, NOW).map((p) => [p.learner, p.standing, p.until]);
  expect(line()).toEqual([
    ['sara', 'due', '2026-12-20'],
    ['sam', 'expired', '2026-10-01'],
    ['tom', 'never', undefined],
  ]);
  const due = (now = NOW, sees: Parameters<typeof renewalsDue>[3] = everything) =>
    renewalsDue(state(), 'acme', now, sees).map((r) => [
      r.training.title,
      r.people.map((p) => p.learner),
    ]);
  expect(due()).toEqual([['First aid', ['sam', 'sara']]]);
  expect(due(NOW, (x) => x.learner === 'sara')).toEqual([['First aid', ['sara']]]);
  // Too early, then too late to keep asking
  expect(due(Date.parse('2026-07-01'))).toEqual([]);
  expect(due(Date.parse('2027-06-01'))).toEqual([]);

  // Planned again under the same name: nobody is asked any more
  await run(
    c.schedule('olga', 'acme', 's2', {
      title: 'First aid',
      start: '2026-12-10T09:00:00.000Z',
      end: '2026-12-10T16:00:00.000Z',
      meeting: { kind: 'none' },
      groups: [],
      learners: ['sam'],
    }),
  );
  expect(due()).toEqual([['First aid', ['sara']]]);
  expect(standings(state(), 'acme', aid(), ['sam'], NOW)[0]?.planned?.id).toBe('s2');
  // Done again
  await run(d.certify('olga', 'acme', 'sara', certificate('2026-11-30')));
  expect(due()).toEqual([]);
  expect(line(['sara'])).toEqual([['sara', 'valid', '2027-11-30']]);
});

it('knows a training by its courses when its title changed', async () => {
  const h = await acme([
    groupsModule,
    accessModule,
    catalogModule,
    competencyModule,
    classroomModule,
    assessmentModule,
    checkinModule,
    gamificationModule,
    timekeepingModule,
  ]);
  const key = await generateSymmetricKey('test');
  h.runtime.useVault({
    seal: async (event) => seal(event.payload, key),
    open: async (_tenant, sealed) => open(sealed, key),
  });
  const run = (draft: EventDraft) => h.runtime.dispatch(draft);
  const online = { sessions: [], courses: ['web'], validYears: 3 as const };
  await run(d.certify('olga', 'acme', 'sara', certificate('2025-12-20', online)));
  await run(
    d.certify('olga', 'acme', 'sam', certificate('2026-01-20', { ...online, title: 'Web 2' })),
  );
  expect(
    repeatedTrainings(h.runtime.state, 'acme').map((t) => [t.title, t.certificates.length]),
  ).toEqual([['Web 2', 2]]);
});
