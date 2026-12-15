import type { DomainEvent } from '@/core';
import { catalogOf } from '@/modules/catalog';
import { tenantOf as competenciesOf } from '@/modules/competency';
import { tenantFeedback } from '@/modules/feedback';
import { tenantRecognition } from '@/modules/recognition';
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
] as const;
type Described = (typeof DESCRIBED)[number];
const described = (type: string): type is Described => DESCRIBED.includes(type as Described);

/** One line per event for award explanations ("Sara completed the course “Web”"). */
export function useDescribeEvent(): (e: DomainEvent) => string {
  const { t } = useI18n();
  const { tenantId } = useOrg();
  const person = useDisplayNames();
  const names = useRuntimeState((r) => {
    const cat = catalogOf(r.state);
    const skills = competenciesOf(r.state, tenantId).competencies;
    const rec = tenantRecognition(r.state, tenantId);
    const requests = tenantFeedback(r.state, tenantId).requests;
    return (e: DomainEvent): { name: string; step?: string } => {
      const id = e.object.id;
      switch (e.object.kind) {
        case 'course':
          return { name: cat.courses[id]?.title ?? id };
        case 'lesson':
          return { name: cat.lessons[id]?.title ?? id };
        case 'exercise':
          return { name: cat.exercises[id]?.title ?? id };
        case 'path':
          return { name: cat.paths[id]?.title ?? id };
        case 'competency':
          return { name: skills[id]?.name ?? id };
        case 'feedbackRequest':
          return { name: requests[id]?.title ?? id };
        case 'badge':
          return { name: rec.badges[id]?.name ?? id };
        case 'track': {
          const step = Number((e.payload as { step?: number }).step);
          return { name: rec.tracks[id]?.name ?? id, step: rec.tracks[id]?.steps[step - 1]?.name };
        }
        default:
          return { name: id };
      }
    };
  });
  return (e) => {
    if (!described(e.type)) return t('ev.other', { actor: person(e.actor), type: e.type });
    const { name, step } = names(e);
    const userId = String((e.payload as { user?: string }).user ?? e.actor);
    const user = person(userId);
    if (e.type === 'recognition.badge.awarded' && userId !== e.actor && !e.context.rule)
      return t('ev.recognition.badge.given', { actor: person(e.actor), user, name });
    return t(`ev.${e.type}`, { actor: person(e.actor), user, name, step: step ?? '' });
  };
}
