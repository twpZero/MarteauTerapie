import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AVATAR_SLOTS,
  DEFAULT_SETTINGS,
  FRAMES,
  gameDrafts as g,
  REWARDED_TYPES,
  TEACHING,
  tenantGame,
  type AvatarSlot,
  type GameSettings,
  type ItemKind,
  type ShopItem,
} from '@/modules/gamification';
import { can } from '@/modules/tenancy';
import { ErrorText } from '../common/ErrorText';
import { newId } from '../common/ids';
import { NotFound } from '../common/NotFound';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';

const num = (v: string) => Math.max(0, Math.trunc(Number(v) || 0));
const zones = (): string[] => {
  const intl = Intl as unknown as { supportedValuesOf?: (k: string) => string[] };
  return intl.supportedValuesOf?.('timeZone') ?? [];
};

export function ManageGamePage() {
  const { t } = useI18n();
  const { tenantId, userId } = useOrg();
  const manager = useRuntimeState((r) => can(r.state, tenantId, userId, 'gamification.manage'));
  if (!manager) return <NotFound />;
  return (
    <section className="stack">
      <p>
        <Link to="/rewards">← {t('game.title')}</Link>
      </p>
      <h1>{t('game.manage')}</h1>
      <SettingsForm />
      <Items />
    </section>
  );
}

function SettingsForm() {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const current = useRuntimeState((r) => tenantGame(r.state, tenantId).settings);
  const [draft, setDraft] = useState<GameSettings>(current);
  const [saved, setSaved] = useState(false);
  const save = useAction(async () => {
    await dispatch(g.saveSettings(userId, tenantId, draft));
    setSaved(true);
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSaved(false);
    void save.run();
  };
  const reward = (type: string) =>
    draft.rewards[type] ?? DEFAULT_SETTINGS.rewards[type] ?? { xp: 0, coins: 0 };
  const setReward = (type: string, patch: Partial<{ xp: number; coins: number }>) =>
    setDraft({ ...draft, rewards: { ...draft.rewards, [type]: { ...reward(type), ...patch } } });
  const setBonus = (i: number, patch: Partial<GameSettings['streakBonuses'][number]>) =>
    setDraft({
      ...draft,
      streakBonuses: draft.streakBonuses.map((b, j) => (j === i ? { ...b, ...patch } : b)),
    });

  return (
    <form className="card stack" onSubmit={submit} aria-labelledby="game-settings-title">
      <h2 id="game-settings-title">{t('game.settings')}</h2>
      <div className="inline">
        <label className="check">
          <input
            type="checkbox"
            checked={draft.enabled}
            onChange={(e) => setDraft({ ...draft, enabled: e.target.checked })}
          />
          {t('game.enabled')}
        </label>
        <label className="check">
          <input
            type="checkbox"
            checked={draft.leaderboard}
            onChange={(e) => setDraft({ ...draft, leaderboard: e.target.checked })}
          />
          {t('game.showLeaderboard')}
        </label>
        <label>
          {t('game.timezone')}
          <input
            list="time-zones"
            value={draft.timezone}
            onChange={(e) => setDraft({ ...draft, timezone: e.target.value })}
            required
          />
          <datalist id="time-zones">
            {zones().map((z) => (
              <option key={z} value={z} />
            ))}
          </datalist>
        </label>
      </div>
      <p className="hint">{t('game.leaderboardHint')}</p>
      {(
        [
          ['game.forLearning', REWARDED_TYPES.filter((type) => !TEACHING.includes(type))],
          ['game.forTeaching', TEACHING],
        ] as const
      ).map(([caption, types]) => (
        <table key={caption} className="table">
          <caption>{t(caption)}</caption>
          <thead>
            <tr>
              <th scope="col">{t('game.when')}</th>
              <th scope="col">{t('game.xp')}</th>
              <th scope="col">{t('game.coins')}</th>
            </tr>
          </thead>
          <tbody>
            {types.map((type) => (
              <tr key={type}>
                <th scope="row">{t(`game.on.${type}`)}</th>
                <td>
                  <input
                    type="number"
                    min={0}
                    max={10000}
                    aria-label={`${t('game.xp')}: ${t(`game.on.${type}`)}`}
                    value={reward(type).xp}
                    onChange={(e) => setReward(type, { xp: num(e.target.value) })}
                  />
                </td>
                <td>
                  <input
                    type="number"
                    min={0}
                    max={1000}
                    aria-label={`${t('game.coins')}: ${t(`game.on.${type}`)}`}
                    value={reward(type).coins}
                    onChange={(e) => setReward(type, { coins: num(e.target.value) })}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ))}
      <fieldset className="stack">
        <legend>{t('game.streakBonuses')}</legend>
        {draft.streakBonuses.map((b, i) => (
          <div key={i} className="inline">
            <label>
              {t('game.bonusDays')}
              <input
                type="number"
                min={2}
                max={365}
                value={b.days}
                onChange={(e) => setBonus(i, { days: num(e.target.value) })}
              />
            </label>
            <label>
              {t('game.xp')}
              <input
                type="number"
                min={0}
                value={b.xp}
                onChange={(e) => setBonus(i, { xp: num(e.target.value) })}
              />
            </label>
            <label>
              {t('game.coins')}
              <input
                type="number"
                min={0}
                value={b.coins}
                onChange={(e) => setBonus(i, { coins: num(e.target.value) })}
              />
            </label>
            <button
              type="button"
              className="secondary"
              onClick={() =>
                setDraft({ ...draft, streakBonuses: draft.streakBonuses.filter((_, j) => j !== i) })
              }
            >
              {t('common.remove')}
            </button>
          </div>
        ))}
        {draft.streakBonuses.length < 10 && (
          <p>
            <button
              type="button"
              className="secondary"
              onClick={() =>
                setDraft({
                  ...draft,
                  streakBonuses: [...draft.streakBonuses, { days: 14, xp: 0, coins: 0 }],
                })
              }
            >
              {t('game.addBonus')}
            </button>
          </p>
        )}
      </fieldset>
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

function Items() {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const items = useRuntimeState((r) =>
    Object.values(tenantGame(r.state, tenantId).items).sort((a, b) => a.price - b.price),
  );
  const [editing, setEditing] = useState<string | null>(null);
  const action = useAction(async (list: (() => ReturnType<typeof dispatch>)[]) => {
    for (const step of list) await step();
  });
  const toggle = (item: ShopItem) =>
    void action.run([
      () =>
        dispatch(
          g.saveItem(userId, tenantId, item.id, { ...withoutId(item), available: !item.available }),
        ),
    ]);
  return (
    <section className="card stack" aria-labelledby="items-title">
      <div className="row">
        <h2 id="items-title">{t('game.shop')}</h2>
        <button type="button" onClick={() => setEditing('')}>
          {t('game.newItem')}
        </button>
      </div>
      {editing === '' && <ItemForm onDone={() => setEditing(null)} />}
      <ul className="plain stack">
        {items.map((item) => (
          <li key={item.id} className="stack">
            <div className="row">
              <span>
                {item.name} <span className="muted">· 🪙 {item.price}</span>
                {!item.available && <span className="tag muted-tag">{t('game.withdrawn')}</span>}
              </span>
              <span className="inline">
                <button
                  type="button"
                  className="secondary"
                  onClick={() => setEditing(item.id)}
                  aria-label={`${t('common.edit')}: ${item.name}`}
                >
                  {t('common.edit')}
                </button>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => toggle(item)}
                  aria-label={`${item.available ? t('game.withdraw') : t('game.offer')}: ${item.name}`}
                >
                  {item.available ? t('game.withdraw') : t('game.offer')}
                </button>
              </span>
            </div>
            {editing === item.id && <ItemForm item={item} onDone={() => setEditing(null)} />}
          </li>
        ))}
      </ul>
      <ErrorText error={action.error} />
    </section>
  );
}

const withoutId = ({ id: _id, ...rest }: ShopItem) => rest;

function ItemForm({ item, onDone }: { item?: ShopItem; onDone: () => void }) {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const [name, setName] = useState(item?.name ?? '');
  const [description, setDescription] = useState(item?.description ?? '');
  const [kind, setKind] = useState<ItemKind>(item?.kind ?? 'avatar');
  const [slot, setSlot] = useState<AvatarSlot>(item?.slot ?? 'glyph');
  const [value, setValue] = useState(item?.value ?? '');
  const [price, setPrice] = useState(item?.price ?? 50);
  const save = useAction(async () => {
    await dispatch(
      g.saveItem(userId, tenantId, item?.id ?? newId('item'), {
        name,
        description,
        kind,
        ...(kind === 'avatar'
          ? { slot, value: slot === 'background' && !value ? '#000000' : value }
          : {}),
        price,
        available: item?.available ?? true,
      }),
    );
    onDone();
  });
  const title = item ? t('game.editItem', { name: item.name }) : t('game.newItem');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    void save.run();
  };
  return (
    <form className="stack bordered" onSubmit={submit} aria-label={title}>
      <h3>{title}</h3>
      <div className="inline">
        <label>
          {t('common.name')}
          <input value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} />
        </label>
        <label>
          {t('game.kind')}
          <select value={kind} onChange={(e) => setKind(e.target.value as ItemKind)}>
            <option value="avatar">{t('game.kind.avatar')}</option>
            <option value="freeze">{t('game.kind.freeze')}</option>
          </select>
        </label>
        {kind === 'avatar' && (
          <>
            <label>
              {t('game.slot')}
              <select
                value={slot}
                onChange={(e) => {
                  setSlot(e.target.value as AvatarSlot);
                  setValue('');
                }}
              >
                {AVATAR_SLOTS.map((s) => (
                  <option key={s} value={s}>
                    {t(`game.slot.${s}`)}
                  </option>
                ))}
              </select>
            </label>
            {slot === 'frame' ? (
              <label>
                {t('game.value')}
                <select value={value} onChange={(e) => setValue(e.target.value)} required>
                  <option value="" />
                  {FRAMES.filter((f) => f !== 'none').map((f) => (
                    <option key={f} value={f}>
                      {t(`game.frame.${f}`)}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <label>
                {t('game.value')}
                <input
                  type={slot === 'background' ? 'color' : 'text'}
                  value={value || (slot === 'background' ? '#000000' : '')}
                  onChange={(e) => setValue(e.target.value)}
                  required
                  size={4}
                />
              </label>
            )}
          </>
        )}
        <label>
          {t('game.price')}
          <input
            type="number"
            min={0}
            max={100000}
            value={price}
            onChange={(e) => setPrice(num(e.target.value))}
          />
        </label>
      </div>
      <label>
        {t('common.description')}
        <input
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          maxLength={500}
        />
      </label>
      <div className="inline">
        <button type="submit" disabled={save.pending}>
          {t('common.save')}
        </button>
        <button type="button" className="secondary" onClick={onDone}>
          {t('common.cancel')}
        </button>
      </div>
      <ErrorText error={save.error} />
    </form>
  );
}
