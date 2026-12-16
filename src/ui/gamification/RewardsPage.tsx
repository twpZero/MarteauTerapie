import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  addDays,
  AVATAR_SLOTS,
  avatarOf,
  balanceOf,
  dayOf,
  gameDrafts as g,
  leaderboard,
  ownsItem,
  partsOf,
  playerOf,
  streakFor,
  tenantGame,
  type Avatar,
  type AvatarSlot,
  type RewardRecord,
  type ShopItem,
} from '@/modules/gamification';
import { can } from '@/modules/tenancy';
import { ErrorText } from '../common/ErrorText';
import { useDisplayNames } from '../common/names';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import type { MessageKey } from '../i18n/messages';
import { useNameOf } from '../recognition/explain';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { AvatarView } from './AvatarView';

export function RewardsPage() {
  const { t, tn } = useI18n();
  const { tenantId, userId } = useOrg();
  const name = useDisplayNames();
  const view = useRuntimeState((r) => ({
    settings: tenantGame(r.state, tenantId).settings,
    player: playerOf(r.state, tenantId, userId),
    balance: balanceOf(r.state, tenantId, userId),
    avatar: avatarOf(r.state, tenantId, userId),
    streak: streakFor(r.state, tenantId, userId, new Date().toISOString()),
    manager: can(r.state, tenantId, userId, 'gamification.manage'),
    reviewer: can(r.state, tenantId, userId, 'content.review'),
  }));
  const { settings, player, streak } = view;

  return (
    <section className="stack">
      <div className="row">
        <h1>{t('game.title')}</h1>
        {view.manager && <Link to="/rewards/manage">{t('game.manage')}</Link>}
      </div>
      {!settings.enabled ? (
        <p className="lead">{t('game.off')}</p>
      ) : (
        <>
          <section className="card hero" aria-label={t('game.summary')}>
            <AvatarView
              avatar={view.avatar}
              size="lg"
              label={t('game.avatarOf', { name: name(userId) })}
            />
            <dl className="stats">
              <div>
                <dt>{t('game.xp')}</dt>
                <dd>{player.xp}</dd>
              </div>
              <div>
                <dt>{t('game.coins')}</dt>
                <dd>🪙 {view.balance}</dd>
              </div>
              <div>
                <dt>{t('game.streak')}</dt>
                <dd>🔥 {tn('game.days', streak.current)}</dd>
              </div>
              <div>
                <dt>{t('game.best')}</dt>
                <dd>{tn('game.days', streak.best)}</dd>
              </div>
              <div>
                <dt>{t('game.freezes')}</dt>
                <dd>❄ {streak.freezesLeft}</dd>
              </div>
            </dl>
          </section>
          <p className="hint">{t('game.streakHint', { timezone: settings.timezone })}</p>
          <AvatarEditor current={view.avatar} />
          <Shop balance={view.balance} />
          {settings.leaderboard && <Leaderboard hidden={player.hidden} />}
          <History rewards={player.rewards} />
          {view.reviewer && <GiveCoins />}
        </>
      )}
    </section>
  );
}

const SLOT_LABEL: Record<AvatarSlot, MessageKey> = {
  glyph: 'game.slot.glyph',
  background: 'game.slot.background',
  frame: 'game.slot.frame',
};

function AvatarEditor({ current }: { current: Avatar }) {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const parts = useRuntimeState((r) => partsOf(r.state, tenantId, userId));
  const [draft, setDraft] = useState<Avatar>(current);
  const [saved, setSaved] = useState(false);
  const save = useAction(async () => {
    await dispatch(g.wear(userId, tenantId, draft));
    setSaved(true);
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSaved(false);
    void save.run();
  };
  return (
    <form className="card stack" onSubmit={submit} aria-labelledby="avatar-title">
      <div className="title-row">
        <h2 id="avatar-title">{t('game.avatar')}</h2>
        <AvatarView avatar={draft} label={t('game.preview')} />
      </div>
      {AVATAR_SLOTS.map((slot) => (
        <fieldset key={slot} className="parts">
          <legend>{t(SLOT_LABEL[slot])}</legend>
          {parts[slot].map((value) => (
            <label key={value} className="part">
              <input
                type="radio"
                name={`avatar-${slot}`}
                checked={draft[slot] === value}
                onChange={() => setDraft({ ...draft, [slot]: value })}
              />
              <PartPreview slot={slot} value={value} />
            </label>
          ))}
        </fieldset>
      ))}
      <p className="hint">{t('game.moreInShop')}</p>
      <p>
        <button type="submit" disabled={save.pending}>
          {t('common.save')}
        </button>
      </p>
      {saved && <p role="status">{t('common.saved')}</p>}
      <ErrorText error={save.error} />
    </form>
  );
}

/** What an avatar part looks like, with an accessible name. */
function PartPreview({ slot, value }: { slot: AvatarSlot; value: string }) {
  const { t } = useI18n();
  if (slot === 'glyph') return <span className="part__glyph">{value}</span>;
  if (slot === 'background') {
    return <span className="swatch" style={{ background: value }} role="img" aria-label={value} />;
  }
  const frame = value as 'none' | 'bronze' | 'silver' | 'gold' | 'neon';
  return <span>{t(`game.frame.${frame}`)}</span>;
}

function Shop({ balance }: { balance: number }) {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const items = useRuntimeState((r) =>
    Object.values(tenantGame(r.state, tenantId).items)
      .filter((i) => i.available)
      .sort((a, b) => a.price - b.price || a.name.localeCompare(b.name))
      .map((item) => ({ item, owned: ownsItem(r.state, tenantId, userId, item.id) })),
  );
  const buy = useAction(dispatch);
  return (
    <section className="card stack" aria-labelledby="shop-title">
      <h2 id="shop-title">{t('game.shop')}</h2>
      {items.length === 0 ? (
        <p className="muted">{t('game.shopEmpty')}</p>
      ) : (
        <ul className="shop">
          {items.map(({ item, owned }) => {
            const has = item.kind === 'avatar' && owned;
            return (
              <li key={item.id} className="shop__item">
                <ItemPreview item={item} />
                <strong>{item.name}</strong>
                {item.description && <span className="muted">{item.description}</span>}
                <span>🪙 {item.price}</span>
                {has ? (
                  <span className="tag">{t('game.owned')}</span>
                ) : (
                  <button
                    type="button"
                    className="secondary"
                    disabled={buy.pending || balance < item.price}
                    onClick={() => void buy.run(g.buy(userId, tenantId, item.id, item.price))}
                    aria-label={t('game.buyItem', { name: item.name })}
                  >
                    {balance < item.price ? t('game.notEnough') : t('game.buy')}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <ErrorText error={buy.error} />
    </section>
  );
}

function ItemPreview({ item }: { item: ShopItem }) {
  if (item.kind === 'freeze') return <span className="part__glyph">❄</span>;
  if (item.slot === 'frame') {
    return <AvatarView avatar={{ glyph: '🦊', background: '#1a7f5a', frame: item.value! }} />;
  }
  return <PartPreview slot={item.slot!} value={item.value!} />;
}

function Leaderboard({ hidden }: { hidden: boolean }) {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const name = useDisplayNames();
  const [week, setWeek] = useState(true);
  const rows = useRuntimeState((r) => {
    const tz = tenantGame(r.state, tenantId).settings.timezone;
    const since = week ? addDays(dayOf(new Date().toISOString(), tz), -6) : undefined;
    return leaderboard(r.state, tenantId, since).map((row) => ({
      ...row,
      avatar: avatarOf(r.state, tenantId, row.user),
    }));
  });
  const toggle = useAction(dispatch);
  const top = rows.slice(0, 10);
  const me = rows.find((x) => x.user === userId);
  const shown = me && !top.includes(me) ? [...top, me] : top;
  return (
    <section className="card stack" aria-labelledby="board-title">
      <div className="row">
        <h2 id="board-title">{t('game.leaderboard')}</h2>
        <label>
          <span className="visually-hidden">{t('game.period')}</span>
          <select
            value={week ? 'week' : 'all'}
            onChange={(e) => setWeek(e.target.value === 'week')}
          >
            <option value="week">{t('game.thisWeek')}</option>
            <option value="all">{t('game.allTime')}</option>
          </select>
        </label>
      </div>
      {shown.length === 0 ? (
        <p className="muted">{t('game.boardEmpty')}</p>
      ) : (
        <table className="table">
          <thead>
            <tr>
              <th scope="col">#</th>
              <th scope="col">{t('common.name')}</th>
              <th scope="col">{t('game.xp')}</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((row) => (
              <tr key={row.user} className={row.user === userId ? 'is-me' : undefined}>
                <td>{row.rank}</td>
                <th scope="row">
                  <span className="inline-center">
                    <AvatarView avatar={row.avatar} size="sm" />
                    {name(row.user)}
                  </span>
                </th>
                <td>{row.xp}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <label className="check">
        <input
          type="checkbox"
          checked={!hidden}
          onChange={(e) => void toggle.run(g.setHidden(userId, tenantId, !e.target.checked))}
        />
        {t('game.showMe')}
      </label>
      <ErrorText error={toggle.error} />
    </section>
  );
}

const REASONS: Record<string, MessageKey> = {
  'catalog.exercise.passed': 'game.reason.catalog.exercise.passed',
  'catalog.lesson.completed': 'game.reason.catalog.lesson.completed',
  'catalog.course.completed': 'game.reason.catalog.course.completed',
  'catalog.path.completed': 'game.reason.catalog.path.completed',
  'recognition.badge.awarded': 'game.reason.recognition.badge.awarded',
  'recognition.level.reached': 'game.reason.recognition.level.reached',
  'feedback.review.submitted': 'game.reason.feedback.review.submitted',
  'feedback.course.rated': 'game.reason.feedback.course.rated',
  'range.objective.passed': 'game.reason.range.objective.passed',
  'catalog.course.published': 'game.reason.catalog.course.published',
  'catalog.path.published': 'game.reason.catalog.path.published',
  'assessment.skills.rated': 'game.reason.assessment.skills.rated',
  'trainers.microbadge.awarded': 'game.reason.trainers.microbadge.awarded',
  'trainers.achievement.awarded': 'game.reason.trainers.achievement.awarded',
  'trainers.grade.awarded': 'game.reason.trainers.grade.awarded',
};

function History({ rewards }: { rewards: RewardRecord[] }) {
  const { t } = useI18n();
  const name = useDisplayNames();
  const nameOf = useNameOf();
  const recent = rewards.slice(-15).reverse();
  const describe = (r: RewardRecord) => {
    if (r.reason === 'streak') return t('game.reason.streak', { days: r.days ?? 0 });
    if (r.reason === 'grant') return t('game.reason.grant', { by: name(r.by ?? '') });
    const key = REASONS[r.reason];
    const what = r.object ? nameOf(r.object).name : '';
    return key ? t(key, { name: what }) : r.reason;
  };
  return (
    <section className="card stack" aria-labelledby="history-title">
      <h2 id="history-title">{t('game.history')}</h2>
      {recent.length === 0 ? (
        <p className="muted">{t('game.noHistory')}</p>
      ) : (
        <ul className="plain stack">
          {recent.map((r) => (
            <li key={r.event} className="row">
              <span>
                <time dateTime={r.at}>{new Date(r.at).toLocaleDateString()}</time> · {describe(r)}
                {r.note && <span className="muted"> · “{r.note}”</span>}
              </span>
              <span className="muted">
                {[r.xp ? `+${r.xp} ${t('game.xp')}` : '', r.coins ? `+${r.coins} 🪙` : '']
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function GiveCoins() {
  const { t } = useI18n();
  const { tenantId, tenant, userId, dispatch } = useOrg();
  const name = useDisplayNames();
  const people = Object.keys(tenant.members).filter((id) => id !== userId);
  const [to, setTo] = useState('');
  const [coins, setCoins] = useState(10);
  const [note, setNote] = useState('');
  const [sent, setSent] = useState(false);
  const give = useAction(async () => {
    await dispatch(g.grantCoins(userId, tenantId, to || people[0]!, coins, note.trim()));
    setNote('');
    setSent(true);
  });
  if (people.length === 0) return null;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSent(false);
    void give.run();
  };
  return (
    <form className="card stack" onSubmit={submit} aria-labelledby="give-title">
      <h2 id="give-title">{t('game.give')}</h2>
      <div className="inline">
        <label>
          {t('game.to')}
          <select value={to || people[0]} onChange={(e) => setTo(e.target.value)}>
            {people.map((id) => (
              <option key={id} value={id}>
                {name(id)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t('game.coins')}
          <input
            type="number"
            min={1}
            max={500}
            value={coins}
            onChange={(e) => setCoins(Math.trunc(Number(e.target.value)))}
          />
        </label>
        <label>
          {t('skills.note')}
          <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
        </label>
        <button type="submit" disabled={give.pending}>
          {t('game.giveButton')}
        </button>
      </div>
      {sent && <p role="status">{t('common.saved')}</p>}
      <ErrorText error={give.error} />
    </form>
  );
}
