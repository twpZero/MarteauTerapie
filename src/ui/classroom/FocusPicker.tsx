import { MAX_FOCUS } from '@/modules/classroom';
import { groupsState } from '@/modules/groups';
import { useFramework, useLocalized } from '../competency/common';
import { SkillPicker } from '../competency/SkillPicker';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntimeState } from '../runtime/RuntimeProvider';

/**
 * The skills a session works on: chosen ones as checked boxes, and the skill picker to add
 * more, which shows how many of the session's learners started each one.
 */
export function FocusPicker({
  value,
  onChange,
  groups = [],
}: {
  value: string[];
  onChange: (focus: string[]) => void;
  /** Groups the session is for */
  groups?: string[];
}) {
  const { t } = useI18n();
  const framework = useFramework();
  const loc = useLocalized();
  const learners = useRuntimeState((r) => {
    const all = groupsState(r.state).groups;
    const ids = groups.flatMap((g) =>
      Object.entries(all[g]?.members ?? {})
        .filter(([, role]) => role === 'member')
        .map(([u]) => u),
    );
    return [...new Set(ids)];
  });
  const full = value.length >= MAX_FOCUS;

  return (
    <fieldset className="stack">
      <legend>{t('focus.title')}</legend>
      <p className="hint">{t('focus.hint')}</p>
      {value.length === 0 ? (
        <p className="muted">{t('focus.none')}</p>
      ) : (
        <ul className="plain focus-list">
          {value.map((id) => {
            const item = loc.name(framework.competencies[id], id);
            return (
              <li key={id}>
                <label className="check">
                  <input
                    type="checkbox"
                    checked
                    aria-label={t('focus.remove', { item })}
                    onChange={() => onChange(value.filter((x) => x !== id))}
                  />
                  {item}
                </label>
              </li>
            );
          })}
        </ul>
      )}
      {!full && (
        <SkillPicker
          chosen={value}
          onPick={(id) => onChange([...value, id])}
          learners={learners}
          searchLabel={t('focus.search')}
        />
      )}
    </fieldset>
  );
}
