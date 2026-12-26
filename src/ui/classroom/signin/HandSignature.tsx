import { useRef, useState, type FormEvent, type PointerEvent } from 'react';
import { SIGNATURE_BOX } from '@/modules/classroom';
import { useI18n } from '../../i18n/I18nProvider';

const { width, height } = SIGNATURE_BOX;
type Point = readonly [x: number, y: number];

const clamp = (v: number, max: number) => Math.max(0, Math.min(max, Math.round(v)));
const toPath = (strokes: Point[][]) =>
  strokes
    .filter((s) => s.length > 1)
    .map((s) => s.map(([x, y], i) => `${i ? 'L' : 'M'}${x} ${y}`).join(''))
    .join('');

/** Someone signs with a finger on the trainer's device, or types their name if they can't. */
export function HandSignature({
  name,
  pending,
  onSign,
  onCancel,
}: {
  name: string;
  pending: boolean;
  onSign: (signature: { drawn: string } | { typed: string }) => void;
  onCancel: () => void;
}) {
  const { t } = useI18n();
  const [strokes, setStrokes] = useState<Point[][]>([]);
  const [typed, setTyped] = useState('');
  const drawing = useRef(false);

  const at = (e: PointerEvent<SVGSVGElement>): Point => {
    const box = e.currentTarget.getBoundingClientRect();
    return [
      clamp(((e.clientX - box.left) * width) / (box.width || width), width),
      clamp(((e.clientY - box.top) * height) / (box.height || height), height),
    ];
  };
  const down = (e: PointerEvent<SVGSVGElement>) => {
    if (drawing.current) return;
    drawing.current = true;
    const p = at(e);
    setStrokes((all) => [...all, [p]]);
    try {
      // The line goes on when the finger leaves the box
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Already lifted: nothing to follow
    }
  };
  const move = (e: PointerEvent<SVGSVGElement>) => {
    if (!drawing.current) return;
    const p = at(e);
    setStrokes((all) => {
      const last = all.at(-1)!;
      const [x, y] = last.at(-1)!;
      // Points two units apart draw the same line and keep the record small
      return Math.abs(p[0] - x) + Math.abs(p[1] - y) < 2
        ? all
        : [...all.slice(0, -1), [...last, p]];
    });
  };
  const up = () => {
    drawing.current = false;
  };
  const drawn = toPath(strokes);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (drawn) onSign({ drawn });
    else if (typed.trim()) onSign({ typed: typed.trim() });
  };

  return (
    <form className="stack hand" onSubmit={submit} aria-label={t('signin.handOf', { name })}>
      <p>{t('signin.statement', { name })}</p>
      <svg
        className="hand__pad"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={t('signin.pad')}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      >
        <path d={drawn} />
      </svg>
      <details>
        <summary>{t('signin.cannotDraw')}</summary>
        <label>
          {t('signin.typeName')}
          <input value={typed} maxLength={120} onChange={(e) => setTyped(e.target.value)} />
        </label>
      </details>
      <div className="inline">
        <button type="submit" disabled={pending || (!drawn && !typed.trim())}>
          {t('signin.sign')}
        </button>
        <button
          type="button"
          className="secondary"
          disabled={!strokes.length}
          onClick={() => setStrokes([])}
        >
          {t('signin.clear')}
        </button>
        <button type="button" className="secondary" onClick={onCancel}>
          {t('common.cancel')}
        </button>
      </div>
    </form>
  );
}
