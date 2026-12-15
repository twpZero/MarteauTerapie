import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  awardOf,
  recognitionDrafts as r,
  tenantRecognition,
  type Badge,
} from '@/modules/recognition';
import { can } from '@/modules/tenancy';
import { ErrorText } from '../common/ErrorText';
import { useDisplayNames } from '../common/names';
import { NotFound } from '../common/NotFound';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { RequirementChecklist } from '../requirements/RequirementChecklist';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { CredentialPanel } from '../credentials/CredentialPanel';
import { BadgeIcon } from './BadgeIcon';
import { useDescribeEvent } from './explain';

export function BadgePage() {
  const { badgeId = '' } = useParams();
  const { tenantId } = useOrg();
  const badge = useRuntimeState((r) => tenantRecognition(r.state, tenantId).badges[badgeId]);
  if (!badge) return <NotFound />;
  return <Details badge={badge} />;
}

function Details({ badge }: { badge: Badge }) {
  const { t, tn } = useI18n();
  const { tenantId, userId } = useOrg();
  const award = useRuntimeState((r) => awardOf(r.state, tenantId, userId, badge.id));
  const holders = useRuntimeState((r) =>
    Object.entries(tenantRecognition(r.state, tenantId).awards)
      .filter(([, mine]) => mine[badge.id] && !mine[badge.id]!.revoked)
      .map(([user]) => user),
  );
  const reviewer = useRuntimeState((r) => can(r.state, tenantId, userId, 'content.review'));
  const held = !!award && !award.revoked;
  return (
    <section className="stack">
      <p>
        <Link to="/badges">← {t('rec.title')}</Link>
      </p>
      <div className="title-row">
        <BadgeIcon badge={badge} earned={held} />
        <h1>{badge.name}</h1>
      </div>
      {badge.archived && <p className="tag muted-tag">{t('skills.archived')}</p>}
      {badge.description && <p className="lead">{badge.description}</p>}
      <dl className="facts">
        <dt>{t('rec.audience')}</dt>
        <dd>{t(`rec.audience.${badge.audience}`)}</dd>
        <dt>{t('rec.criteria')}</dt>
        <dd>
          {badge.criteria ? (
            <RequirementChecklist expr={badge.criteria} />
          ) : (
            <span className="muted">{t('rec.manual')}</span>
          )}
        </dd>
      </dl>
      <p className="muted">{tn('rec.holders', holders.length)}</p>
      {held && <Why event={award.event} at={award.at} note={award.note} />}
      {held && <CredentialPanel badge={badge} award={award} />}
      {award?.revoked && <p className="tag muted-tag">{t('rec.revoked')}</p>}
      {reviewer && !badge.archived && <AwardPanel badge={badge} holders={holders} />}
    </section>
  );
}

/** The chain of events that led to the award, oldest first, with the rules involved. */
function Why({ event, at, note }: { event: string; at: string; note?: string | undefined }) {
  const { t } = useI18n();
  const describe = useDescribeEvent();
  const chain = useRuntimeState((r) => {
    const rules = new Map(r.rules.active(r.state).map((rule) => [rule.id, rule]));
    return r.explain(event).map((e) => {
      const rule = e.context.rule ? rules.get(e.context.rule) : undefined;
      return { e, rule: rule?.description ?? e.context.rule };
    });
  });
  return (
    <section className="card stack" aria-labelledby="why-title">
      <h2 id="why-title">{t('rec.why')}</h2>
      <p>{t('rec.earnedOn', { date: new Date(at).toLocaleDateString() })}</p>
      {note && <p className="muted">“{note}”</p>}
      <ol className="chain">
        {chain.map(({ e, rule }) => (
          <li key={e.id}>
            {describe(e)}
            {rule && <span className="muted"> · {t('rec.byRule', { rule })}</span>}
          </li>
        ))}
      </ol>
    </section>
  );
}

function AwardPanel({ badge, holders }: { badge: Badge; holders: string[] }) {
  const { t } = useI18n();
  const { tenantId, tenant, userId, dispatch } = useOrg();
  const name = useDisplayNames();
  const manager = useRuntimeState((r) => can(r.state, tenantId, userId, 'recognition.manage'));
  const candidates = Object.keys(tenant.members).filter(
    (id) => id !== userId && !holders.includes(id),
  );
  const [user, setUser] = useState('');
  const [note, setNote] = useState('');
  const action = useAction(dispatch);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void action
      .run(r.award(userId, tenantId, badge.id, user || candidates[0]!, note.trim()))
      .then((ok) => ok && setNote(''));
  };
  return (
    <section className="card stack" aria-labelledby="award-title">
      <h2 id="award-title">{t('rec.holdersTitle')}</h2>
      {candidates.length === 0 && <p className="muted">{t('rec.noCandidates')}</p>}
      {candidates.length > 0 && (
        <form className="inline" onSubmit={submit} aria-label={t('rec.award')}>
          <label>
            {t('skills.learner')}
            <select value={user || candidates[0]} onChange={(e) => setUser(e.target.value)}>
              {candidates.map((id) => (
                <option key={id} value={id}>
                  {name(id)}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t('skills.note')}
            <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} />
          </label>
          <button type="submit" disabled={action.pending}>
            {t('rec.awardButton')}
          </button>
        </form>
      )}
      {manager && holders.length > 0 && (
        <ul className="plain">
          {holders.map((id) => (
            <li key={id} className="row">
              <span>{name(id)}</span>
              <button
                type="button"
                className="secondary"
                onClick={() => void action.run(r.revoke(userId, tenantId, badge.id, id))}
                aria-label={`${t('rec.revoke')}: ${name(id)}`}
              >
                {t('rec.revoke')}
              </button>
            </li>
          ))}
        </ul>
      )}
      <ErrorText error={action.error} />
    </section>
  );
}
