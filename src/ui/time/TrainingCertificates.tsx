import { useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { catalogOf } from '@/modules/catalog';
import { groupsState, learnersOfGroup } from '@/modules/groups';
import { learnersInScope } from '@/modules/stats';
import { legalNameOf } from '@/modules/tenancy';
import {
  certificatesOf,
  inForce,
  timekeepingDrafts as d,
  timekeepingOf,
  type TrainingTime,
} from '@/modules/timekeeping';
import { formatDay } from '../classroom/time';
import { ErrorText } from '../common/ErrorText';
import { newId } from '../common/ids';
import { useDisplayNames } from '../common/names';
import { useOfficialName } from '../people/legalName';
import { NotFound } from '../common/NotFound';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { useStatsScope } from '../stats/useStats';
import { CertificateSheet } from '../certificates/CertificateSheet';
import { useTimeRights } from './parts';
import { duration, longDay, usePeriod } from './period';
import {
  coversTraining,
  trainingDraft,
  trainingOf,
  trainingQuery,
  useTrainingScope,
  type TrainingScope,
} from './training';

/** The name of a training: its path's title, or the group whose sessions it is. */
function useTrainingName(scope: TrainingScope | undefined): string | undefined {
  return useRuntimeState((r) =>
    scope?.path !== undefined
      ? catalogOf(r.state).paths[scope.path]?.title
      : scope
        ? groupsState(r.state).groups[scope.group]?.name
        : undefined,
  );
}

/** The title a group's training is printed with: typed in, else the group's name. */
function TitleField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { t } = useI18n();
  return (
    <label>
      {t('time.trainingTitle')}
      <input required maxLength={200} value={value} onChange={(e) => onChange(e.target.value)} />
      <span className="hint">{t('time.trainingTitleHint')}</span>
    </label>
  );
}

/** What a training's hours are made of: its courses, then its live sessions. */
function TrainingDetails({ training }: { training: TrainingTime }) {
  const { t, locale } = useI18n();
  const courses = training.courses.filter((c) => c.realised > 0);
  const sessions = training.sessions.filter((a) => a.minutes > 0);
  return (
    <section className="stack no-print" aria-labelledby="training-details">
      <h2 id="training-details">{t('time.madeOf')}</h2>
      {courses.length > 0 && (
        <table className="table">
          <caption>{t('time.byCourse')}</caption>
          <thead>
            <tr>
              <th scope="col">{t('time.course')}</th>
              <th scope="col">{t('time.selfPaced')}</th>
              <th scope="col">{t('time.live')}</th>
            </tr>
          </thead>
          <tbody>
            {courses.map((c) => (
              <tr key={c.course}>
                <th scope="row">{c.title}</th>
                <td className="num">{duration(c.standard + c.measured)}</td>
                <td className="num">{duration(c.live)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {sessions.length > 0 && (
        <table className="table">
          <caption>{t('time.sessions')}</caption>
          <thead>
            <tr>
              <th scope="col">{t('time.day')}</th>
              <th scope="col">{t('time.session')}</th>
              <th scope="col">{t('time.minutesAttended')}</th>
            </tr>
          </thead>
          <tbody>
            {sessions.map((a) => (
              <tr key={a.session.id}>
                <td>{formatDay(a.session.start, locale)}</td>
                <th scope="row">{a.session.title}</th>
                <td className="num">{duration(a.minutes)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}

/**
 * The certificate of a whole training for one learner: a training path (its courses), or a
 * group's sessions over a few days with the work done meanwhile in their courses.
 */
export function TrainingCertificatePage() {
  const { learnerId = '' } = useParams();
  const [params] = useSearchParams();
  const { t } = useI18n();
  const { tenantId } = useOrg();
  const rights = useTimeRights(learnerId);
  const name = useDisplayNames();
  const [period] = usePeriod();
  const scope = useTrainingScope();
  const known = useTrainingName(scope);
  const [title, setTitle] = useState(params.get('title') ?? known ?? '');
  const training = useRuntimeState((r) =>
    scope ? trainingOf(r.state, tenantId, learnerId, scope, period) : undefined,
  );
  const signed = params.get('id');

  // Signed certificates have a page of their own
  if (signed) return <Navigate to={`/certificates/${signed}`} replace />;
  if (!rights.sees || !scope || known === undefined) return <NotFound />;
  const draft = trainingDraft(scope, training, period, title);
  const action = scope.group !== undefined ? title : known;
  return (
    <section className="stack">
      <p className="no-print">
        <Link to={`/time/${learnerId}?from=${period.from}&to=${period.to}`}>
          ← {t('time.of', { name: name(learnerId) })}
        </Link>
      </p>
      <CertificateSheet
        learner={learnerId}
        action={action}
        draft={draft}
        before={
          scope.group !== undefined && rights.certifies ? (
            <TitleField value={title} onChange={setTitle} />
          ) : undefined
        }
      />
      {training && training.realised > 0 && <TrainingDetails training={training} />}
    </section>
  );
}

/**
 * Certificates of a training for everyone who followed it: the hours of each learner, who
 * already has a signed certificate, and one button to sign the rest.
 */
export function TrainingCertificatesPage() {
  const [params] = useSearchParams();
  const { t, tn, locale } = useI18n();
  const { tenantId, tenant, userId, dispatch } = useOrg();
  const rights = useTimeRights();
  const statsScope = useStatsScope();
  const name = useDisplayNames();
  const official = useOfficialName();
  const legalName = useRuntimeState((r) => (id: string) => legalNameOf(r.state, tenantId, id));
  const [period] = usePeriod();
  const scope = useTrainingScope();
  const known = useTrainingName(scope);
  const [title, setTitle] = useState(params.get('title') ?? known ?? '');
  const narrow = params.get('within');
  const rows = useRuntimeState((r) => {
    if (!scope) return [];
    const mine = learnersInScope(r.state, tenantId, statsScope);
    const group = groupsState(r.state).groups[scope.group ?? narrow ?? ''];
    const learners = group ? mine.filter((u) => learnersOfGroup(group).includes(u)) : mine;
    const provider = timekeepingOf(r.state, tenantId).provider;
    return learners
      .map((learner) => ({
        learner,
        training: trainingOf(r.state, tenantId, learner, scope, period),
        signed: certificatesOf(r.state, tenantId, learner).find(
          (c) => inForce(c) && coversTraining(c, scope, period),
        ),
        employer: provider.name ?? tenant.name,
      }))
      .filter((row) => row.signed || (row.training?.realised ?? 0) > 0)
      .sort((a, b) => name(a.learner).localeCompare(name(b.learner), locale));
  });
  const provider = useRuntimeState((r) => timekeepingOf(r.state, tenantId).provider);
  const ready = !!(provider.name && provider.signatory);
  const toSign = rows.filter((row) => !row.signed);
  const signAll = useAction(async () => {
    const batch = newId('batch');
    for (const row of toSign) {
      const draft = trainingDraft(scope!, row.training, period, title);
      if (!draft) continue;
      await dispatch(
        d.certify(userId, tenantId, row.learner, {
          ...draft,
          title: scope!.path !== undefined ? known! : title.trim(),
          batch,
          provider,
          ...(row.employer ? { employer: row.employer } : {}),
          learnerName: official(row.learner),
          signatoryName: official(userId),
        }),
      );
    }
  });

  if (!rights.team) return <Navigate to="/time/me" replace />;
  if (!scope || known === undefined) return <NotFound />;
  const query = trainingQuery(scope, period, title);
  const back = `/time?from=${period.from}&to=${period.to}`;
  return (
    <section className="stack">
      <p>
        <Link to={back}>← {t('time.title')}</Link>
      </p>
      <h1>
        {scope.path !== undefined
          ? t('time.pathCertificates', { name: known })
          : t('time.groupCertificates', { name: known })}
      </h1>
      <p className="muted">
        {t('time.cert.fromTo', {
          from: longDay(locale, period.from),
          to: longDay(locale, period.to),
        })}
        {' · '}
        {scope.path !== undefined ? t('time.pathCounts') : t('time.groupCounts')}
      </p>
      {scope.group !== undefined && rights.certifies && (
        <TitleField value={title} onChange={setTitle} />
      )}
      {rows.length === 0 ? (
        <p className="muted">{t('time.nobodyFollowed')}</p>
      ) : (
        <div className="table-wrap">
          <table className="table">
            <caption className="visually-hidden">{t('time.certificates')}</caption>
            <thead>
              <tr>
                <th scope="col">{t('time.learner')}</th>
                <th scope="col">{t('time.realised')}</th>
                <th scope="col">{t('time.days')}</th>
                <th scope="col">{t('time.modality')}</th>
                <th scope="col">{t('time.certificate')}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ learner, training, signed }) => {
                const shown = signed ?? training;
                const from = signed?.from ?? training?.first;
                const to = signed?.to ?? training?.last;
                return (
                  <tr key={learner}>
                    <th scope="row">
                      {name(learner)}
                      {!signed && rights.certifies && !legalName(learner) && (
                        <>
                          {' '}
                          <Link className="tag tag--warn" to={`/time/${learner}/training${query}`}>
                            {t('legal.none')}
                          </Link>
                        </>
                      )}
                    </th>
                    <td className="num">{duration(signed?.minutes ?? training?.realised ?? 0)}</td>
                    <td>
                      {from && to
                        ? from === to
                          ? longDay(locale, from)
                          : `${longDay(locale, from)} – ${longDay(locale, to)}`
                        : ''}
                    </td>
                    <td>{shown ? t(`time.modality.${shown.modality}`) : ''}</td>
                    <td>
                      <Link
                        to={
                          signed
                            ? `/certificates/${signed.id}`
                            : `/time/${learner}/training${query}`
                        }
                        aria-label={t(signed ? 'time.signedFor' : 'time.draftFor', {
                          name: name(learner),
                        })}
                      >
                        {signed
                          ? t('time.signedOn', { date: longDay(locale, signed.at) })
                          : t('time.toSign')}
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {rights.certifies && toSign.length > 0 && (
        <div className="stack">
          {!ready && (
            <p role="alert">
              {t('time.providerMissing')} <Link to="/certificates">{t('certs.fillProvider')}</Link>
            </p>
          )}
          <p className="hint">{t('time.signAllHint')}</p>
          <p>
            <button
              type="button"
              disabled={!ready || (scope.group !== undefined && !title.trim()) || signAll.pending}
              onClick={() => void signAll.run()}
            >
              {tn('time.signAll', toSign.length)}
            </button>
          </p>
          <ErrorText error={signAll.error} />
        </div>
      )}
    </section>
  );
}
