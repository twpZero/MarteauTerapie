import type { EventDraft } from '@/core';
import { accessDrafts, accessModule } from '../access';
import { catalogDrafts as c, catalogModule } from '../catalog';
import { competencyDrafts as k, competencyModule, levelOf, SEED_FRAMEWORKS } from '../competency';
import { groupsModule } from '../groups';
import { tenancyDrafts } from '../tenancy';
import { acme } from '../testing/org';
import {
  awardOf,
  badgesHeld,
  compileRule,
  holds,
  levelOn,
  milestoneMet,
  recognitionDrafts as r,
  recognitionModule,
  tenantRecognition,
  type BadgeInput,
} from '.';

const badge = (
  criteria?: BadgeInput['criteria'],
  audience: BadgeInput['audience'] = 'everyone',
) => ({
  name: 'Net head',
  icon: '🛰',
  color: '#1a7f5a',
  audience,
  ...(criteria !== undefined ? { criteria } : {}),
});
const skill = (ref: string, min = 1) => ({ kind: 'competency', ref, min });

async function setup() {
  const h = await acme([
    groupsModule,
    accessModule,
    catalogModule,
    competencyModule,
    recognitionModule,
  ]);
  const run = (draft: EventDraft) => h.runtime.dispatch(draft);
  for (const f of SEED_FRAMEWORKS) await run(k.importFramework('olga', 'acme', f));
  const s = () => h.runtime.state;
  const t = () => tenantRecognition(s(), 'acme');
  const derived = (type: string) =>
    h.runtime
      .log()
      .filter((e) => e.event.type === type && e.status === 'applied' && e.derived)
      .map((e) => e.event);
  return { ...h, run, s, t, derived };
}
type H = Awaited<ReturnType<typeof setup>>;

/** tom's published course "c1" with one empty lesson "l1", open to the organisation. */
async function course(h: H, id = 'c1') {
  await h.run(c.createCourse('tom', 'acme', id, { title: id, classification: 'internal' }));
  await h.run(c.createLesson('tom', 'acme', id, `${id}-l1`, 'Lesson'));
  await h.run(c.publishCourse('tom', 'acme', id));
  await h.run(
    accessDrafts.grant(
      'tom',
      'acme',
      { kind: 'course', id },
      { to: { kind: 'tenant' }, permission: 'view' },
    ),
  );
}
const finish = (h: H, user: string, id = 'c1') =>
  h.run(c.completeLesson(user, 'acme', id, `${id}-l1`));

describe('recognition: badges', () => {
  it('awards a badge as soon as its criteria are met, with an explanation', async () => {
    const h = await setup();
    await h.run(r.saveBadge('tom', 'acme', 'net', badge(skill('networking', 2))));
    await h.run(k.grant('tina', 'acme', 'networking', 'sara', { level: 1 }));
    expect(holds(h.s(), 'acme', 'sara', 'net')).toBe(false);
    await h.run(k.grant('tina', 'acme', 'networking', 'sara', { level: 2 }));
    expect(awardOf(h.s(), 'acme', 'sara', 'net')).toMatchObject({ source: 'rule', by: 'sara' });
    const [award] = h.derived('recognition.badge.awarded');
    expect(award?.context.rule).toBe('recognition.badges-for-subject');
    expect(h.runtime.explain(award!.id).map((e) => e.type)).toEqual([
      'competency.granted',
      'recognition.badge.awarded',
    ]);
    // Awards are idempotent and survive a full replay.
    await h.run(k.grant('tina', 'acme', 'networking', 'sara', { level: 3 }));
    expect(h.derived('recognition.badge.awarded')).toHaveLength(1);
    const before = h.t().awards;
    await h.runtime.rebuild();
    expect(h.t().awards).toEqual(before);
  });

  it('awards members who already qualify when a badge is created or changed', async () => {
    const h = await setup();
    await h.run(k.grant('tom', 'acme', 'networking', 'sam', { level: 1 }));
    await h.run(k.grant('olga', 'acme', 'networking', 'tina', { level: 1 }));
    await h.run(r.saveBadge('tom', 'acme', 'net', badge(skill('networking'), 'learners')));
    expect(badgesHeld(h.s(), 'acme', 'sam')).toEqual(['net']);
    expect(badgesHeld(h.s(), 'acme', 'tina')).toEqual([]); // not a learner
    await h.run(r.saveBadge('tom', 'acme', 'net', badge(skill('networking'), 'everyone')));
    expect(badgesHeld(h.s(), 'acme', 'tina')).toEqual(['net']);
    expect(h.t().badges.net).toMatchObject({ createdBy: 'tom', audience: 'everyone' });
  });

  it('cascades: badges and counters can require other badges', async () => {
    const h = await setup();
    await course(h);
    await h.run(r.saveBadge('tom', 'acme', 'first', badge({ kind: 'completed', ref: 'c1' })));
    await h.run(
      r.saveBadge('tom', 'acme', 'collector', badge({ kind: 'badges', ref: '', min: 1 })),
    );
    await h.run(
      r.saveBadge('tom', 'acme', 'next', badge({ all: [{ kind: 'badge', ref: 'collector' }] })),
    );
    await finish(h, 'sara');
    expect(badgesHeld(h.s(), 'acme', 'sara').sort()).toEqual(['collector', 'first', 'next']);
    expect(
      h.derived('recognition.badge.awarded').map((e) => [e.object.id, e.context.rule]),
    ).toEqual([
      ['first', 'recognition.badges-for-actor'],
      ['collector', 'recognition.badges-for-subject'],
      ['next', 'recognition.badges-for-subject'],
    ]);
    expect(h.s().progress({ kind: 'badges', ref: '' }, { tenant: 'acme', user: 'sara' })).toBe(3);
  });

  it('lets reviewers award badges by hand and managers revoke them', async () => {
    const h = await setup();
    await h.run(r.saveBadge('tom', 'acme', 'mentor', badge(null, 'teachers')));
    expect(h.t().badges.mentor?.criteria).toBeUndefined();
    const refused = [
      r.award('sara', 'acme', 'mentor', 'sam'), // students do not review
      r.award('tom', 'acme', 'mentor', 'tom'), // not to oneself
      r.award('tom', 'acme', 'mentor', 'eve'), // not a member
      r.award('tom', 'acme', 'ghost', 'tina'),
      r.revoke('tom', 'acme', 'mentor', 'tina'), // not held yet
    ];
    for (const d of refused) await expect(h.run(d)).rejects.toThrow('Not allowed');
    await h.run(r.award('tom', 'acme', 'mentor', 'tina', 'Ran three workshops'));
    expect(awardOf(h.s(), 'acme', 'tina', 'mentor')).toMatchObject({
      by: 'tom',
      source: 'user',
      note: 'Ran three workshops',
    });
    await expect(h.run(r.award('adam', 'acme', 'mentor', 'tina'))).rejects.toThrow('Not allowed');
    await expect(h.run(r.revoke('sara', 'acme', 'mentor', 'tina'))).rejects.toThrow('Not allowed');
    await h.run(r.revoke('olga', 'acme', 'mentor', 'tina', 'Mistake'));
    expect(holds(h.s(), 'acme', 'tina', 'mentor')).toBe(false);
    expect(awardOf(h.s(), 'acme', 'tina', 'mentor')?.revoked).toMatchObject({ by: 'olga' });
    await h.run(r.award('adam', 'acme', 'mentor', 'tina'));
    expect(holds(h.s(), 'acme', 'tina', 'mentor')).toBe(true);
  });

  it('keeps revoked automatic badges revoked, and skips archived badges', async () => {
    const h = await setup();
    await h.run(r.saveBadge('tom', 'acme', 'net', badge(skill('networking'))));
    await h.run(k.grant('tom', 'acme', 'networking', 'sara', { level: 1 }));
    await h.run(r.revoke('tom', 'acme', 'net', 'sara'));
    await h.run(k.grant('tom', 'acme', 'networking', 'sara', { level: 2 }));
    await h.run(r.saveBadge('tom', 'acme', 'net', badge(skill('networking', 2))));
    expect(holds(h.s(), 'acme', 'sara', 'net')).toBe(false);

    await h.run(r.archiveBadge('tom', 'acme', 'net'));
    await expect(h.run(r.archiveBadge('tom', 'acme', 'net'))).rejects.toThrow('Not allowed');
    await h.run(k.grant('tom', 'acme', 'networking', 'sam', { level: 2 }));
    expect(holds(h.s(), 'acme', 'sam', 'net')).toBe(false);
    await expect(h.run(r.award('tom', 'acme', 'net', 'sam'))).rejects.toThrow('Not allowed');
    await h.run(r.restoreBadge('tom', 'acme', 'net'));
    expect(holds(h.s(), 'acme', 'sam', 'net')).toBe(true); // placed on restore
  });

  it('validates badges', async () => {
    const h = await setup();
    const bad: [Partial<BadgeInput>, string][] = [
      [{ icon: '' }, 'icon must be one to four characters'],
      [{ color: 'green' }, 'color must look like'],
      [{ audience: 'robots' as never }, 'audience must be'],
      [{ criteria: { kind: 1 } as never }, 'criteria has invalid requirements'],
      [{ name: ' ' }, 'name is required'],
    ];
    for (const [patch, message] of bad) {
      await expect(
        h.run(r.saveBadge('tom', 'acme', 'b', { ...badge(), ...patch } as BadgeInput)),
      ).rejects.toThrow(message);
    }
    await expect(h.run(r.saveBadge('sara', 'acme', 'b', badge()))).rejects.toThrow('Not allowed');
  });
});

describe('recognition: levels and milestones', () => {
  const track = {
    name: 'Defender',
    audience: 'learners' as const,
    steps: [
      { id: 's1', name: 'Novice', requires: skill('log-analysis') },
      { id: 's2', name: 'Practitioner', requires: skill('incident-handling') },
      { id: 's3', name: 'Expert', requires: skill('forensics', 2) },
    ],
  };

  it('climbs level tracks step by step, never down', async () => {
    const h = await setup();
    await h.run(k.grant('tom', 'acme', 'log-analysis', 'sam', { level: 1 }));
    await h.run(r.saveTrack('tom', 'acme', 'def', track));
    expect(levelOn(h.s(), 'acme', 'sam', 'def')).toBe(1); // placed on creation

    // Two steps at once: one event per step.
    await h.run(k.grant('tom', 'acme', 'forensics', 'sara', { level: 2 }));
    expect(levelOn(h.s(), 'acme', 'sara', 'def')).toBe(0); // steps are climbed in order
    await h.run(k.grant('tom', 'acme', 'log-analysis', 'sara', { level: 1 }));
    expect(levelOn(h.s(), 'acme', 'sara', 'def')).toBe(1);
    await h.run(k.grant('tom', 'acme', 'incident-handling', 'sara', { level: 1 }));
    expect(levelOn(h.s(), 'acme', 'sara', 'def')).toBe(3);
    expect(
      h
        .derived('recognition.level.reached')
        .filter((e) => e.actor === 'sara')
        .map((e) => (e.payload as { name: string }).name),
    ).toEqual(['Novice', 'Practitioner', 'Expert']);
    expect(
      h.s().progress({ kind: 'level', ref: 'def', min: 2 }, { tenant: 'acme', user: 'sara' }),
    ).toBe(3);

    await h.run(k.revoke('olga', 'acme', 'log-analysis', 'sara'));
    expect(levelOn(h.s(), 'acme', 'sara', 'def')).toBe(3);
    // Teachers are not in this track's audience.
    await h.run(k.grant('olga', 'acme', 'log-analysis', 'tina', { level: 1 }));
    expect(levelOn(h.s(), 'acme', 'tina', 'def')).toBe(0);

    await h.run(r.archiveTrack('tom', 'acme', 'def'));
    await h.run(k.grant('tom', 'acme', 'incident-handling', 'sam', { level: 1 }));
    expect(levelOn(h.s(), 'acme', 'sam', 'def')).toBe(1);
    await h.run(r.restoreTrack('tom', 'acme', 'def'));
    expect(levelOn(h.s(), 'acme', 'sam', 'def')).toBe(2);
  });

  it('validates tracks', async () => {
    const h = await setup();
    await expect(h.run(r.saveTrack('tom', 'acme', 'x', { ...track, steps: [] }))).rejects.toThrow(
      'steps must be a list',
    );
    await expect(
      h.run(
        r.saveTrack('tom', 'acme', 'x', {
          ...track,
          steps: [track.steps[0]!, { ...track.steps[1]!, id: 's1', requires: null as never }],
        }),
      ),
    ).rejects.toThrow(/step 2 requires is required; step 2 id is used twice/);
  });

  it('computes milestones that content can require, and refuses cycles', async () => {
    const h = await setup();
    await course(h);
    await h.run(
      r.saveMilestone('tom', 'acme', 'ready', {
        name: 'Recon ready',
        requires: { all: [skill('networking'), { kind: 'completed', ref: 'c1' }] },
      }),
    );
    await course(h, 'c2');
    await h.run(
      c.updateCourse('tom', 'acme', 'c2', {
        title: 'c2',
        requires: { kind: 'milestone', ref: 'ready' },
      }),
    );
    await expect(finish(h, 'sara', 'c2')).rejects.toThrow('Not allowed');
    await finish(h, 'sara');
    await h.run(k.grant('tom', 'acme', 'networking', 'sara', { level: 1 }));
    expect(milestoneMet(h.s(), 'acme', 'sara', 'ready')).toBe(true);
    await finish(h, 'sara', 'c2');

    await h.run(
      r.saveMilestone('tom', 'acme', 'later', {
        name: 'Later',
        requires: { kind: 'milestone', ref: 'ready' },
      }),
    );
    await expect(
      h.run(
        r.saveMilestone('tom', 'acme', 'ready', {
          name: 'Loop',
          requires: { kind: 'milestone', ref: 'later' },
        }),
      ),
    ).rejects.toThrow('Not allowed');
    await expect(
      h.run(r.saveMilestone('tom', 'acme', 'x', { name: 'x', requires: null as never })),
    ).rejects.toThrow('requires is required');
    await h.run(r.removeMilestone('tom', 'acme', 'later'));
    expect(h.t().milestones.later).toBeUndefined();
    expect(milestoneMet(h.s(), 'acme', 'sara', 'later')).toBe(false);
    await expect(h.run(r.removeMilestone('tom', 'acme', 'later'))).rejects.toThrow('Not allowed');
  });
});

describe('recognition: organisation rules', () => {
  it('runs rules written by the organisation, from the moment they are saved', async () => {
    const h = await setup();
    await course(h);
    await h.run(r.saveBadge('tom', 'acme', 'finisher', badge(null)));
    await finish(h, 'sam');
    await h.run(
      r.saveRule('tom', 'acme', 'r1', {
        description: 'Finishing c1 counts for networking',
        trigger: 'catalog.course.completed',
        object: 'c1',
        grants: [
          { kind: 'competency', ref: 'networking', level: 0, points: 15 },
          { kind: 'badge', ref: 'finisher' },
        ],
      }),
    );
    await finish(h, 'sara');
    expect(levelOf(h.s(), 'acme', 'sara', 'networking')).toBe(1);
    expect(holds(h.s(), 'acme', 'sara', 'finisher')).toBe(true);
    expect(holds(h.s(), 'acme', 'sam', 'finisher')).toBe(false); // before the rule existed
    const [grant] = h.derived('competency.granted');
    expect(grant?.context.rule).toBe('recognition.custom.acme.r1');

    // Disabled and removed rules stop; replay agrees.
    await h.run(
      r.saveRule('tom', 'acme', 'r1', {
        description: 'Off',
        enabled: false,
        trigger: 'catalog.course.completed',
        grants: [{ kind: 'badge', ref: 'finisher' }],
      }),
    );
    await course(h, 'c2');
    await finish(h, 'sam', 'c2');
    expect(holds(h.s(), 'acme', 'sam', 'finisher')).toBe(false);
    await h.run(r.removeRule('tom', 'acme', 'r1'));
    expect(h.t().rules).toEqual({});
    const awards = h.t().awards;
    await h.runtime.rebuild();
    expect(h.t().awards).toEqual(awards);
  });

  it('only applies to its own organisation and refuses unknown grants', async () => {
    const h = await setup();
    await h.run(r.saveBadge('tom', 'acme', 'b', badge(null)));
    const rule = {
      description: 'Any member who gets a badge earns points',
      trigger: 'recognition.badge.awarded',
      grants: [{ kind: 'competency' as const, ref: 'osint', level: 1, points: 0 }],
    };
    await h.run(r.saveRule('tom', 'acme', 'r2', rule));
    await h.run(r.award('tom', 'acme', 'b', 'sara'));
    expect(levelOf(h.s(), 'acme', 'sara', 'osint')).toBe(1);
    expect(compileRule('other', { ...rule, id: 'r2', enabled: true, createdBy: 'x' }).when).toEqual(
      {
        type: 'recognition.badge.awarded',
        'context.tenant': 'other',
      },
    );

    const refused: [EventDraft, string][] = [
      [r.saveRule('sara', 'acme', 'x', rule), 'Not allowed'],
      [
        r.saveRule('tom', 'acme', 'x', { ...rule, trigger: 'tenancy.tenant.created' }),
        'unknown trigger',
      ],
      [r.saveRule('tom', 'acme', 'x', { ...rule, grants: [] }), 'grants must be a list'],
      [
        r.saveRule('tom', 'acme', 'x', { ...rule, grants: [{ kind: 'badge', ref: 'ghost' }] }),
        'Not allowed',
      ],
      [
        r.saveRule('tom', 'acme', 'x', {
          ...rule,
          grants: [{ kind: 'competency', ref: 'osint', level: 9, points: 0 }],
        }),
        'Not allowed',
      ],
      [
        r.saveRule('tom', 'acme', 'x', {
          ...rule,
          grants: [{ kind: 'competency', ref: 'osint', level: 0, points: 0 }],
        }),
        'grants a level',
      ],
      [
        r.saveRule('tom', 'acme', 'x', { ...rule, grants: [{ kind: 'xp' } as never] }),
        'must grant',
      ],
      [r.removeRule('tom', 'acme', 'ghost'), 'Not allowed'],
    ];
    for (const [d, message] of refused) await expect(h.run(d)).rejects.toThrow(message);
  });

  it('places people who join later', async () => {
    const h = await setup();
    await h.run(r.saveBadge('tom', 'acme', 'welcome', badge({ all: [] })));
    expect(badgesHeld(h.s(), 'acme', 'sara')).toEqual(['welcome']);
    await h.user('nina');
    await h.run(
      tenancyDrafts.invite('olga', 'acme', {
        code: 'invite-nina-code',
        roles: ['student'],
        affiliation: 'internal',
      }),
    );
    await h.run(tenancyDrafts.join('nina', 'acme', 'invite-nina-code'));
    expect(badgesHeld(h.s(), 'acme', 'nina')).toEqual(['welcome']);
  });
});
