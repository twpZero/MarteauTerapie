import type { DomainEvent, ObjectRef } from '@/core';
import { catalogOf } from '@/modules/catalog';
import { sessionOf } from '@/modules/classroom';
import { tenantOf as competenciesOf } from '@/modules/competency';
import { tenantFeedback } from '@/modules/feedback';
import type { LabSpec } from '@/modules/range';
import { tenantRecognition } from '@/modules/recognition';
import { pick, trainersOf } from '@/modules/trainers';
import { useDisplayNames } from '../common/names';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';

const DESCRIBED = [
  'catalog.exercise.passed',
  'catalog.exercise.attempted',
  'catalog.lesson.completed',
  'catalog.course.completed',
  'catalog.path.completed',
  'competency.granted',
  'recognition.badge.awarded',
  'recognition.level.reached',
  'feedback.review.submitted',
  'feedback.course.rated',
  'feedback.request.closed',
  'competency.points.adjusted',
  'gamification.reward.granted',
  'range.objective.passed',
] as const;
type Described = (typeof DESCRIBED)[number];
const described = (type: string): type is Described => DESCRIBED.includes(type as Described);

/** Name of anything an event can be about (a course, a badge, a feedback request...). */
export function useNameOf(): (
  object: ObjectRef,
  payload?: unknown,
) => { name: string; step?: string } {
  const { tenantId } = useOrg();
  const { locale } = useI18n();
  return useRuntimeState((r) => {
    const cat = catalogOf(r.state);
    const framework = trainersOf(r.state, tenantId).framework;
    const skills = competenciesOf(r.state, tenantId).competencies;
    const rec = tenantRecognition(r.state, tenantId);
    const requests = tenantFeedback(r.state, tenantId).requests;
    return (object: ObjectRef, payload?: unknown): { name: string; step?: string } => {
      const id = object.id;
      switch (object.kind) {
        case 'course':
          return { name: cat.courses[id]?.title ?? id };
        case 'lesson':
          return { name: cat.lessons[id]?.title ?? id };
        case 'exercise':
          return { name: cat.exercises[id]?.title ?? id };
        case 'path':
          return { name: cat.paths[id]?.title ?? id };
        case 'objective': {
          // "<exercise>/<objective>": the objective's title within its lab.
          const [exercise = '', objective] = id.split('/');
          const x = cat.exercises[exercise];
          const spec = x?.kind === 'lab' ? (x.spec as LabSpec) : undefined;
          const o = spec?.objectives.find((y) => y.id === objective);
          return { name: o ? `${x!.title}: ${o.title}` : id };
        }
        case 'competency':
          return { name: skills[id]?.name ?? id };
        case 'feedbackRequest':
          return { name: requests[id]?.title ?? id };
        case 'badge':
          return { name: rec.badges[id]?.name ?? id };
        case 'track': {
          const step = Number((payload as { step?: number } | undefined)?.step);
          return { name: rec.tracks[id]?.name ?? id, step: rec.tracks[id]?.steps[step - 1]?.name };
        }
        case 'session':
          return { name: sessionOf(r.state, tenantId, id)?.title ?? id };
        case 'microbadge': {
          const b = framework?.badges.find((x) => x.id === id);
          return { name: b ? `${id} · ${pick(b.title, locale)}` : id };
        }
        case 'achievement': {
          const a = framework?.achievements.find((x) => x.id === id);
          return { name: a ? pick(a.title, locale) : id };
        }
        default:
          return { name: id };
      }
    };
  });
}

/** One line per event for award explanations ("Sara completed the course “Web”"). */
export function useDescribeEvent(): (e: DomainEvent) => string {
  const { t } = useI18n();
  const person = useDisplayNames();
  const nameOf = useNameOf();
  return (e) => {
    if (!described(e.type)) return t('ev.other', { actor: person(e.actor), type: e.type });
    const { name, step } = nameOf(e.object, e.payload);
    const userId = String((e.payload as { user?: string }).user ?? e.actor);
    const user = person(userId);
    if (e.type === 'gamification.reward.granted') {
      const p = e.payload as { xp?: number; coins?: number };
      return t('ev.gamification.reward.granted', { user, xp: p.xp ?? 0, coins: p.coins ?? 0 });
    }
    if (e.type === 'recognition.badge.awarded' && userId !== e.actor && !e.context.rule)
      return t('ev.recognition.badge.given', { actor: person(e.actor), user, name });
    return t(`ev.${e.type}`, { actor: person(e.actor), user, name, step: step ?? '' });
  };
}
