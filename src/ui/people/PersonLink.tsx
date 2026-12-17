import { Link } from 'react-router-dom';
import { useDisplayNames } from '../common/names';
import { personPath, useCanSeePerson } from './access';

/** A person's name, linking to their page when the viewer may open it. */
export function PersonLink({ person }: { person: string }) {
  const name = useDisplayNames();
  const canSee = useCanSeePerson();
  return canSee(person) ? <Link to={personPath(person)}>{name(person)}</Link> : <>{name(person)}</>;
}
