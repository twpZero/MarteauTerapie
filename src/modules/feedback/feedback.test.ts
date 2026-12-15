import type { EventDraft } from '@/core';
import { accessDrafts, accessModule } from '../access';
import { catalogDrafts as c, catalogModule } from '../catalog';
import {
  competencyDrafts as k,
  competencyModule,
  SEED_FRAMEWORKS,
  standingOf,
} from '../competency';
import { groupDrafts as g, groupsModule } from '../groups';
import { holds, recognitionDrafts as r, recognitionModule } from '../recognition';
import { acme } from '../testing/org';
import {
  averageRating,
  consolidate,
  criterionAverages,
  DEFAULT_SETTINGS,
  feedbackDrafts as f,
  feedbackModule,
  received,
  relationOf,
  requestOf,
  requestsToAnswer,
  reviewCount,
  reviewsOf,
  type RequestInput,
  type Review,
} from '.';

async function setup() {
  const h = await acme([
    groupsModule,
    accessModule,
    catalogModule,
    competencyModule,
    recognitionModule,
    feedbackModule,
  ]);
  const run = (draft: EventDraft) => h.runtime.dispatch(draft);
  for (const fw of SEED_FRAMEWORKS) await run(k.importFramework('olga', 'acme', fw));
  const s = () => h.runtime.state;
  const derived = (type: string) =>
    h.runtime
      .log()
      .filter((e) => e.event.type === type && e.status === 'applied' && e.derived)
      .map((e) => e.event);
  return { ...h, run, s, derived };
}
type H = Awaited<ReturnType<typeof setup>>;

const ask = (over: Partial<RequestInput> = {}): RequestInput => ({
  kind: 'skill',
  title: 'My packet capture analysis',
  competency: 'networking',
  reviewers: ['tom', 'tina', 'sam'],
  criteria: ['Accuracy', 'Clarity'],
  ...over,
});
const review = (h: H, who: string, ratings: number[], id = 'q1', user = 'sara') =>
  h.run(
    f.review(who, 'acme', id, {
      user,
      relation: relationOf(h.s(), 'acme', who, user),
      ratings,
    }),
  );
const points = (h: H, user = 'sara', skill = 'networking') =>
  standingOf(h.s(), 'acme', user, skill).points;

describe('feedback: requests and consolidation', () => {
  it('turns closed reviews into weighted aptitude points, once, and explains them', async () => {
    const h = await setup();
    await h.run(f.open('sara', 'acme', 'q1', ask({ message: 'Be honest' })));
    expect(requestsToAnswer(h.s(), 'acme', 'tom').map((x) => x.request.id)).toEqual(['q1']);
    expect(requestsToAnswer(h.s(), 'acme', 'xena')).toEqual([]);

    await review(h, 'tom', [5, 5]);
    await review(h, 'tina', [4, 4]);
    await review(h, 'sam', [3, 3]);
    expect(reviewsOf(h.s(), 'acme', 'q1').map((x) => x.relation)).toEqual([
      'teacher',
      'teacher',
      'peer',
    ]);
    expect(requestsToAnswer(h.s(), 'acme', 'tom')[0]?.answered).toBe(true);
    expect(points(h)).toBe(0);

    await h.run(f.close('sara', 'acme', 'q1'));
    // (2×5 + 2×4 + 1×3) / 5 = 4.2 → 20 × 3.2 / 4 = 16
    expect(points(h)).toBe(16);
    const [adjusted] = h.derived('competency.points.adjusted');
    expect(adjusted).toMatchObject({
      actor: 'sara',
      object: { kind: 'competency', id: 'networking' },
      payload: { user: 'sara', delta: 16, request: 'q1', score: 4.2, count: 3 },
      context: { rule: 'feedback.consolidate' },
    });
    expect(h.runtime.explain(adjusted!.id).map((e) => e.type)).toEqual([
      'feedback.request.closed',
      'competency.points.adjusted',
    ]);

    // Closed: no more reviews, no second close, same result after a rebuild
    await expect(review(h, 'adam', [1, 1])).rejects.toThrow('Not allowed');
    await expect(h.run(f.close('sara', 'acme', 'q1'))).rejects.toThrow('Not allowed');
    await h.runtime.rebuild();
    expect(points(h)).toBe(16);
  });

  it('gives nothing below the minimum number of reviews or without a skill', async () => {
    const h = await setup();
    await h.run(f.open('sara', 'acme', 'q1', ask()));
    await review(h, 'tom', [5, 5]);
    await h.run(f.close('sara', 'acme', 'q1'));
    await h.run(
      f.open('sam', 'acme', 'q2', {
        kind: 'work',
        title: 'Write-up',
        open: true,
        criteria: ['Overall'],
      }),
    );
    for (const who of ['tom', 'tina', 'sara']) await review(h, who, [5], 'q2', 'sam');
    await h.run(f.close('sam', 'acme', 'q2'));
    expect(h.derived('competency.points.adjusted')).toEqual([]);
  });

  it('only lets invited members review, once each, with their true relation', async () => {
    const h = await setup();
    await h.run(g.create('tom', 'acme', 'blue', 'Blue team'));
    await h.run(g.addMember('tom', 'acme', 'blue', 'xena'));
    await h.run(f.open('sara', 'acme', 'q1', ask({ reviewers: ['tom'], groups: ['blue'] })));

    await expect(review(h, 'sam', [3, 3])).rejects.toThrow('Not allowed'); // not invited
    await expect(review(h, 'sara', [5, 5])).rejects.toThrow('Not allowed'); // herself
    await expect(review(h, 'eve', [5, 5])).rejects.toThrow('Not allowed'); // not a member
    const lying = f.review('xena', 'acme', 'q1', {
      user: 'sara',
      relation: 'teacher',
      ratings: [5, 5],
    });
    await expect(h.run(lying)).rejects.toThrow('Not allowed');
    const short = f.review('tom', 'acme', 'q1', {
      user: 'sara',
      relation: 'teacher',
      ratings: [5],
    });
    await expect(h.run(short)).rejects.toThrow('Not allowed');
    await expect(review(h, 'tom', [6, 0])).rejects.toThrow(
      /rating 1 must be a whole number from 1 to 5/,
    );

    await review(h, 'xena', [2, 2]); // through the group
    await review(h, 'tom', [3, 3]);
    await review(h, 'tom', [4, 5]); // updated
    expect(reviewsOf(h.s(), 'acme', 'q1')).toHaveLength(2);
    expect(
      criterionAverages(requestOf(h.s(), 'acme', 'q1')!, reviewsOf(h.s(), 'acme', 'q1')),
    ).toEqual([3, 3.5]);

    // Only the requester or an admin closes
    await expect(h.run(f.close('tom', 'acme', 'q1'))).rejects.toThrow('Not allowed');
    await h.run(f.close('adam', 'acme', 'q1'));
    expect(requestOf(h.s(), 'acme', 'q1')).toMatchObject({ status: 'closed', closedBy: 'adam' });
  });

  it('refuses malformed or impossible requests', async () => {
    const h = await setup();
    const cases: [RequestInput, string | RegExp][] = [
      [ask({ kind: 'nope' as never }), 'kind must be skill, teaching or work'],
      [ask({ title: ' ' }), 'title is required'],
      [ask({ competency: undefined }), 'a skill request needs a competency'],
      [ask({ link: 'javascript:alert(1)' }), 'link must be a web address'],
      [ask({ criteria: [] }), 'criteria must be 1 to 6 different names'],
      [ask({ criteria: ['A', 'a'] }), 'criteria must be 1 to 6 different names'],
      [ask({ reviewers: [], groups: [] }), 'Not allowed'], // nobody to answer
      [ask({ reviewers: ['sara'] }), 'Not allowed'], // herself
      [ask({ reviewers: ['eve'] }), 'Not allowed'], // not a member
      [ask({ competency: 'nope' }), 'Not allowed'],
      [ask({ groups: ['nope'] }), 'Not allowed'],
      [ask({ kind: 'teaching', course: 'nope' }), 'Not allowed'],
    ];
    for (const [input, message] of cases) {
      await expect(h.run(f.open('sara', 'acme', 'q1', input))).rejects.toThrow(message);
    }
    await expect(h.run(f.open('eve', 'acme', 'q1', ask()))).rejects.toThrow('Not allowed');
    await h.run(f.open('sara', 'acme', 'q1', ask()));
    await expect(h.run(f.open('sara', 'acme', 'q1', ask()))).rejects.toThrow('Not allowed');
  });
});

describe('feedback: consolidation maths', () => {
  const rev = (reviewer: string, relation: Review['relation'], ratings: number[]): Review => ({
    reviewer,
    relation,
    ratings,
    comment: '',
    at: '',
    event: reviewer,
  });

  it('leaves out the highest and lowest review from five on', () => {
    const reviews = [
      rev('a', 'peer', [1]),
      rev('b', 'peer', [4]),
      rev('c', 'peer', [4]),
      rev('d', 'peer', [4]),
      rev('e', 'peer', [5]),
    ];
    expect(consolidate(reviews, DEFAULT_SETTINGS)).toEqual({
      count: 5,
      enough: true,
      score: 4,
      points: 15,
      trimmed: 2,
    });
  });

  it('falls back to a plain average when every weight is zero, and handles no review', () => {
    const settings = {
      ...DEFAULT_SETTINGS,
      minReviews: 1,
      weights: { peer: 0, learner: 0, teacher: 0 },
    };
    expect(consolidate([rev('a', 'peer', [2]), rev('b', 'peer', [4])], settings).score).toBe(3);
    expect(consolidate([], settings)).toMatchObject({
      count: 0,
      enough: false,
      score: 0,
      points: 0,
    });
  });
});

describe('feedback: settings', () => {
  it('lets admins change the minimum, the points and the weights', async () => {
    const h = await setup();
    const settings = { minReviews: 1, maxPoints: 40, weights: { peer: 1, learner: 1, teacher: 1 } };
    await expect(h.run(f.saveSettings('tom', 'acme', settings))).rejects.toThrow('Not allowed');
    await expect(
      h.run(
        f.saveSettings('olga', 'acme', {
          ...settings,
          minReviews: 0,
          weights: { peer: 1 } as never,
        }),
      ),
    ).rejects.toThrow(/minReviews must be a whole number from 1 to 20; weight of learner/);
    await h.run(f.saveSettings('olga', 'acme', settings));
    await h.run(f.open('sara', 'acme', 'q1', ask()));
    await review(h, 'sam', [4, 4]);
    await h.run(f.close('sara', 'acme', 'q1'));
    expect(points(h)).toBe(30);
  });
});

describe('feedback: course ratings and teacher badges', () => {
  async function course(h: H) {
    await h.run(
      c.createCourse('tom', 'acme', 'c1', { title: 'Recon', classification: 'internal' }),
    );
    await h.run(c.createLesson('tom', 'acme', 'c1', 'l1', 'Lesson'));
    await h.run(c.publishCourse('tom', 'acme', 'c1'));
    await h.run(
      accessDrafts.grant(
        'tom',
        'acme',
        { kind: 'course', id: 'c1' },
        { to: { kind: 'tenant' }, permission: 'view' },
      ),
    );
  }
  const rate = (h: H, who: string, rating: number) =>
    h.run(
      f.rateCourse(who, 'acme', 'c1', {
        user: 'tom',
        relation: relationOf(h.s(), 'acme', who, 'tom'),
        rating,
      }),
    );

  it('counts learner ratings and peer reviews towards a teacher badge', async () => {
    const h = await setup();
    await course(h);
    await h.run(
      r.saveBadge('olga', 'acme', 'mentor', {
        name: 'Mentor',
        icon: '🧭',
        color: '#1a7f5a',
        audience: 'teachers',
        criteria: {
          all: [
            { kind: 'reviewsFromPeers', ref: '', min: 1 },
            { kind: 'reviewsFromLearners', ref: '', min: 2 },
            { kind: 'rating', ref: '', min: 4 },
          ],
        },
      }),
    );

    await expect(rate(h, 'sara', 5)).rejects.toThrow('Not allowed'); // not finished yet
    await h.run(c.completeLesson('sara', 'acme', 'c1', 'l1'));
    await h.run(c.completeLesson('sam', 'acme', 'c1', 'l1'));
    await rate(h, 'sara', 5);
    await rate(h, 'sam', 3);
    await rate(h, 'sam', 4); // updated
    expect(reviewCount(h.s(), 'acme', 'tom', 'learner')).toBe(2);
    expect(holds(h.s(), 'acme', 'tom', 'mentor')).toBe(false);

    await h.run(
      f.open('tom', 'acme', 'q9', {
        kind: 'teaching',
        title: 'My recon class',
        course: 'c1',
        reviewers: ['tina'],
        criteria: ['Overall'],
      }),
    );
    await review(h, 'tina', [4], 'q9', 'tom');
    expect(
      received(h.s(), 'acme', 'tom')
        .map((x) => x.relation)
        .sort(),
    ).toEqual(['learner', 'learner', 'peer']);
    expect(averageRating(h.s(), 'acme', 'tom')).toBe(4.33);
    expect(holds(h.s(), 'acme', 'tom', 'mentor')).toBe(true);
    const [award] = h.derived('recognition.badge.awarded');
    expect(h.runtime.explain(award!.id).map((e) => e.type)).toEqual([
      'feedback.review.submitted',
      'recognition.badge.awarded',
    ]);

    // Owners cannot rate their own course
    await expect(
      h.run(f.rateCourse('tom', 'acme', 'c1', { user: 'tom', relation: 'peer', rating: 5 })),
    ).rejects.toThrow('Not allowed');
  });
});
