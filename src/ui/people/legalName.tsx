import { useId, useState, type FormEvent } from 'react';
import { can, LEGAL_NAME_MAX, legalNameOf, tenancyDrafts as d } from '@/modules/tenancy';
import { keyProblem } from '../classroom/keys';
import { ErrorText } from '../common/ErrorText';
import { useDisplayNames } from '../common/names';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';

/**
 * The name official documents print: the legal name where this device can read it, else
 * the display name. Use it for certificates and verifiable badges only.
 */
export function useOfficialName(): (userId: string) => string {
  const { tenantId } = useOrg();
  const display = useDisplayNames();
  const legal = useRuntimeState((r) => (id: string) => legalNameOf(r.state, tenantId, id));
  return (id) => legal(id) ?? display(id);
}

/** The person's legal name, if this device can read it. */
export function useLegalName(person: string): string | undefined {
  const { tenantId } = useOrg();
  return useRuntimeState((r) => legalNameOf(r.state, tenantId, person));
}

/** Who may write someone's legal name: the person, and staff who invite members. */
export function useMayEditLegalName(person: string): boolean {
  const { tenantId, userId } = useOrg();
  return useRuntimeState(
    (r) => person === userId || can(r.state, tenantId, userId, 'members.invite'),
  );
}

/**
 * The legal name and a form to change it. It is sealed with the person's key: only they and
 * the organisation's staff can read it, and it only appears on official documents.
 */
export function LegalNameForm({ person, compact }: { person: string; compact?: boolean }) {
  const { t } = useI18n();
  const { tenantId, userId, tenant, dispatch } = useOrg();
  const display = useDisplayNames();
  const current = useLegalName(person) ?? '';
  const mayEdit = useMayEditLegalName(person);
  // Follows the stored name (it may be opened after the page shows) until edited.
  const [edited, setEdited] = useState<string>();
  const value = edited ?? current;
  const [saved, setSaved] = useState(false);
  const id = useId();
  const save = useAction(async () => {
    await dispatch(d.setLegalName(userId, tenantId, person, value));
    // The edit stays shown: the stored name follows once this device has opened it.
    setSaved(true);
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    setSaved(false);
    void save.run();
  };
  const mine = person === userId;
  if (!mayEdit) return null;
  return (
    <form className={compact ? 'inline' : 'card stack'} onSubmit={submit} aria-labelledby={id}>
      {!compact && <h2 id={id}>{t('legal.title')}</h2>}
      <label id={compact ? id : undefined}>
        {mine ? t('legal.mine') : t('legal.theirs', { name: display(person) })}
        <input
          value={value}
          maxLength={LEGAL_NAME_MAX}
          autoComplete={mine ? 'name' : 'off'}
          onChange={(e) => {
            setEdited(e.target.value);
            setSaved(false);
          }}
        />
      </label>
      <button
        type="submit"
        className={compact ? 'secondary' : undefined}
        disabled={save.pending || saved || value.trim() === current}
      >
        {t('legal.save')}
      </button>
      {!compact && (
        <p className="hint">
          {t(mine ? 'legal.hint' : 'legal.hintTheirs', { org: tenant.name, name: display(person) })}
        </p>
      )}
      <p className="hint" role="status">
        {saved ? t(value.trim() ? 'legal.saved' : 'legal.cleared') : ''}
      </p>
      <ErrorText error={keyProblem(save.error) ? t('legal.notYet') : save.error} />
    </form>
  );
}
