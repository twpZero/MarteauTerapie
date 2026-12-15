import { leaves, type RequirementExpr } from '@/core';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { satisfied } from './expr';
import { useDescribe } from './useRequirements';

/** Each requirement with whether the current user meets it. */
export function RequirementChecklist({ expr }: { expr: RequirementExpr }) {
  const { t } = useI18n();
  const { tenantId, userId } = useOrg();
  const describe = useDescribe();
  const items = useRuntimeState((r) =>
    leaves(expr).map((req) => ({
      req,
      met: satisfied(r.state.progress(req, { tenant: tenantId, user: userId }), req),
    })),
  );
  const intro =
    'kind' in expr || 'all' in expr
      ? t('req.all')
      : 'any' in expr
        ? t('req.any')
        : 'atLeast' in expr
          ? t('req.atLeast', { n: expr.atLeast })
          : '';
  return (
    <div className="stack">
      {items.length > 1 && intro && <p className="muted">{intro}</p>}
      <ul className="plain checklist">
        {items.map(({ req, met }) => (
          <li key={`${req.kind}|${req.ref}`} className={met ? 'met' : 'unmet'}>
            <span aria-hidden="true">{met ? '✓' : '○'}</span> {describe(req)}{' '}
            <span className="visually-hidden">({met ? t('req.met') : t('req.notMet')})</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
