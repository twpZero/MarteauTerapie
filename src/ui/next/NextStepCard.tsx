import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLocalized } from '../competency/common';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { nextStepOf, type NextStep } from './nextStep';

/** One suggestion, with a reason and a single link. */
export function NextStepCard() {
  const { t, locale } = useI18n();
  const { tenantId, userId } = useOrg();
  const loc = useLocalized();
  const [now] = useState(() => Date.now());
  const step = useRuntimeState((r) => nextStepOf(r.state, tenantId, userId, now));

  const view = (s: NextStep): { text: string; why: string; to: string; action: string } => {
    switch (s.kind) {
      case 'session':
        return {
          text: s.session.title,
          why: s.now
            ? t('next.sessionNow')
            : t('next.sessionLater', {
                time: new Date(s.session.start).toLocaleTimeString(locale, {
                  hour: '2-digit',
                  minute: '2-digit',
                }),
              }),
          to: `/sessions/${s.session.id}`,
          action: t('next.join'),
        };
      case 'path':
        return {
          text: `${s.path.title} › ${s.step.title}`,
          why: t('next.pathWhy', { done: s.done, total: s.total }),
          to: s.step.to,
          action: t('next.continue'),
        };
      case 'resume':
        return {
          text: `${s.course.title} › ${s.lesson.title}`,
          why: t('next.resumeWhy'),
          to: `/courses/${s.course.id}/lessons/${s.lesson.id}`,
          action: t('next.resume'),
        };
      case 'skill':
        return {
          text: loc.name(s.competency),
          why: s.course
            ? t('next.skillWithCourse', {
                left: s.needed - s.points,
                course: s.course.title,
              })
            : t('next.skillWhy', { left: s.needed - s.points }),
          to: s.course ? `/courses/${s.course.id}` : `/competencies/${s.competency.id}`,
          action: s.course ? t('next.openCourse') : t('next.openSkill'),
        };
      case 'streak':
        return {
          text: t('next.streak', { days: s.days }),
          why: t('next.streakWhy'),
          to: '/catalog',
          action: t('next.learn'),
        };
      case 'explore':
        return {
          text: t('next.explore'),
          why: t('next.exploreWhy'),
          to: '/catalog',
          action: t('next.browse'),
        };
    }
  };
  const { text, why, to, action } = view(step);
  return (
    <section className="card stack next-step" aria-labelledby="next-title">
      <h2 id="next-title">{t('next.title')}</h2>
      <p className="lead">{text}</p>
      <p className="muted">{why}</p>
      <p>
        <Link className="button" to={to}>
          {action}
        </Link>
      </p>
    </section>
  );
}
