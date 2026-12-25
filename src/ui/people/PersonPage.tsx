import { Link, Navigate, useParams } from 'react-router-dom';
import { targetOf, tenantOf } from '@/modules/competency';
import { avatarOf, tenantGame } from '@/modules/gamification';
import { groupsState } from '@/modules/groups';
import { tenancyOf } from '@/modules/tenancy';
import { starProfile, type Trainer } from '@/modules/trainers';
import { useDisplayNames } from '../common/names';
import { NotFound } from '../common/NotFound';
import { ForgeView } from '../competency/forge/ForgePage';
import { useLocalized } from '../competency/common';
import { AvatarView } from '../gamification/AvatarView';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { Coaching } from '../trainers/Coaching';
import { RankRing } from '../trainers/RankRing';
import { initialsOf } from '../trainers/ring';
import { SkillsSection } from '../trainers/SkillsSection';
import { TeachingSection } from '../trainers/TeachingSection';
import { useTrainerFace } from '../trainers/TrainerCard';
import { useProgramme, useText } from '../trainers/useTrainers';
import { personPath, usePersonAccess, type PersonTab } from './access';
import { PersonOverview } from './PersonOverview';

/** `people/me` is the viewer's own page. */
export function PersonPage() {
  const { personId = '', tab = 'overview' } = useParams();
  const { userId } = useOrg();
  const person = personId === 'me' ? userId : personId;
  const access = usePersonAccess(person);
  const open = access.tabs.find((x) => x === tab);
  if (!open) return <NotFound />;
  if (personId === 'me') return <Navigate to={personPath(userId, open)} replace />;
  return <Person person={person} tab={open} access={access} key={person} />;
}

/** The trainer page of before: everyone has one page now. */
export function TrainerRedirect() {
  const { trainerId = '' } = useParams();
  return <Navigate to={personPath(trainerId)} replace />;
}

/**
 * One person, one page, whether they learn, teach or both: who they are, then what they
 * achieved, their skills, what they taught and, for a trainer, their coaching file.
 */
function Person({
  person,
  tab,
  access,
}: {
  person: string;
  tab: PersonTab;
  access: ReturnType<typeof usePersonAccess>;
}) {
  const { t } = useI18n();
  const { sees, reads, tabs, active, trainer } = access;
  const programme = useProgramme();
  return (
    <section className="stack">
      <Header person={person} access={access} />
      <nav className="tabs" aria-label={t('person.sections')}>
        {tabs.map((x) => (
          <Link
            key={x}
            to={personPath(person, x)}
            {...(x === tab ? { 'aria-current': 'page' as const } : {})}
          >
            {t(`person.tab.${x}`)}
          </Link>
        ))}
      </nav>
      {trainer && !active && <p role="note">{t('trainers.withdrawn')}</p>}
      {tab === 'overview' && (
        <PersonOverview person={person} sees={sees} {...(trainer ? { trainer } : {})} />
      )}
      {tab === 'skills' && (
        <>
          {sees && (
            <section className="stack" aria-labelledby="person-forge">
              <h2 id="person-forge">{t('forge.title')}</h2>
              <ForgeView person={person} nested />
            </section>
          )}
          {trainer && (
            <>
              <SkillsSection
                programme={programme}
                trainer={trainer}
                {...(reads ? { profile: starProfile(programme.framework!, trainer) } : {})}
              />
              {!reads && (
                <p role="note" className="muted">
                  {t('trainers.private')}
                </p>
              )}
            </>
          )}
        </>
      )}
      {tab === 'teaching' && <TeachingSection userId={person} />}
      {tab === 'coaching' && <Coaching framework={programme.framework!} trainer={trainer!} />}
    </section>
  );
}

function Header({
  person,
  access: { sees, reads, trainer },
}: {
  person: string;
  access: ReturnType<typeof usePersonAccess>;
}) {
  const { t, locale } = useI18n();
  const { tenantId, userId } = useOrg();
  const name = useDisplayNames();
  const { label } = useLocalized();
  const view = useRuntimeState((r) => {
    const target = sees ? targetOf(r.state, tenantId, person) : undefined;
    return {
      roles: tenancyOf(r.state).tenants[tenantId]?.members[person]?.roles ?? [],
      groups: sees
        ? Object.values(groupsState(r.state).groups)
            .filter((g) => g.tenant === tenantId && !g.archived && g.members[person])
            .map((g) => g.name)
            .sort((a, b) => a.localeCompare(b, locale))
        : [],
      target: target ? tenantOf(r.state, tenantId).values[target] : undefined,
      avatar: tenantGame(r.state, tenantId).settings.enabled
        ? avatarOf(r.state, tenantId, person)
        : undefined,
    };
  });
  return (
    <header className="person-head">
      {trainer ? (
        <Ring trainer={trainer} reads={reads} />
      ) : (
        view.avatar && <AvatarView avatar={view.avatar} size="lg" />
      )}
      <div className="stack-tight">
        <h1>{name(person)}</h1>
        <p className="muted">
          {[
            view.roles.map((role) => t(`role.${role}`)).join(', '),
            view.groups.length > 0 && t('person.groups', { names: view.groups.join(', ') }),
          ]
            .filter(Boolean)
            .join(' · ')}
        </p>
        {trainer && <Grade trainer={trainer} reads={reads} />}
        {view.target && (
          <p>
            {t(person === userId ? 'person.myTarget' : 'person.target')}:{' '}
            <strong>{label(view.target)}</strong>
          </p>
        )}
      </div>
    </header>
  );
}

/** A trainer's picture: their ring, lit with the micro-badges they earned. */
function Ring({ trainer, reads }: { trainer: Trainer; reads: boolean }) {
  const text = useText();
  const face = useTrainerFace(useProgramme(), trainer, reads);
  return (
    <RankRing
      size={80}
      label={face.label}
      grade={face.grade}
      initials={initialsOf(face.name)}
      wheel={face.wheel}
      {...(face.rank ? { rank: face.rank, rankName: text(face.rank.name) } : {})}
    />
  );
}

function Grade({ trainer, reads }: { trainer: Trainer; reads: boolean }) {
  const { t } = useI18n();
  const text = useText();
  const face = useTrainerFace(useProgramme(), trainer, reads);
  if (face.grade === 0) {
    return <p className="muted">{t(face.shown ? 'trainers.noGradeYet' : 'trainers.rankHidden')}</p>;
  }
  return (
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
  );
}
