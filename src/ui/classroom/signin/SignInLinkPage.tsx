import { useEffect } from 'react';
import { Navigate, useParams, useSearchParams } from 'react-router-dom';
import { learnersOf, sessionOf } from '@/modules/classroom';
import { useI18n } from '../../i18n/I18nProvider';
import { useRuntimeState } from '../../runtime/RuntimeProvider';
import { useSession } from '../../session/SessionProvider';

/**
 * Opened by scanning the code in the room: goes to the session as the person expected at
 * it, or says what to do if this phone doesn't know them.
 */
export function SignInLinkPage() {
  const { t } = useI18n();
  const { tenantId = '', sessionId = '' } = useParams();
  const [params] = useSearchParams();
  const { user, tenant, localProfiles, switchProfile, switchTenant } = useSession();
  const expected = useRuntimeState((r) => {
    const session = sessionOf(r.state, tenantId, sessionId);
    return session ? learnersOf(r.state, session) : [];
  });
  const mine = !!user && expected.includes(user.id);
  const away = mine && tenant?.id !== tenantId;
  useEffect(() => {
    if (away) void switchTenant(tenantId);
  }, [away, switchTenant, tenantId]);

  if (away) return null;
  if (mine) {
    const code = new URLSearchParams({ code: params.get('code') ?? '' });
    return <Navigate to={`/sessions/${sessionId}?${code.toString()}`} replace />;
  }
  const others = localProfiles.filter((p) => expected.includes(p.id));
  return (
    <section className="card narrow stack">
      <h1>{t('signin.mine')}</h1>
      {others.length > 0 ? (
        others.map((p) => (
          <button key={p.id} type="button" onClick={() => void switchProfile(p.id)}>
            {t('signin.as', { name: p.displayName })}
          </button>
        ))
      ) : (
        <p>{t('signin.unknown')}</p>
      )}
    </section>
  );
}
