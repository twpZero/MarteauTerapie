import { Link } from 'react-router-dom';
import { can } from '@/modules/tenancy';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';

const VIEWS = [
  { id: 'forge', to: '/competencies' },
  { id: 'list', to: '/competencies/list' },
] as const;

export function useManagesSkills() {
  const { tenantId, userId } = useOrg();
  return useRuntimeState((r) => can(r.state, tenantId, userId, 'competencies.manage'));
}

/** What the two views of the skills share: the pages around them, and the way to switch. */
export function SkillsHeader({ view }: { view: (typeof VIEWS)[number]['id'] }) {
  const { t } = useI18n();
  const { tenantId, userId } = useOrg();
  const manager = useManagesSkills();
  const staff = useRuntimeState((r) => can(r.state, tenantId, userId, 'sessions.manage'));
  return (
    <>
      <header className="page-head">
        <h1>{t('skills.title')}</h1>
        <p className="lead">{t(view === 'forge' ? 'forge.intro' : 'skills.intro')}</p>
        <p className="inline page-links">
          <Link to="/competencies/profiles">{t('profiles.title')}</Link>
          {staff && <Link to="/competencies/coverage">{t('coverage.title')}</Link>}
          {staff && <Link to="/catalog/gaps">{t('gaps.link')}</Link>}
          {manager && <Link to="/competencies/manage">{t('skills.manage')}</Link>}
        </p>
      </header>
      <nav className="tabs" aria-label={t('skills.views')}>
        {VIEWS.map((v) => (
          <Link
            key={v.id}
            to={v.to}
            {...(v.id === view ? { 'aria-current': 'page' as const } : {})}
          >
            {t(`skills.view.${v.id}`)}
          </Link>
        ))}
      </nav>
    </>
  );
}

/** Before any framework: what to do first, for those who may. */
export function NoSkills() {
  const { t } = useI18n();
  const manager = useManagesSkills();
  return (
    <div className="card stack">
      <p>{t('skills.empty')}</p>
      {manager && (
        <p>
          {t('skills.emptyManager')} <Link to="/competencies/manage">{t('skills.manage')}</Link>
        </p>
      )}
    </div>
  );
}
