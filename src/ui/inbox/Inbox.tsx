import { useState } from 'react';
import { Link } from 'react-router-dom';
import { isSealedPayload } from '@/core';
import { keyringOf } from '@/modules/keyring';
import { useDisplayNames } from '../common/names';
import { useI18n } from '../i18n/I18nProvider';
import { personPath } from '../people/access';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { longDay } from '../time/period';
import { inboxOf, type InboxItem } from './inbox';

const time = (iso: string, locale: string) =>
  new Date(iso).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' });

/** What waits for this person in the organisation, each item linking to where it's done. */
export function Inbox({ tenantId, userId }: { tenantId: string; userId: string }) {
  const { t, tn, locale } = useI18n();
  const name = useDisplayNames();
  const [now] = useState(() => Date.now());
  const items = useRuntimeState((r) => {
    // Trainers whose coaching records reached this device but don't open yet
    const keys = keyringOf(r.state, tenantId).keys;
    const locked = new Set<string>();
    for (const e of r.log()) {
      if (e.status !== 'sealed' || e.event.context.tenant !== tenantId) continue;
      const p = e.event.payload;
      const key = isSealedPayload(p) ? keys[p.sealed.keyId] : undefined;
      if (key?.purpose === 'coaching' && key.member) locked.add(key.member);
    }
    return inboxOf(r.state, tenantId, userId, now, locked);
  });

  const render = (item: InboxItem): { text: string; to: string; action: string } => {
    switch (item.kind) {
      case 'register':
        return {
          text: t('inbox.register', {
            session: item.session.title,
            marked: item.marked,
            expected: item.expected,
          }),
          ...(Date.parse(item.session.end) <= now
            ? { to: `/sessions/${item.session.id}/wrap-up`, action: t('wrapUp.open') }
            : { to: `/sessions/${item.session.id}/live`, action: t('live.open') }),
        };
      case 'ratings':
        return {
          text: tn('inbox.ratings', item.focus, { session: item.session.title }),
          to: `/sessions/${item.session.id}/wrap-up`,
          action: t('wrapUp.open'),
        };
      case 'startsToday':
        return {
          text: t('inbox.startsToday', {
            session: item.session.title,
            time: time(item.session.start, locale),
          }),
          to: `/sessions/${item.session.id}/live`,
          action: t('live.open'),
        };
      case 'feedback':
        return {
          text: t('inbox.feedback', {
            name: name(item.request.requester),
            title: item.request.title,
          }),
          to: `/feedback/${item.request.id}`,
          action: t('inbox.answer'),
        };
      case 'translation':
        return {
          text: tn('inbox.translation', item.left, {
            title: item.title,
            language: t(`language.${item.locale}`),
          }),
          to: item.to,
          action: t('inbox.translate'),
        };
      case 'certificates':
        return {
          text: tn('inbox.certificates', item.count, {
            name: name(item.request.by),
            title: item.request.title,
          }),
          to: `/certificates/new?request=${item.request.id}`,
          action: t('inbox.sign'),
        };
      case 'returned':
        return {
          text: t('inbox.returned', {
            title: item.request.title,
            note: item.request.returned?.note ?? '',
          }),
          to: `/certificates/new?request=${item.request.id}`,
          action: t('certs.fix'),
        };
      case 'opinion':
        return {
          text: t(`inbox.opinion.${item.when}`, { session: item.session.title }),
          to: `/sessions/${item.session.id}`,
          action: t('inbox.answer'),
        };
      case 'quiet':
        return {
          text: t('inbox.quiet', {
            name: name(item.learner),
            days: Math.floor((now - Date.parse(item.since)) / 86_400_000),
            session: item.session.title,
          }),
          to: `/sessions?as=oneToOne&after=${item.session.id}&with=${item.learner}`,
          action: t('inbox.planOneToOne'),
        };
      case 'renewals':
        return {
          text: tn('inbox.renewals', item.people.length, {
            title: item.training.title,
            date: longDay(locale, item.people[0]!.until),
          }),
          to: `/sessions?renew=${item.training.id}&with=${item.people.map((p) => p.learner).join(',')}`,
          action: t('inbox.planRenewal'),
        };
      case 'renewMine':
        return {
          text: t('inbox.renewMine', { title: item.title, date: longDay(locale, item.until) }),
          to: `/certificates/${item.certificate.id}`,
          action: t('inbox.seeCertificate'),
        };
      case 'credentials':
        return {
          text: tn('inbox.credentials', item.count),
          to: '/integrations',
          action: t('inbox.openIssuer'),
        };
      case 'badges':
        return {
          text: tn('inbox.badges', item.badges.length, {
            name: name(item.trainer),
            badges: item.badges.join(', '),
          }),
          to: personPath(item.trainer, 'skills'),
          action: t('inbox.confirm'),
        };
      case 'grade':
        return {
          text: t('inbox.grade', { name: name(item.trainer), grade: item.grade }),
          to: personPath(item.trainer, 'coaching'),
          action: t('inbox.award'),
        };
      case 'keys':
        return {
          text: tn('inbox.keys', item.learners.length, {
            names: item.learners.map(name).join(', '),
          }),
          to: '/devices',
          action: t('inbox.devices'),
        };
      case 'logbook':
        return {
          text: item.sessions
            ? tn('inbox.logbookTaught', item.sessions, {
                week: item.week,
                hours: item.hours.toLocaleString(locale, { maximumFractionDigits: 2 }),
              })
            : t('inbox.logbook', { week: item.week }),
          to: personPath(userId, 'coaching'),
          action: t('inbox.logWeek'),
        };
      case 'quietLog':
        return {
          text: item.lastWeek
            ? t('inbox.quietLog', { name: name(item.trainer), week: item.lastWeek })
            : t('inbox.neverLogged', { name: name(item.trainer) }),
          to: personPath(item.trainer, 'coaching'),
          action: t('inbox.checkIn'),
        };
      case 'uncoached':
        return {
          text: tn('inbox.uncoached', item.trainers.length, {
            names: item.trainers.map(name).join(', '),
          }),
          to: '/trainers',
          action: t('inbox.chooseCoach'),
        };
      case 'observe': {
        const seen = item.last
          ? t('inbox.observe', { name: name(item.trainer), date: item.last })
          : t('inbox.neverObserved', { name: name(item.trainer) });
        return {
          text: item.session
            ? `${seen} · ${t('inbox.observeAt', {
                session: item.session.title,
                date: new Date(item.session.start).toLocaleString(locale, {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                }),
              })}`
            : seen,
          to: personPath(item.trainer, 'coaching'),
          action: t('inbox.observeAction'),
        };
      }
    }
  };

  return (
    <section className="card stack" aria-labelledby="inbox-title">
      <h2 id="inbox-title">
        {t('inbox.title')} {items.length > 0 && <span className="tag">{items.length}</span>}
      </h2>
      {items.length === 0 ? (
        <p className="muted">{t('inbox.empty')}</p>
      ) : (
        <ul className="plain inbox">
          {items.map((item, i) => {
            const { text, to, action } = render(item);
            return (
              <li key={i} className={`row inbox-${item.kind}`}>
                <span>{text}</span>
                <Link className="button secondary" to={to} aria-label={`${action}: ${text}`}>
                  {action}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
