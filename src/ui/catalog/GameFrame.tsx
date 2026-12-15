import { useEffect, useRef, useState } from 'react';
import { GAME_RESULT, type GameResult } from '@/modules/catalog';
import { useI18n } from '../i18n/I18nProvider';

/**
 * Runs before the game's own scripts. A sandbox without allow-same-origin has an opaque
 * origin, so localStorage throws: games that keep a high score get an in-memory store
 * instead of crashing. `MarteauTerapie.report(score, passed)` posts a result to the lesson.
 */
const SHIM = `<script>(function(){
function mem(){var d={};return{getItem:function(k){return Object.prototype.hasOwnProperty.call(d,k)?d[k]:null},setItem:function(k,v){d[k]=String(v)},removeItem:function(k){delete d[k]},clear:function(){d={}},key:function(i){var k=Object.keys(d)[i];return k===undefined?null:k},get length(){return Object.keys(d).length}}}
['localStorage','sessionStorage'].forEach(function(n){try{window[n].getItem('_')}catch(e){try{Object.defineProperty(window,n,{value:mem(),configurable:true})}catch(_){}}});
window.MarteauTerapie={report:function(score,passed){parent.postMessage({type:'${GAME_RESULT}',score:score,passed:passed},'*')}};
})();</script>`;

/** Puts the shim first in <head>, or after <html> or the doctype, never before a doctype. */
export function withShim(html: string): string {
  for (const re of [/<head(\s[^>]*)?>/i, /<html(\s[^>]*)?>/i, /<!doctype[^>]*>/i]) {
    const m = re.exec(html);
    if (m) {
      const at = m.index + m[0].length;
      return html.slice(0, at) + SHIM + html.slice(at);
    }
  }
  return SHIM + html;
}

/** Accepts `{ type, score }` and/or `{ type, passed }`; anything else is ignored. */
export function readResult(data: unknown): GameResult | undefined {
  if (typeof data !== 'object' || data === null) return undefined;
  const d = data as Record<string, unknown>;
  if (d.type !== GAME_RESULT) return undefined;
  const result: GameResult = {};
  if (typeof d.score === 'number' && Number.isFinite(d.score)) result.score = d.score;
  if (typeof d.passed === 'boolean') result.passed = d.passed;
  return result.score === undefined && result.passed === undefined ? undefined : result;
}

interface Props {
  title: string;
  html: string;
  height: number;
  /** `run` counts restarts, so a player can tell a replay from a repeated message. */
  onResult?: (result: GameResult, run: number) => void;
}

/**
 * A game generated elsewhere (by Claude, for example) is untrusted HTML. It runs in a
 * sandbox with an opaque origin: it cannot read the app's storage, keys or DOM, and
 * talks to the lesson only through postMessage. It may still reach the network, so
 * games can load libraries from a CDN.
 */
export function GameFrame({ title, html, height, onResult }: Props) {
  const { t } = useI18n();
  const frame = useRef<HTMLIFrameElement>(null);
  const [run, setRun] = useState(0);
  const doc = withShim(html);

  useEffect(() => {
    if (!onResult) return;
    const listen = (e: MessageEvent) => {
      if (!frame.current || e.source !== frame.current.contentWindow) return;
      const result = readResult(e.data);
      if (result) onResult(result, run);
    };
    window.addEventListener('message', listen);
    return () => window.removeEventListener('message', listen);
  }, [onResult, run]);

  return (
    <figure className="game">
      <iframe
        key={run}
        ref={frame}
        title={title}
        srcDoc={doc}
        style={{ height }}
        sandbox="allow-scripts allow-forms allow-modals allow-pointer-lock"
        allow="fullscreen; autoplay; gamepad"
        allowFullScreen
      />
      <figcaption className="inline">
        <span>{title}</span>
        <button
          type="button"
          className="secondary"
          onClick={() => void frame.current?.requestFullscreen?.().catch(() => undefined)}
        >
          {t('gameBlock.fullscreen')}
        </button>
        <button type="button" className="secondary" onClick={() => setRun((n) => n + 1)}>
          {t('gameBlock.restart')}
        </button>
      </figcaption>
    </figure>
  );
}
