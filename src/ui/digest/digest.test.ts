import {
  generateSymmetricKey,
  open,
  seal,
  type EventDraft,
  type PayloadVault,
  type SymmetricKey,
} from '@/core';
import { accessModule } from '@/modules/access';
import { assessmentDrafts as a, assessmentModule } from '@/modules/assessment';
import { catalogModule } from '@/modules/catalog';
import { classroomDrafts as c, classroomModule } from '@/modules/classroom';
import {
  competencyDrafts as d,
  competencyModule,
  ecsfFramework,
  ecsfItemId,
  ecsfSkills,
  SEED_FRAMEWORKS,
} from '@/modules/competency';
import { feedbackDrafts as f, feedbackModule, relationOf } from '@/modules/feedback';
import { groupDrafts, groupsModule } from '@/modules/groups';
import { recognitionDrafts as r, recognitionModule } from '@/modules/recognition';
import { acme } from '@/modules/testing/org';
import { digestOf, isEmpty, VISIT_GAP, visitSince } from './digest';

const vault = (key: SymmetricKey): PayloadVault => ({
  seal: async (event) => seal(event.payload, key),
  open: async (_tenant, sealed) => open(sealed, key),
});

const pressure = ecsfItemId('soft', 'Work under pressure');

async function setup() {
  const h = await acme([
    groupsModule,
    accessModule,
    catalogModule,
    competencyModule,
    classroomModule,
    assessmentModule,
    recognitionModule,
    feedbackModule,
  ]);
  h.runtime.useVault(vault(await generateSymmetricKey('k')));
  const run = (draft: EventDraft) => h.runtime.dispatch(draft);
  for (const fw of SEED_FRAMEWORKS) await run(d.importFramework('olga', 'acme', fw));
  await run(d.importFramework('olga', 'acme', ecsfFramework));
  await run(d.importFramework('olga', 'acme', ecsfSkills));
  await run(groupDrafts.create('tom', 'acme', 'blue', 'Blue team'));
  await run(groupDrafts.addMember('tom', 'acme', 'blue', 'sara'));
  await run(
    c.schedule('tom', 'acme', 's1', {
      title: 'Drill',
      groups: ['blue'],
      start: '2026-01-01T00:00:00.000Z',
      end: '2026-01-01T02:00:00.000Z',
      meeting: { kind: 'none' },
    }),
  );
  await run(
    r.saveBadge('tom', 'acme', 'star', {
      name: 'Star',
      icon: '⭐',
      color: '#1a7f5a',
      audience: 'everyone',
    }),
  );
  const now = () => h.runtime.log().at(-1)!.event.time;
  return {
    ...h,
    run,
    now,
    digest: (since: string) => digestOf(h.runtime.state, 'acme', 'sara', since),
  };
}

describe('digest since the last visit', () => {
  it('gathers points, ratings, badges, reviews and records after the visit only', async () => {
    const h = await setup();
    await h.run(d.grant('tom', 'acme', 'networking', 'sara', { points: 5 }));
    const since = h.now();
    expect(isEmpty(h.digest(since))).toBe(true);

    await h.run(d.grant('tom', 'acme', 'networking', 'sara', { points: 25 }));
    await h.run(d.grant('tom', 'acme', 'linux', 'sara', { points: 40 }));
    await h.run(a.rate('tom', 'acme', 's1', { learner: 'sara', ratings: { [pressure]: 3 } }));
    await h.run(r.award('tom', 'acme', 'star', 'sara'));
    await h.run(
      f.open('sara', 'acme', 'q1', {
        kind: 'skill',
        title: 'My capture',
        competency: 'networking',
        reviewers: ['tom'],
        criteria: ['Accuracy'],
      }),
    );
    await h.run(
      f.review('tom', 'acme', 'q1', {
        user: 'sara',
        relation: relationOf(h.runtime.state, 'acme', 'tom', 'sara'),
        ratings: [5],
      }),
    );
    await h.run(c.mark('tom', 'acme', 's1', { learner: 'sara', status: 'present' }));
    await h.run(c.mark('tom', 'acme', 's1', { learner: 'sam', status: 'present' }));

    const digest = h.digest(since);
    expect(isEmpty(digest)).toBe(false);
    // Most points first; the ratings' points count with their skill
    expect(digest.skills.map((s) => [s.competency.id, s.points])).toEqual([
      ['linux', 40],
      ['networking', 25],
      [pressure, 20],
    ]);
    expect(digest.ratings).toBe(1);
    expect(digest.badges.map((b) => b.badge)).toEqual(['star']);
    expect(digest.reviews.map((x) => x.from)).toEqual(['tom']);
    expect(digest.records).toBe(1);

    // Nothing after the latest event
    expect(isEmpty(h.digest(h.now()))).toBe(true);
    // A revoked badge isn't news any more
    await h.run(r.revoke('tom', 'acme', 'star', 'sara'));
    expect(h.digest(since).badges).toEqual([]);
  });

  it('starts what is new at the end of the previous visit', () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    };
    const t0 = Date.parse('2026-01-01T09:00:00.000Z');
    // First visit: nothing to compare with
    expect(visitSince(storage, 'v', t0)).toBeUndefined();
    // Back within the same visit: still nothing
    expect(visitSince(storage, 'v', t0 + 60_000)).toBeUndefined();
    // Back the next day: since the end of the first visit, and it stays put during the visit
    const t1 = t0 + 24 * 3_600_000;
    const since = new Date(t0 + 60_000).toISOString();
    expect(visitSince(storage, 'v', t1)).toBe(since);
    expect(visitSince(storage, 'v', t1 + VISIT_GAP)).toBe(since);
    // A gap longer than a visit moves it on
    expect(visitSince(storage, 'v', t1 + 2 * VISIT_GAP + 1)).toBe(
      new Date(t1 + VISIT_GAP).toISOString(),
    );
  });
});
