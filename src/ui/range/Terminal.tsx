import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import type { RangeConnector } from '@/modules/range';
import { useI18n } from '../i18n/I18nProvider';

interface Line {
  id: number;
  kind: 'in' | 'out';
  text: string;
}

/** Clear-screen answer of a connector. */
const CLEAR = '\u001bc';

export function Terminal({
  connector,
  session,
  prompt,
  motd,
}: {
  connector: RangeConnector;
  session: string;
  prompt: string;
  motd?: string | undefined;
}) {
  const { t } = useI18n();
  const [lines, setLines] = useState<Line[]>(() =>
    motd ? [{ id: 0, kind: 'out', text: motd }] : [],
  );
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const history = useRef<string[]>([]);
  const cursor = useRef(0);
  const next = useRef(1);
  const screen = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const el = screen.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [lines]);

  const add = (kind: Line['kind'], text: string) =>
    setLines((ls) => [...ls, { id: next.current++, kind, text }]);

  const run = async (e: FormEvent) => {
    e.preventDefault();
    const command = input;
    setInput('');
    add('in', `${prompt}$ ${command}`);
    if (command.trim()) history.current = [...history.current, command];
    cursor.current = history.current.length;
    if (!connector.exec || !command.trim()) return;
    setBusy(true);
    try {
      const output = await connector.exec(session, command);
      if (output === CLEAR) setLines([]);
      else if (output) add('out', output);
    } catch (error) {
      add('out', error instanceof Error ? error.message : String(error));
    } finally {
      setBusy(false);
      field.current?.focus();
    }
  };

  const browse = (e: KeyboardEvent<HTMLInputElement>) => {
    const h = history.current;
    if (e.key === 'ArrowUp' && cursor.current > 0) {
      cursor.current -= 1;
      setInput(h[cursor.current] ?? '');
      e.preventDefault();
    } else if (e.key === 'ArrowDown' && cursor.current < h.length) {
      cursor.current += 1;
      setInput(h[cursor.current] ?? '');
      e.preventDefault();
    }
  };

  return (
    <div className="terminal" onClick={() => field.current?.focus()}>
      <div
        className="terminal__screen"
        ref={screen}
        role="log"
        aria-label={t('lab.terminal')}
        aria-live="polite"
      >
        {lines.map((l) => (
          <pre key={l.id} className={l.kind === 'in' ? 'terminal__in' : undefined}>
            {l.text}
          </pre>
        ))}
      </div>
      <form className="terminal__prompt" onSubmit={run}>
        <span aria-hidden="true">{prompt}$</span>
        <input
          ref={field}
          aria-label={t('lab.command')}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={browse}
          readOnly={busy}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
        />
      </form>
    </div>
  );
}
