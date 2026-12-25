import { useState } from 'react';
import { Link } from 'react-router-dom';
import { trainersDrafts as d, type Trainer, type TrainersTenant } from '@/modules/trainers';
import { ErrorText } from '../common/ErrorText';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useOrg } from '../session/RequireOrg';
import { downloadRing, initialsOf, readPhoto, ringSvg } from './ring';
import { useTrainerFace } from './TrainerCard';
import { useText } from './useTrainers';

/** What a trainer decides about their own rank: who sees it, its titles, its picture. */
export function RankSettings({
  programme,
  trainer,
}: {
  programme: TrainersTenant;
  trainer: Trainer;
}) {
  const { t } = useI18n();
  const text = useText();
  const face = useTrainerFace(programme, trainer, true);
  return (
    <section className="card stack" aria-labelledby="rank-settings">
      <h2 id="rank-settings">{t('trainers.myRank')}</h2>
      <Preferences trainer={trainer} />
      <Link to="/trainers/brief">{t('brief.link')}</Link>
      <RingDownload
        options={{
          grade: face.grade,
          initials: initialsOf(face.name),
          wheel: face.wheel,
          ...(face.rank ? { rank: face.rank, rankName: text(face.rank.name) } : {}),
        }}
      />
    </section>
  );
}

function Preferences({ trainer }: { trainer: Trainer }) {
  const { t } = useI18n();
  const { tenantId, userId, dispatch } = useOrg();
  const save = useAction((prefs: { showRank: boolean; feminine: boolean }) =>
    dispatch(d.profile(userId, tenantId, prefs)),
  );
  const prefs = { showRank: trainer.showRank, feminine: trainer.feminine };
  return (
    <fieldset className="checks">
      <legend className="visually-hidden">{t('trainers.preferences')}</legend>
      <label>
        <input
          type="checkbox"
          checked={trainer.showRank}
          disabled={save.pending}
          onChange={(e) => void save.run({ ...prefs, showRank: e.target.checked })}
        />
        {t('trainers.showRank')}
      </label>
      <label>
        <input
          type="checkbox"
          checked={trainer.feminine}
          disabled={save.pending}
          onChange={(e) => void save.run({ ...prefs, feminine: e.target.checked })}
        />
        {t('trainers.feminine')}
      </label>
      <ErrorText error={save.error} />
    </fieldset>
  );
}

/** Makes the ring picture for a profile photo. The photo never leaves this device. */
function RingDownload({ options }: { options: Parameters<typeof ringSvg>[0] }) {
  const { t } = useI18n();
  const [photo, setPhoto] = useState<string>();
  const action = useAction(() =>
    downloadRing(ringSvg({ ...options, ...(photo ? { photo } : {}) }), 'rank-ring.png'),
  );
  return (
    <details>
      <summary>{t('trainers.ringImage')}</summary>
      <div className="stack">
        <p className="hint">{t('trainers.ringImageHint')}</p>
        <label>
          {t('trainers.photo')}
          <input
            type="file"
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void readPhoto(file).then(setPhoto);
            }}
          />
        </label>
        <button type="button" disabled={action.pending} onClick={() => void action.run()}>
          {t('trainers.download')}
        </button>
        <ErrorText error={action.error} />
      </div>
    </details>
  );
}
