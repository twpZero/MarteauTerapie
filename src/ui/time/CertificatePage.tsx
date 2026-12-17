import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { catalogOf } from '@/modules/catalog';
import {
  learnerTime,
  modalityOf,
  timekeepingOf,
  type CertificatePayload,
} from '@/modules/timekeeping';
import { useDisplayNames } from '../common/names';
import { NotFound } from '../common/NotFound';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { CertificateSheet } from './CertificateSheet';
import { useTimeRights } from './parts';
import { usePeriod } from './period';

/** The certificate of completion of one course, over the period. */
export function CertificatePage() {
  const { learnerId = '', courseId = '' } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { t } = useI18n();
  const { tenantId } = useOrg();
  const rights = useTimeRights(learnerId);
  const name = useDisplayNames();
  const [period] = usePeriod();
  const course = useRuntimeState((r) => catalogOf(r.state).courses[courseId]);
  const signed = useRuntimeState((r) => {
    const id = params.get('id');
    const c = id ? timekeepingOf(r.state, tenantId).certificates[id] : undefined;
    return c && c.learner === learnerId && c.course === courseId ? c : undefined;
  });
  const draft = useRuntimeState((r): CertificatePayload | undefined => {
    const time = learnerTime(r.state, tenantId, learnerId, period).courses.find(
      (c) => c.course === courseId,
    );
    if (!time || time.realised === 0) return undefined;
    return {
      course: courseId,
      from: time.first ?? period.from,
      to: time.last ?? period.to,
      minutes: time.realised,
      modality: modalityOf(time),
    };
  });

  if (!rights.sees || !course) return <NotFound />;
  return (
    <section className="stack">
      <p className="no-print">
        <Link to={`/time/${learnerId}?from=${period.from}&to=${period.to}`}>
          ← {t('time.of', { name: name(learnerId) })}
        </Link>
      </p>
      <CertificateSheet
        learner={learnerId}
        action={course.title}
        draft={draft}
        signed={signed}
        onSigned={(id) =>
          navigate(`/time/${learnerId}/certificate/${courseId}?id=${id}`, { replace: true })
        }
      />
    </section>
  );
}
