import { Link } from 'react-router-dom';
import { activeTrainer, trainersOf, type Trainer, type TrainersTenant } from '@/modules/trainers';
import { useDisplayNames } from '../common/names';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { personPath } from '../people/access';
import { RankRing } from './RankRing';
import { initialsOf } from './ring';
import { useText } from './useTrainers';
import { useTrainerFace } from './TrainerCard';

/**
 * A person's name where they teach (a course, a session). Trainers who show their rank
 * get their ring, lit with the micro-badges they earned, and a link to their page.
 */
export function TrainerName({ userId }: { userId: string }) {
  const { tenantId } = useOrg();
  const name = useDisplayNames();
  const found = useRuntimeState((r) => {
    const programme = trainersOf(r.state, tenantId);
    const trainer = activeTrainer(r.state, tenantId, userId);
    return programme.framework && trainer?.showRank ? { programme, trainer } : undefined;
  });
  if (!found) return <span>{name(userId)}</span>;
  return <Shown {...found} />;
}

function Shown({ programme, trainer }: { programme: TrainersTenant; trainer: Trainer }) {
  const text = useText();
  const face = useTrainerFace(programme, trainer, false);
  return (
    <span className="trainer-name">
      <RankRing
        label={face.label}
        size={32}
        grade={face.grade}
        initials={initialsOf(face.name)}
        wheel={face.wheel}
        {...(face.rank ? { rank: face.rank, rankName: text(face.rank.name) } : {})}
      />
      <Link to={personPath(trainer.id)}>{face.name}</Link>
    </span>
  );
}

/** Several teachers, comma separated. */
export function TrainerNames({ people }: { people: string[] }) {
  return (
    <>
      {people.map((p, i) => (
        <span key={p}>
          {i > 0 && ', '}
          <TrainerName userId={p} />
        </span>
      ))}
    </>
  );
}
