import { useEffect, useRef, useState } from 'react';
import type { Locale } from '@/core';
import {
  catalogOf,
  itemOf,
  itemsToTranslate,
  suggestText,
  translationOf,
  type TranslationSession,
} from '@/modules/catalog';
import { ErrorText } from '../common/ErrorText';
import { useAction } from '../common/useAction';
import { useI18n } from '../i18n/I18nProvider';
import { useRuntime } from '../runtime/RuntimeProvider';
import { useOrg } from '../session/RequireOrg';
import { useSession } from '../session/SessionProvider';
import { translationEvents, type Draft } from './save';

type Step =
  | { kind: 'download'; ratio: number }
  | { kind: 'translate'; done: number; total: number }
  | { kind: 'finished'; made: number; skipped: number };

/** Asks the browser for a first version of every passage without one. */
export function Suggestions({
  id,
  original,
  target,
  missing,
}: {
  id: string;
  original: Locale;
  target: Locale;
  missing: number;
}) {
  const { t, tn } = useI18n();
  const { device } = useSession();
  const { tenantId, userId, dispatch } = useOrg();
  const runtime = useRuntime();
  const [can, setCan] = useState<'unavailable' | 'download' | 'ready'>();
  const [step, setStep] = useState<Step>();
  const running = useRef<AbortController>(undefined);

  useEffect(() => {
    let current = true;
    void device.translator.availability(original, target).then((x) => current && setCan(x));
    return () => {
      current = false;
    };
  }, [device, original, target]);
  // Leaving the page stops the work; what is saved stays
  useEffect(() => () => running.current?.abort(), []);

  const missingIn = (itemId: string) => {
    const item = itemOf(catalogOf(runtime.state), itemId);
    if (!item) return undefined;
    const passages = translationOf(runtime.state, item, target);
    return { item, passages: passages.filter((p) => p.status === 'missing') };
  };

  const suggest = useAction(async () => {
    const stop = new AbortController();
    running.current = stop;
    let session: TranslationSession | undefined;
    try {
      // First, while the click still allows a download
      session = await device.translator.open(original, target, {
        signal: stop.signal,
        onProgress: (ratio) => {
          if (ratio < 1) setStep({ kind: 'download', ratio });
        },
      });
      setCan('ready');
      const ids = itemsToTranslate(runtime.state, id).map((x) => x.id);
      const total = ids.reduce((n, x) => n + (missingIn(x)?.passages.length ?? 0), 0);
      let done = 0;
      let made = 0;
      for (const itemId of ids) {
        const drafts: Record<string, Draft> = {};
        for (const p of missingIn(itemId)?.passages ?? []) {
          if (stop.signal.aborted) return;
          setStep({ kind: 'translate', done: done++, total });
          const text = await suggestText(p, session);
          if (text) drafts[p.key] = { text, suggested: true, from: p.now };
        }
        if (stop.signal.aborted) return;
        // Someone may have translated a passage meanwhile: theirs stays
        const row = missingIn(itemId);
        if (!row) continue;
        for (const event of translationEvents(userId, tenantId, target, [row], {
          [itemId]: drafts,
        })) {
          await dispatch(event);
        }
        made += row.passages.filter((p) => drafts[p.key]).length;
      }
      setStep({ kind: 'finished', made, skipped: total - made });
    } catch (e) {
      if (stop.signal.aborted) return;
      setStep(undefined);
      console.warn('Suggestions stopped', e);
      throw new Error(t('suggest.failed'), { cause: e });
    } finally {
      session?.close();
    }
  });

  if (can === undefined) return null;
  if (can === 'unavailable') {
    return missing > 0 ? <p className="hint">{t('suggest.unavailable')}</p> : null;
  }
  return (
    <div className="stack">
      {suggest.pending ? (
        <p className="inline translate-count">
          <span role="status">
            {step?.kind === 'download'
              ? t('suggest.downloading', { percent: Math.round(step.ratio * 100) })
              : step?.kind === 'translate'
                ? t('suggest.progress', { done: step.done, total: step.total })
                : t('suggest.starting')}
          </span>
          <button
            type="button"
            className="secondary"
            onClick={() => {
              running.current?.abort();
              setStep(undefined);
            }}
          >
            {t('suggest.stop')}
          </button>
        </p>
      ) : (
        missing > 0 && (
          <div>
            <button
              type="button"
              className="secondary"
              onClick={() => {
                setStep(undefined);
                void suggest.run();
              }}
            >
              {tn('suggest.start', missing)}
            </button>
            <p className="hint">
              {t('suggest.hint')} {can === 'download' && t('suggest.willDownload')}
            </p>
          </div>
        )
      )}
      {!suggest.pending && step?.kind === 'finished' && (
        <p role="status">
          {tn('suggest.made', step.made)} {step.skipped > 0 && tn('suggest.skipped', step.skipped)}
        </p>
      )}
      <ErrorText error={suggest.error} />
    </div>
  );
}
