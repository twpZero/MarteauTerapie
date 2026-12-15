import { Link } from 'react-router-dom';
import { gradeChecks, STARS } from '@/modules/trainers';
import { NotFound } from '../common/NotFound';
import { useI18n } from '../i18n/I18nProvider';
import { starsText, useProgramme, useText } from './useTrainers';

/** The framework as a reference: the star scale, each skill's sentences, grades, ranks. */
export function FrameworkPage() {
  const { t, locale } = useI18n();
  const text = useText();
  const { framework, settings } = useProgramme();
  if (!framework) return <NotFound />;
  const fmt = (n: number) => n.toLocaleString(locale);
  const skills = framework.skills.map((s) => s.id);

  return (
    <section className="stack">
      <p>
        <Link to="/trainers">← {t('trainers.title')}</Link>
      </p>
      <h1>{text(framework.title)}</h1>
      {framework.description && <p>{text(framework.description)}</p>}
      <p className="hint">{t('trainers.version', { version: framework.version })}</p>

      <h2>{t('trainers.scale')}</h2>
      <table className="table">
        <thead>
          <tr>
            <th scope="col">{t('trainers.level')}</th>
            <th scope="col">{t('trainers.levelName')}</th>
            <th scope="col">{t('trainers.whatWeSee')}</th>
            <th scope="col">{t('trainers.stage')}</th>
          </tr>
        </thead>
        <tbody>
          {framework.stars.map((s, i) => (
            <tr key={i}>
              <td>
                <span aria-hidden="true">{starsText(i + 1)}</span>
                <span className="visually-hidden">
                  {t('trainers.starsOf', { level: i + 1, total: STARS })}
                </span>
              </td>
              <th scope="row">
                {text(s.name)} <span className="muted">{text(s.motto)}</span>
              </th>
              <td>{text(s.observe)}</td>
              <td>{text(s.stage)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>{t('trainers.grades')}</h2>
      <table className="table">
        <thead>
          <tr>
            <th scope="col">{t('trainers.grade')}</th>
            <th scope="col" className="num">
              {t('trainers.teachingHours')}
            </th>
            <th scope="col" className="num">
              {t('trainers.deliberateHours')}
            </th>
            <th scope="col">{t('trainers.onTheGrid')}</th>
            <th scope="col">{t('trainers.exam')}</th>
            <th scope="col">{t('trainers.opens')}</th>
          </tr>
        </thead>
        <tbody>
          {framework.grades.map((g) => (
            <tr key={g.level}>
              <th scope="row">
                {g.level} · {text(g.title)}
              </th>
              <td className="num">{fmt(g.hours)}</td>
              <td className="num">{fmt(g.deliberate)}</td>
              <td>
                {gradeChecks(g.rule, {}, skills)
                  .map((c) =>
                    c.kind === 'skills'
                      ? `${c.missing.join(', ')} ≥ ${starsText(c.level, c.level)}`
                      : c.kind === 'floor'
                        ? t('trainers.ruleAll', { stars: starsText(c.level, c.level) })
                        : t('trainers.ruleCount', {
                            count: c.need,
                            stars: starsText(c.level, c.level),
                          }),
                  )
                  .join(' ; ')}
              </td>
              <td>{text(g.exam)}</td>
              <td>{text(g.opens)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="hint">{t('trainers.hoursNote')}</p>

      <h2>{t('trainers.ranks')}</h2>
      <ul className="plain">
        {framework.themes.map((th) => (
          <li key={th.id}>
            <strong>{text(th.title)}</strong>
            {th.id === (settings.theme ?? framework.themes[0]?.id) && (
              <span className="muted"> · {t('trainers.themeInUse')}</span>
            )}
            {': '}
            {th.ranks.map((r, i) => (
              <span key={i} className="rank-chip" style={{ borderColor: r.accent ?? r.color }}>
                <span
                  className="rank-chip__dot"
                  style={{ background: r.color }}
                  aria-hidden="true"
                />
                {text(r.name)}
              </span>
            ))}
          </li>
        ))}
      </ul>

      <h2>{t('trainers.skills')}</h2>
      {(['hard', 'soft'] as const).map((family) => (
        <section key={family} className="stack" aria-labelledby={`family-${family}`}>
          <h3 id={`family-${family}`}>{t(`trainers.family.${family}`)}</h3>
          {framework.skills
            .filter((s) => s.family === family)
            .map((s) => (
              <details key={s.id} className="card">
                <summary>
                  {s.id} · {text(s.title)}
                </summary>
                {s.anchor && <p className="hint">{text(s.anchor)}</p>}
                <ol className="sentences">
                  {s.levels.map((l, i) => (
                    <li key={i}>
                      <span aria-hidden="true" className="stars">
                        {starsText(i + 1)}
                      </span>{' '}
                      <span className="visually-hidden">
                        {t('trainers.starsOf', { level: i + 1, total: STARS })}:{' '}
                      </span>
                      {text(l)}
                    </li>
                  ))}
                </ol>
                <h4>{t('trainers.microBadges')}</h4>
                <ul>
                  {framework.badges
                    .filter((b) => b.skill === s.id)
                    .map((b) => (
                      <li key={b.id}>
                        <strong>
                          {b.id} · {text(b.title)}
                        </strong>{' '}
                        {text(b.step)}{' '}
                        <span className="muted">({t(`trainers.validation.${b.validation}`)})</span>
                      </li>
                    ))}
                </ul>
              </details>
            ))}
        </section>
      ))}
    </section>
  );
}
