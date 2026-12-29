import { Link, useSearchParams } from 'react-router-dom';
import { classroomOf } from '@/modules/classroom';
import { learnersInScope } from '@/modules/stats';
import {
  batchOf,
  certificateContent,
  certificateTitle,
  inForce,
  type Certificate,
} from '@/modules/timekeeping';
import { SheetDocument } from '../classroom/signin/SheetDocument';
import { NotFound } from '../common/NotFound';
import { useI18n } from '../i18n/I18nProvider';
import { useOfficialName } from '../people/legalName';
import { useOrg } from '../session/RequireOrg';
import { useStatsScope } from '../stats/useStats';
import { useTimeRights } from '../time/parts';
import { useReaderState } from '../translate/useReading';
import { CertificateDocuments } from './CertificateDocument';

/**
 * What an employer needs to be paid back: their own employees' certificates and attendance
 * sheets. No other name, no rating and no opinion.
 */
export function EmployerFilePage() {
  const [params] = useSearchParams();
  const { t, tn, locale } = useI18n();
  const { tenantId } = useOrg();
  const rights = useTimeRights();
  const scope = useStatsScope();
  const official = useOfficialName();
  const nameOf = (c: Certificate) => c.learnerName ?? official(c.learner);
  const employer = params.get('employer') ?? '';
  const { certificates, sessions, title } = useReaderState((r) => {
    const seen = learnersInScope(r.state, tenantId, scope);
    const certificates = batchOf(r.state, tenantId, params.get('of') ?? '').filter(
      (c) => inForce(c) && c.employer === employer && (scope.all || seen.includes(c.learner)),
    );
    const { sessions, attendance } = classroomOf(r.state, tenantId);
    // For each session, the employees whose certificate counts it
    const people = new Map<string, string[]>();
    for (const c of certificates)
      for (const id of certificateContent(r.state, tenantId, c).sessions)
        if (sessions[id] && attendance[id]?.[c.learner])
          people.set(id, [...(people.get(id) ?? []), c.learner]);
    return {
      certificates,
      title: certificates[0] ? certificateTitle(r.state, certificates[0]) : '',
      sessions: [...people]
        .map(([id, learners]) => ({ session: sessions[id]!, learners }))
        .sort((a, b) => a.session.start.localeCompare(b.session.start)),
    };
  });
  if (!rights.team || !employer || certificates.length === 0) return <NotFound />;
  return (
    <section className="stack">
      <div className="stack no-print">
        <p>
          <Link to="/certificates">← {t('certs.title')}</Link>
        </p>
        <h1>{t('file.employerTitle', { employer })}</h1>
        <p className="muted">
          {title} · {tn('certs.found', certificates.length)} · {tn('file.sheets', sessions.length)}
        </p>
        <p className="hint">{t('file.employerHint')}</p>
        <p>
          <button type="button" onClick={() => window.print()}>
            {t('time.print')}
          </button>
        </p>
      </div>
      {[...certificates]
        .sort((a, b) => nameOf(a).localeCompare(nameOf(b), locale))
        .map((c) => (
          <CertificateDocuments
            key={c.id}
            shown="certificate"
            learner={c.learner}
            action={title}
            certificate={c}
          />
        ))}
      {sessions.map(({ session, learners }) => (
        <SheetDocument key={session.id} session={session} only={learners} />
      ))}
    </section>
  );
}
