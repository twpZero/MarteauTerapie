import { can } from '@/modules/tenancy';
import { IssuerSection } from '../credentials/IssuerSection';
import { NotFound } from '../common/NotFound';
import { LrsSection } from './LrsSection';
import { VideoSection } from '../classroom/VideoSection';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';

/** Links to the outside world: badge credentials and the learning record store. */
export function IntegrationsPage() {
  const { t } = useI18n();
  const { tenantId, userId } = useOrg();
  const allowed = useRuntimeState((r) => can(r.state, tenantId, userId, 'credentials.issue'));
  if (!allowed) return <NotFound />;
  return (
    <section className="stack">
      <h1>{t('integrations.title')}</h1>
      <p className="lead">{t('integrations.intro')}</p>
      <IssuerSection tenantId={tenantId} userId={userId} />
      <LrsSection tenantId={tenantId} />
      <VideoSection />
    </section>
  );
}
