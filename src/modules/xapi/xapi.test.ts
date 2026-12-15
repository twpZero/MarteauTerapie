import type { DomainEvent } from '@/core';
import { accessModule } from '../access';
import { catalogDrafts as c, catalogModule } from '../catalog';
import { competencyModule } from '../competency';
import { feedbackModule } from '../feedback';
import { groupsModule } from '../groups';
import { recognitionModule } from '../recognition';
import { acme } from '../testing/org';
import { activityId, isLearning, LEARNING, statementFor } from '.';

/** Every module whose names statements read. */
const org = () =>
  acme([
    groupsModule,
    accessModule,
    catalogModule,
    competencyModule,
    recognitionModule,
    feedbackModule,
  ]);

const options = { homePage: 'https://app.example.org/', language: 'fr' };

function event(type: string, over: Partial<DomainEvent> = {}): DomainEvent {
  return {
    id: `e-${type}`,
    type,
    verb: 'v',
    actor: 'sara',
    object: { kind: 'thing', id: 'x1' },
    context: { tenant: 'acme', scope: { kind: 'tenant' }, source: 'user' },
    payload: {},
    time: '2026-12-15T10:00:00.000Z',
    hlc: '0',
    ...over,
  };
}

describe('statement mapping', () => {
  it('maps every learning event type to a verb and an activity', async () => {
    const h = await org();
    const verbs = Object.fromEntries(
      Object.keys(LEARNING).map((type) => {
        const s = statementFor(
          event(type, { payload: { user: 'sara', step: 1 } }),
          h.runtime.state,
          options,
        )!;
        expect(s.object.id.startsWith('https://app.example.org/xapi/activities/acme/')).toBe(true);
        expect(s.object.definition.type).toMatch(/^https?:\/\//);
        expect(s.timestamp).toBe('2026-12-15T10:00:00.000Z');
        expect(s.context.language).toBe('fr');
        return [type, s.verb.display['en-US']];
      }),
    );
    expect(verbs).toEqual({
      'catalog.lesson.completed': 'completed',
      'catalog.course.completed': 'completed',
      'catalog.path.completed': 'completed',
      'catalog.exercise.attempted': 'attempted',
      'catalog.exercise.passed': 'passed',
      'range.lab.started': 'launched',
      'range.lab.stopped': 'terminated',
      'range.objective.submitted': 'answered',
      'range.objective.passed': 'passed',
      'recognition.badge.awarded': 'earned',
      'recognition.level.reached': 'earned',
      'feedback.request.opened': 'asked',
      'feedback.review.submitted': 'evaluated',
      'feedback.course.rated': 'rated',
    });
    expect(isLearning('navigation.page.viewed')).toBe(false);
    expect(statementFor(event('navigation.page.viewed'), h.runtime.state, options)).toBeUndefined();
  });

  it('carries results and names from the organisation', async () => {
    const h = await org();
    await h.runtime.dispatch(
      c.createCourse('tom', 'acme', 'c1', { title: 'Recon 101', classification: 'internal' }),
    );
    const s = h.runtime.state;
    const completed = statementFor(
      event('catalog.course.completed', { object: { kind: 'course', id: 'c1' } }),
      s,
      options,
    )!;
    expect(completed.object.definition.name).toEqual({ fr: 'Recon 101' });
    expect(completed.result).toEqual({ completion: true });

    const scaled = event('catalog.exercise.passed', { result: { score: 0.8, success: true } });
    expect(statementFor(scaled, s, options)?.result).toEqual({
      success: true,
      score: { scaled: 0.8 },
    });
    const raw = event('catalog.exercise.passed', { result: { score: 42 } });
    expect(statementFor(raw, s, options)?.result).toEqual({ success: true, score: { raw: 42 } });
    expect(statementFor(event('catalog.exercise.attempted'), s, options)?.result).toBeUndefined();

    const rated = event('feedback.course.rated', { payload: { rating: 4 } });
    expect(statementFor(rated, s, options)?.result).toEqual({ score: { raw: 4, min: 1, max: 5 } });
    expect(statementFor(event('feedback.course.rated'), s, options)?.result).toBeUndefined();

    const level = event('recognition.level.reached', {
      object: { kind: 'track', id: 'rank' },
      payload: { user: 'sara', step: 2, name: 'Expert' },
    });
    expect(statementFor(level, s, options)?.object.id).toBe(
      activityId(options, 'acme', 'track', 'rank/2'),
    );
  });
});
