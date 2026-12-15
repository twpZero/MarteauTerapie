import { useId, useState, type ChangeEvent } from 'react';
import { GAME_HEIGHT, GAME_RESULT, jsonBytes, MAX_CONTENT_BYTES } from '@/modules/catalog';
import { useI18n } from '../i18n/I18nProvider';

/** The call a game makes to report a result; the prose around it is translated. */
export const REPORT_CALL = `window.parent.postMessage({ type: '${GAME_RESULT}', score: SCORE, passed: PASSED }, '*')`;

interface Props {
  html: string;
  height: number;
  onHtml: (html: string) => void;
  onHeight: (height: number) => void;
  /** Exercises are graded, so the instructions insist on reporting a result. */
  scored?: boolean;
}

/** HTML from a file or pasted, its size against the sync limit, and a brief for Claude. */
export function GameSource({ html, height, onHtml, onHeight, scored = false }: Props) {
  const { t } = useI18n();
  const id = useId();
  const [copied, setCopied] = useState(false);
  const bytes = jsonBytes(html);
  const tooBig = bytes > MAX_CONTENT_BYTES;
  const brief = `${t('gameBlock.brief', { max: MAX_CONTENT_BYTES / 1000 })}\n\n${REPORT_CALL}\n\n${t(
    scored ? 'gameBlock.briefScored' : 'gameBlock.briefOptional',
  )}`;

  const load = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onHtml(await file.text());
  };
  const copy = async () => {
    await navigator.clipboard?.writeText(brief);
    setCopied(true);
  };

  return (
    <div className="stack">
      <label>
        {t('gameBlock.file')}
        <input
          type="file"
          accept=".html,.htm,text/html"
          onChange={(e) => void load(e).catch(() => undefined)}
        />
      </label>
      <label>
        {t('gameBlock.html')}
        <textarea
          rows={6}
          value={html}
          onChange={(e) => onHtml(e.target.value)}
          spellCheck={false}
          aria-describedby={`${id}-size`}
          required
        />
      </label>
      <p id={`${id}-size`} className={tooBig ? 'error' : 'hint'}>
        {t('gameBlock.size', {
          size: (bytes / 1000).toFixed(1),
          max: MAX_CONTENT_BYTES / 1000,
        })}
      </p>
      <label>
        {t('gameBlock.height')}
        <input
          type="number"
          min={GAME_HEIGHT.min}
          max={GAME_HEIGHT.max}
          step={10}
          value={height}
          onChange={(e) => onHeight(Number(e.target.value))}
          required
        />
      </label>
      <details>
        <summary>{t('gameBlock.forClaude')}</summary>
        <div className="stack">
          <p className="hint">{t('gameBlock.forClaudeHint')}</p>
          <pre className="brief">{brief}</pre>
          <button
            type="button"
            className="secondary"
            onClick={() => void copy().catch(() => undefined)}
          >
            {copied ? t('common.copied') : t('gameBlock.copyBrief')}
          </button>
        </div>
      </details>
    </div>
  );
}
