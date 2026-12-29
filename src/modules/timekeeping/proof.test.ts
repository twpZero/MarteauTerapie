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
import {
  certificateErrors,
  lastChoices,
  proofErrors,
  requestErrors,
  timekeepingDrafts as d,
  timekeepingModule,
  timekeepingOf,
  unproven,
} from '.';

const token = `eyJ9.${'k'.repeat(43)}.${'s'.repeat(86)}`;

it('keeps the proof of a certificate, from those who sign only', async () => {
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
  const signed = await run(
    d.certify('olga', 'acme', 'sara', {
      title: 'Drill',
      sessions: ['s1'],
      from: '2026-01-07',
      to: '2026-01-07',
      minutes: 60,
      modality: 'inPerson',
      certification: 'RS5801',
    }),
  );
  expect(unproven(h.runtime.state, 'acme').map((c) => c.id)).toEqual([signed.id]);
  expect(lastChoices(h.runtime.state, 'acme', ' drill')).toEqual({ certification: 'RS5801' });
  expect(lastChoices(h.runtime.state, 'acme', 'Other')).toEqual({});

  const proof = { certificate: signed.id, token, credential: { id: 'urn:x' } };
  await expect(run(d.prove('sara', 'acme', 'sara', proof))).rejects.toThrow(/Not allowed/);
  // Said to be about someone else: it changes nothing
  await run(d.prove('olga', 'acme', 'sam', proof));
  expect(unproven(h.runtime.state, 'acme')).toHaveLength(1);
  await run(d.prove('olga', 'acme', 'sara', proof));
  expect(unproven(h.runtime.state, 'acme')).toEqual([]);
  expect(timekeepingOf(h.runtime.state, 'acme').certificates[signed.id]?.proof?.token).toBe(token);
});

it('checks codes and proofs', () => {
  expect(certificateErrors({ certification: 'RNCP37989' })).not.toContain('certification');
  for (const certification of ['37989', 'RNCP', 'rncp37989', 7])
    expect(certificateErrors({ certification })).toContain('certification');
  expect(requestErrors({ certification: 'x' })).toContain('certification');
  expect(proofErrors({ certificate: 'c', token, credential: {} })).toEqual([]);
  expect(proofErrors({ token: 'a.b.c', credential: [] })).toEqual([
    'certificate',
    'token',
    'credential',
  ]);
  expect(proofErrors({ certificate: 'c', token, credential: { x: 'x'.repeat(33_000) } })).toEqual([
    'too large',
  ]);
  expect(proofErrors(undefined)).toHaveLength(3);
});
