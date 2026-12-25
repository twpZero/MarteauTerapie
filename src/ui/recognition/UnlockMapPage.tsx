import { Link } from 'react-router-dom';
import { UnlockGraph, type RequirementExpr } from '@/core';
import { catalogOf } from '@/modules/catalog';
import { tenantOf as competenciesOf } from '@/modules/competency';
import { tenantRecognition } from '@/modules/recognition';
import { can } from '@/modules/tenancy';
import { NotFound } from '../common/NotFound';
import { useI18n } from '../i18n/I18nProvider';
import { COUNTERS } from '../requirements/useRequirements';
import { useDescribeExpr } from '../requirements/useRequirements';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useReaderState } from '../translate/useReading';
import { useOrg } from '../session/RequireOrg';

type Kind = 'course' | 'lesson' | 'competency' | 'badge' | 'level' | 'milestone';

interface Node {
  id: string;
  kind: Kind;
  name: string;
  to: string;
  requires?: RequirementExpr;
}

/** Every lockable item of the organisation, as one graph. */
function useNodes(): { nodes: Node[]; known: Set<string> } {
  const { tenantId } = useOrg();
  return useReaderState((r) => {
    const cat = catalogOf(r.state);
    const skills = competenciesOf(r.state, tenantId).competencies;
    const rec = tenantRecognition(r.state, tenantId);
    const courses = Object.values(cat.courses).filter((c) => c.tenant === tenantId && !c.archived);
    const nodes: Node[] = [
      ...courses.map((c) => ({
        id: c.id,
        kind: 'course' as const,
        name: c.title,
        to: `/courses/${c.id}/edit`,
        ...(c.requires ? { requires: c.requires } : {}),
      })),
      ...courses.flatMap((c) =>
        c.lessons.flatMap((id) => {
          const l = cat.lessons[id];
          return l
            ? [
                {
                  id: l.id,
                  kind: 'lesson' as const,
                  name: `${c.title} › ${l.title}`,
                  to: `/courses/${c.id}/lessons/${l.id}/edit`,
                  ...(l.requires ? { requires: l.requires } : {}),
                },
              ]
            : [];
        }),
      ),
      ...Object.values(skills)
        .filter((c) => !c.archived)
        .map((c) => ({
          id: c.id,
          kind: 'competency' as const,
          name: c.name,
          to: `/competencies/${c.id}`,
          ...(c.requires ? { requires: c.requires } : {}),
        })),
      ...Object.values(rec.badges)
        .filter((b) => !b.archived)
        .map((b) => ({
          id: b.id,
          kind: 'badge' as const,
          name: `${b.icon} ${b.name}`,
          to: `/badges/${b.id}`,
          ...(b.criteria ? { requires: b.criteria } : {}),
        })),
      ...Object.values(rec.tracks)
        .filter((x) => !x.archived)
        .map((x) => ({
          id: x.id,
          kind: 'level' as const,
          name: x.name,
          to: '/badges/manage',
          requires: { all: x.steps.map((s) => s.requires) },
        })),
      ...Object.values(rec.milestones).map((m) => ({
        id: m.id,
        kind: 'milestone' as const,
        name: m.name,
        to: '/badges/manage',
        requires: m.requires,
      })),
    ];
    const known = new Set<string>([
      ...Object.keys(cat.paths),
      ...Object.keys(cat.exercises),
      ...COUNTERS,
    ]);
    return { nodes, known };
  });
}

export function UnlockMapPage() {
  const { t } = useI18n();
  const { tenantId, userId } = useOrg();
  const author = useRuntimeState((r) => can(r.state, tenantId, userId, 'content.author'));
  const { nodes, known } = useNodes();
  const describe = useDescribeExpr();
  if (!author) return <NotFound />;

  const graph = new UnlockGraph(nodes);
  const problems = graph.validate((req) => known.has(req.ref) || known.has(req.kind));
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const rows = nodes
    .map((n) => ({ node: n, unlocks: graph.dependents(n.id).map((id) => byId.get(id)!) }))
    .filter(({ node, unlocks }) => node.requires || unlocks.length > 0);

  return (
    <section className="stack">
      <p>
        <Link to="/badges">← {t('rec.title')}</Link>
      </p>
      <h1>{t('um.title')}</h1>
      <p className="lead">{t('um.intro')}</p>
      {problems.length === 0 ? (
        <p className="muted">{t('um.ok')}</p>
      ) : (
        <ul className="plain" role="alert">
          {problems.map((p) => (
            <li key={p} className="error">
              {p}
            </li>
          ))}
        </ul>
      )}
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th scope="col">{t('rm.name')}</th>
              <th scope="col">{t('um.requires')}</th>
              <th scope="col">{t('um.unlocks')}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ node, unlocks }) => (
              <tr key={`${node.kind}:${node.id}`}>
                <th scope="row">
                  <span className="tag muted-tag">{t(`um.kind.${node.kind}`)}</span>{' '}
                  <Link to={node.to}>{node.name}</Link>
                </th>
                <td>{node.requires ? describe(node.requires) : '—'}</td>
                <td>{unlocks.length ? unlocks.map((u) => u.name).join(', ') : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
