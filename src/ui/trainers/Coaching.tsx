import type { ReactNode } from 'react';
import { starProfile, type Trainer, type TrainerFramework } from '@/modules/trainers';
import { useI18n } from '../i18n/I18nProvider';
import { GradeSection } from './GradeSection';
import { LogbookSection } from './LogbookSection';
import { ObservationsSection } from './ObservationsSection';
import { PlanSection } from './PlanSection';
import { useLockedCoaching, useRights } from './useTrainers';

/**
 * A trainer's private file, for them, their coaches and the managers of the programme:
 * logbook, grade, observed sessions and plan.
 */
export function Coaching({
  framework,
  trainer,
}: {
  framework: TrainerFramework;
  trainer: Trainer;
}) {
  const { t } = useI18n();
  const rights = useRights(trainer.id);
  const locked = useLockedCoaching(trainer.id);
  const profile = starProfile(framework, trainer);
  const logbook = {
    id: 'logbook',
    label: t('trainers.logbook'),
    node: <LogbookSection framework={framework} trainer={trainer} self={rights.self} />,
  };
  const grade = {
    id: 'grade',
    label: t('trainers.grade'),
    node: (
      <GradeSection
        framework={framework}
        trainer={trainer}
        profile={profile}
        evaluates={rights.evaluates}
      />
    ),
  };
  return (
    <>
      <p className="muted">{t('trainers.private')}</p>
      {locked > 0 && (
        <p role="status" className="muted">
          {t('trainers.locked', { count: locked })}
        </p>
      )}
      <Parts
        parts={[
          // The trainer's weekly task comes first for them; readers start from the grade.
          ...(rights.self ? [logbook, grade] : [grade, logbook]),
          {
            id: 'observations',
            label: t('trainers.observations'),
            node: (
              <ObservationsSection
                framework={framework}
                trainer={trainer}
                profile={profile}
                evaluates={rights.evaluates}
                self={rights.self}
              />
            ),
          },
          {
            id: 'plan',
            label: t('trainers.plan'),
            node: (
              <PlanSection
                framework={framework}
                trainer={trainer}
                profile={profile}
                edits={rights.evaluates || rights.self}
              />
            ),
          },
        ]}
      />
    </>
  );
}

interface Part {
  id: string;
  label: string;
  node: ReactNode;
}

/** The page's sections, with a menu to jump to each: the page is long. */
function Parts({ parts }: { parts: Part[] }) {
  const { t } = useI18n();
  // The router owns the URL's "#", so jumps scroll instead of changing it.
  const jump = (id: string) => {
    const el = document.getElementById(`part-${id}`);
    el?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    el?.focus({ preventScroll: true });
  };
  return (
    <>
      <nav aria-label={t('trainers.onThisPage')} className="inline page-parts">
        {parts.map((p) => (
          <button key={p.id} type="button" className="link" onClick={() => jump(p.id)}>
            {p.label}
          </button>
        ))}
      </nav>
      {parts.map((p) => (
        <div key={p.id} id={`part-${p.id}`} tabIndex={-1} className="stack page-part">
          {p.node}
        </div>
      ))}
    </>
  );
}
