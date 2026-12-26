import { MAX_RATING, MIN_RATING } from '@/modules/feedback';
import { useI18n } from '../i18n/I18nProvider';

const VALUES = Array.from({ length: MAX_RATING - MIN_RATING + 1 }, (_, i) => MIN_RATING + i);

/** 1 to 5 as a row of radio buttons, one group per criterion. */
export function RatingInput({
  legend,
  name,
  value,
  optional = false,
  onChange,
}: {
  legend: string;
  name: string;
  value: number | undefined;
  optional?: boolean;
  onChange: (value: number) => void;
}) {
  const { t } = useI18n();
  return (
    <fieldset className="rating">
      <legend>{legend}</legend>
      {VALUES.map((v) => (
        <label key={v} className="rating__option" title={t(`fb.scale.${v as 1 | 2 | 3 | 4 | 5}`)}>
          <input
            type="radio"
            name={name}
            value={v}
            checked={value === v}
            onChange={() => onChange(v)}
            required={!optional}
          />
          {v}
        </label>
      ))}
      <span className="hint">{t('fb.scaleHint')}</span>
    </fieldset>
  );
}

/** "★ 4.2 / 5" */
export function Score({ score }: { score: number }) {
  const { t } = useI18n();
  return (
    <span className="score" aria-label={t('fb.scoreLabel', { score })}>
      ★ {score.toLocaleString(undefined, { maximumFractionDigits: 2 })} / {MAX_RATING}
    </span>
  );
}
