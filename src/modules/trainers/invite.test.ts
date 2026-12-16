import type { EventDraft } from '@/core';
import { accessModule, canAccess } from '../access';
import { catalogDrafts as c, catalogModule } from '../catalog';
import { groupsModule } from '../groups';
import { memberOf, tenancyDrafts as t } from '../tenancy';
import { acme } from '../testing/org';
import { activeTrainer, cyberTrainers, trainersDrafts as d, trainersModule } from '.';

async function setup() {
  const h = await acme([groupsModule, accessModule, catalogModule, trainersModule]);
  const run = (draft: EventDraft) => h.runtime.dispatch(draft);
  await run(d.importFramework('olga', 'acme', cyberTrainers));
  return { ...h, run, trainer: (id: string) => activeTrainer(h.runtime.state, 'acme', id) };
}

const invite = (
  code: string,
  trainer: boolean,
  affiliation: 'internal' | 'external' = 'external',
) => ({ code, roles: ['teacher' as const], affiliation, ...(trainer ? { trainer } : {}) });

describe('trainer invites', () => {
  it('enrols whoever joins with a trainer invite, internal or external', async () => {
    const h = await setup();
    await h.run(t.invite('olga', 'acme', invite('trainer-ext-01', true, 'external')));
    await h.run(t.join('eve', 'acme', 'trainer-ext-01'));
    expect(memberOf(h.runtime.state, 'acme', 'eve')).toMatchObject({
      roles: ['teacher'],
      affiliation: 'external',
      invite: 'trainer-ext-01',
    });
    expect(h.trainer('eve')).toMatchObject({ coaches: [] });
    const enrolled = h.runtime
      .log()
      .filter((e) => e.event.type === 'trainers.trainer.enrolled' && e.derived);
    expect(enrolled.map((e) => [e.event.actor, e.event.object.id])).toEqual([['eve', 'eve']]);

    // An external trainer creates content for any audience, and keeps seeing it
    await h.run(
      c.createCourse('eve', 'acme', 'forensics', {
        title: 'Forensics',
        classification: 'internal',
      }),
    );
    expect(
      canAccess(h.runtime.state, 'acme', 'eve', { kind: 'course', id: 'forensics' }, 'edit'),
    ).toBe(true);
  });

  it('enrols nobody else, and only people running the programme make trainer invites', async () => {
    const h = await setup();
    await h.run(t.invite('olga', 'acme', invite('teacher-only-1', false)));
    await h.run(t.join('eve', 'acme', 'teacher-only-1'));
    expect(h.trainer('eve')).toBeUndefined();
    // Nobody enrols themselves by hand, even with the right invite
    await expect(h.run(d.enrol('eve', 'acme', 'eve', []))).rejects.toThrow('Not allowed');
    // Teachers may only invite students; a trainer invite makes a teacher
    await expect(h.run(t.invite('tom', 'acme', invite('by-teacher-01', true)))).rejects.toThrow(
      'Not allowed',
    );
    await expect(
      h.run(
        t.invite('olga', 'acme', {
          code: 'student-trainer',
          roles: ['student'],
          affiliation: 'internal',
          trainer: true,
        }),
      ),
    ).rejects.toThrow('a trainer invite makes a teacher');
  });
});
