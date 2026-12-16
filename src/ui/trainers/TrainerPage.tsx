import { useState, type ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  starProfile,
  trainersDrafts as d,
  type Trainer,
  type TrainersTenant,
} from '@/modules/trainers';
import { ErrorText } from '../common/ErrorText';
import { NotFound } from '../common/NotFound';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useOrg } from '../session/RequireOrg';
import { AchievementsSection } from './AchievementsSection';
import { CredentialsSection } from './CredentialsSection';
import { GradeSection } from './GradeSection';
import { LogbookSection } from './LogbookSection';
import { ObservationsSection } from './ObservationsSection';
import { PlanSection } from './PlanSection';
import { RankRing } from './RankRing';
import { downloadRing, initialsOf, readPhoto, ringSvg } from './ring';
import { SkillsSection } from './SkillsSection';
import { TeachingSection } from './TeachingSection';
import { useTrainerFace } from './TrainerCard';
import { useLockedCoaching, useProgramme, useRights, useText } from './useTrainers';

/**
 * One trainer: rank, then one card per skill with its stars and micro-badges, achievements,
 * and for the trainer and their coaches the grade, observed sessions, logbook and plan.
 */
export function TrainerPage() {
  const { trainerId = '' } = useParams();
  const { t } = useI18n();
  const programme = useProgramme();
  const trainer = programme.trainers[trainerId];
  const rights = useRights(trainerId);
  const locked = useLockedCoaching(trainerId);
  if (!trainer || !programme.framework) return <NotFound />;
  const profile = rights.reads ? starProfile(programme.framework, trainer) : undefined;
  const framework = programme.framework;
  const logbook = {
    id: 'logbook',
    label: t('trainers.logbook'),
    node: <LogbookSection framework={framework} trainer={trainer} self={rights.self} />,
  };

  return (
    <section className="stack">
      <p>
        <Link to="/trainers">← {t('trainers.title')}</Link>
      </p>
      <Header programme={programme} trainer={trainer} reads={rights.reads} self={rights.self} />
      {trainer.withdrawn && <p role="note">{t('trainers.withdrawn')}</p>}
      {rights.reads && locked > 0 && (
        <p role="status" className="muted">
          {t('trainers.locked', { count: locked })}
        </p>
      )}
      <Parts
        parts={[
          // The trainer's weekly task comes first for them; readers start from the grade.
          ...(profile && rights.self ? [logbook] : []),
          ...(profile
            ? [
                {
                  id: 'grade',
                  label: t('trainers.grade'),
                  node: (
                    <GradeSection
                      framework={programme.framework}
                      trainer={trainer}
                      profile={profile}
                      evaluates={rights.evaluates}
                    />
                  ),
                },
              ]
            : []),
          ...(profile && !rights.self ? [logbook] : []),
          ...(profile
            ? [
                {
                  id: 'observations',
                  label: t('trainers.observations'),
                  node: (
                    <ObservationsSection
                      framework={programme.framework}
                      trainer={trainer}
                      profile={profile}
                      evaluates={rights.evaluates}
                      self={rights.self}
                    />
                  ),
                },
                {
                  id: 'plan',
                  label: t('trainers.plan'),
                  node: (
                    <PlanSection
                      framework={programme.framework}
                      trainer={trainer}
                      profile={profile}
                      edits={rights.evaluates || rights.self}
                    />
                  ),
                },
              ]
            : []),
          {
            id: 'teaching',
            label: t('teaching.title'),
            node: <TeachingSection userId={trainer.id} />,
          },
          {
            id: 'skills',
            label: t('trainers.skills'),
            node: (
              <SkillsSection
                programme={programme}
                trainer={trainer}
                {...(profile ? { profile } : {})}
              />
            ),
          },
          {
            id: 'achievements',
            label: t('trainers.achievements'),
            node: (
              <AchievementsSection
                programme={programme}
                trainer={trainer}
                evaluates={rights.evaluates}
              />
            ),
          },
          ...(rights.self
            ? [
                {
                  id: 'credentials',
                  label: t('trainers.credentials'),
                  node: <CredentialsSection framework={programme.framework} trainer={trainer} />,
                },
              ]
            : []),
        ]}
      />
      {!profile && (
        <p role="note" className="muted">
          {t('trainers.private')}
        </p>
      )}
    </section>
  );
}

interface Part {
  id: string;
  label: string;
  node: ReactNode;
}

/** The page's sections, with a menu to jump to each: the page is long. */
function Parts({ parts }: { parts: Part[] }) {
  const { t } = useI18n();
  // The router owns the URL's "#", so jumps scroll instead of changing it.
  const jump = (id: string) => {
    const el = document.getElementById(`part-${id}`);
    el?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
    el?.focus({ preventScroll: true });
  };
  return (
    <>
      <nav aria-label={t('trainers.onThisPage')} className="inline page-parts">
        {parts.map((p) => (
          <button key={p.id} type="button" className="link" onClick={() => jump(p.id)}>
            {p.label}
          </button>
        ))}
      </nav>
      {parts.map((p) => (
        <div key={p.id} id={`part-${p.id}`} tabIndex={-1} className="stack page-part">
          {p.node}
        </div>
      ))}
    </>
  );
}

function Header({
  programme,
  trainer,
  reads,
  self,
}: {
  programme: TrainersTenant;
  trainer: Trainer;
  reads: boolean;
  self: boolean;
}) {
  const { t } = useI18n();
  const text = useText();
  const face = useTrainerFace(programme, trainer, reads || self);
  return (
    <div className="trainer-head">
      <RankRing
        size={120}
        label={face.label}
        grade={face.grade}
        initials={initialsOf(face.name)}
        wheel={face.wheel}
        {...(face.rank ? { rank: face.rank, rankName: text(face.rank.name) } : {})}
      />
      <div className="stack-tight">
        <h1>{face.name}</h1>
        {face.grade > 0 ? (
          <p>
            <strong>{face.title}</strong>
            {face.rank && (
              <>
                {' · '}
                {text(face.rank.name)}
                {face.rank.motto && <span className="muted"> · {text(face.rank.motto)}</span>}
              </>
            )}
          </p>
        ) : (
          <p className="muted">
            {face.shown ? t('trainers.noGradeYet') : t('trainers.rankHidden')}
          </p>
        )}
        {self && <Preferences trainer={trainer} />}
        {self && <Link to="/trainers/brief">{t('brief.link')}</Link>}
        {self && (
          <RingDownload
            options={{
              grade: face.grade,
              initials: initialsOf(face.name),
              wheel: face.wheel,
              ...(face.rank ? { rank: face.rank, rankName: text(face.rank.name) } : {}),
            }}
          />
        )}
      </div>
    </div>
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
