import type { EventDraft } from '@/core';
import { accessModule } from '../access';
import { assessmentDrafts as a, assessmentModule } from '../assessment';
import { catalogDrafts as c, catalogModule } from '../catalog';
import { classroomDrafts as cl, classroomModule } from '../classroom';
import {
  competencyDrafts,
  competencyModule,
  ecsfFramework,
  ecsfItemId,
  ecsfSkills,
} from '../competency';
import { groupDrafts, groupsModule } from '../groups';
import { acme } from '../testing/org';
import { cyberTrainers, trainersDrafts as t, trainersModule } from '../trainers';
import { DEFAULT_SETTINGS, gameDrafts as g, gamificationModule, playerOf, TEACHING } from '.';

async function setup() {
  const h = await acme([
    groupsModule,
    accessModule,
    catalogModule,
    competencyModule,
    classroomModule,
    assessmentModule,
    trainersModule,
    gamificationModule,
  ]);
  const run = (draft: EventDraft) => h.runtime.dispatch(draft);
  const rewards = (user: string) =>
    playerOf(h.runtime.state, 'acme', user).rewards.map(
      (x) => `${x.reason}:${x.object?.kind}/${x.object?.id}:${x.xp}/${x.coins}`,
    );
  return { ...h, run, rewards };
}

describe('gamification: rewards for teaching', () => {
  it('pays for publishing a course or a path, once each', async () => {
    const h = await setup();
    await h.run(c.createCourse('tom', 'acme', 'web', { title: 'Web', classification: 'internal' }));
    await h.run(c.publishCourse('tom', 'acme', 'web'));
    await h.run(c.unpublishCourse('tom', 'acme', 'web'));
    await h.run(c.publishCourse('tom', 'acme', 'web'));
    await h.run(
      c.createPath('tom', 'acme', 'blue', {
        title: 'Blue',
        classification: 'internal',
        courses: ['web'],
      }),
    );
    await h.run(c.publishPath('tom', 'acme', 'blue'));
    expect(h.rewards('tom')).toEqual([
      'catalog.course.published:course/web:150/30',
      'catalog.path.published:path/blue:100/20',
    ]);
  });

  it('pays for rating the learners of a session, once per session', async () => {
    const h = await setup();
    await h.run(competencyDrafts.importFramework('olga', 'acme', ecsfFramework));
    await h.run(competencyDrafts.importFramework('olga', 'acme', ecsfSkills));
    await h.run(groupDrafts.create('tom', 'acme', 'blue', 'Blue team'));
    await h.run(groupDrafts.addMember('tom', 'acme', 'blue', 'sara'));
    await h.run(groupDrafts.addMember('tom', 'acme', 'blue', 'sam'));
    await h.run(
      cl.schedule('tom', 'acme', 's1', {
        title: 'Drill',
        groups: ['blue'],
        start: '2026-01-01T00:00:00.000Z',
        end: '2026-01-01T02:00:00.000Z',
        meeting: { kind: 'none' },
      }),
    );
    const pressure = ecsfItemId('soft', 'Work under pressure');
    for (const learner of ['sara', 'sam']) {
      await h.run(a.rate('tom', 'acme', 's1', { learner, ratings: { [pressure]: 3 } }));
    }
    expect(h.rewards('tom')).toEqual(['assessment.skills.rated:session/s1:40/10']);
  });

  it('pays trainers for micro-badges, achievements and grades, once each', async () => {
    const h = await setup();
    await h.run(t.importFramework('olga', 'acme', cyberTrainers));
    await h.run(t.enrol('olga', 'acme', 'tom', ['adam']));
    await h.run(t.awardBadge('tom', 'acme', 'tom', 'H1.1'));
    await h.run(t.revoke('adam', 'acme', 'tom', 'badge', 'H1.1'));
    await h.run(t.awardBadge('tom', 'acme', 'tom', 'H1.1'));
    await h.run(t.awardAchievement('adam', 'acme', 'tom', 'first-blood'));
    await h.run(t.awardGrade('olga', 'acme', 'tom', 1));
    expect(h.rewards('tom')).toEqual([
      'trainers.microbadge.awarded:microbadge/H1.1:30/5',
      'trainers.achievement.awarded:achievement/first-blood:75/15',
      'trainers.grade.awarded:grade/1:300/60',
    ]);
    // The coach who confirms earns nothing for it
    expect(h.rewards('adam')).toEqual([]);
  });

  it('follows the organisation’s amounts, and pays nothing set to zero', async () => {
    const h = await setup();
    const rewards = {
      ...DEFAULT_SETTINGS.rewards,
      'catalog.course.published': { xp: 0, coins: 0 },
    };
    await h.run(g.saveSettings('olga', 'acme', { ...DEFAULT_SETTINGS, rewards }));
    await h.run(c.createCourse('tom', 'acme', 'web', { title: 'Web', classification: 'internal' }));
    await h.run(c.publishCourse('tom', 'acme', 'web'));
    expect(h.rewards('tom')).toEqual([]);
    expect(TEACHING.every((type) => type in DEFAULT_SETTINGS.rewards)).toBe(true);
  });
});
