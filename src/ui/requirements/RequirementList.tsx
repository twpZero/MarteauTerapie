import { Link } from 'react-router-dom';
import type { Requirement } from '@/core';
import { catalogOf, courseProgress, progressOf } from '@/modules/catalog';
import { tenantOf } from '@/modules/competency';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { useDescribe } from './useRequirements';

interface Step {
  to?: string;
  /** "level 0 of 1", "2 of 5 lessons done" */
  progress?: string;
  /** a course that gets you there */
  via?: { to: string; title: string };
}

const COUNTER_PAGES: Record<string, string> = {
  courses: '/catalog',
  lessons: '/catalog',
  paths: '/catalog',
  competencies: '/competencies',
  badges: '/badges',
  reviewsFromPeers: '/feedback',
  reviewsFromLearners: '/feedback',
  reviewsFromTeachers: '/feedback',
  rating: '/feedback',
  xp: '/rewards',
  streak: '/rewards',
  objectives: '/labs',
  labs: '/labs',
};

/** Where to go and how far one is, for each missing prerequisite. */
function useSteps(missing: Requirement[]): Step[] {
  const { t } = useI18n();
  const { tenantId, userId } = useOrg();
  return useRuntimeState((r) => {
    const cat = catalogOf(r.state);
    const done = progressOf(r.state, tenantId, userId);
    const skills = tenantOf(r.state, tenantId);
    return missing.map((req): Step => {
      const have = r.state.progress(req, { tenant: tenantId, user: userId });
      const need = req.min ?? 1;
      const count = typeof have === 'number' ? t('locks.count', { have, need }) : undefined;
      switch (req.kind) {
        case 'completed': {
          if (cat.courses[req.ref]) {
            const p = courseProgress(r.state, tenantId, userId, req.ref);
            return {
              to: `/courses/${req.ref}`,
              progress: t('locks.lessons', { done: p.done, total: p.total }),
            };
          }
          const lesson = cat.lessons[req.ref];
          if (lesson) return { to: `/courses/${lesson.course}/lessons/${lesson.id}` };
          if (cat.paths[req.ref]) return { to: `/paths/${req.ref}` };
          return {};
        }
        case 'competency': {
          const course = Object.values(skills.alignments)
            .filter((a) => a.competency === req.ref && a.target.kind === 'course')
            .map((a) => cat.courses[a.target.id])
            .find((c) => !!c && c.published && c.tenant === tenantId && !done.courses[c.id]);
          return {
            to: `/competencies/${req.ref}`,
            progress: t('locks.level', { have: Number(have), need }),
            ...(course ? { via: { to: `/courses/${course.id}`, title: course.title } } : {}),
          };
        }
        case 'badge':
          return { to: `/badges/${req.ref}` };
        case 'level':
        case 'milestone':
          return { to: '/badges', ...(count ? { progress: count } : {}) };
        default:
          return {
            ...(COUNTER_PAGES[req.kind] ? { to: COUNTER_PAGES[req.kind] } : {}),
            ...(count ? { progress: count } : {}),
          };
      }
    });
  });
}

/** Missing prerequisites, each a link to where it's earned, with how far one is. */
export function RequirementList({ missing }: { missing: Requirement[] }) {
  const { t } = useI18n();
  const describe = useDescribe();
  const steps = useSteps(missing);
  if (missing.length === 0) return null;
  return (
    <div className="locks">
      <p className="hint">{t('locks.title')}</p>
      <ul className="plain">
        {missing.map((req, i) => {
          const step = steps[i]!;
          const text = describe(req);
          return (
            <li key={`${req.kind}|${req.ref}`}>
              <span aria-hidden="true">🔒 </span>
              {step.to ? <Link to={step.to}>{text}</Link> : text}
              {step.progress && <span className="muted"> · {step.progress}</span>}
              {step.via && (
                <>
                  {' '}
                  · <Link to={step.via.to}>{t('locks.via', { course: step.via.title })}</Link>
                </>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
