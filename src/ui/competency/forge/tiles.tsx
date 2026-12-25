import { hash, octagon } from './layout';

/**
 * Glyphs of the forge, drawn on a 24×24 grid with strokes: tools and marks of a workshop
 * where skills are hammered into shape. Each competency gets one from its id.
 */
const GLYPHS: string[] = [
  // hammer
  'M5 6h9v4H5z M14 7h3l1 1v0l-1 1h-3 M9 10v10',
  // anvil
  'M4 8h12c0 3 2 4 4 4v2H8l-1 3h8v2H5l2-5c-2 0-3-2-3-6z',
  // nail
  'M7 5h10 M12 5v11l-1.5 3h3L12 16',
  // spark
  'M12 3v5 M12 16v5 M3 12h5 M16 12h5 M6 6l3 3 M15 15l3 3 M18 6l-3 3 M9 15l-3 3',
  // chisel
  'M10 3h4v10l-2 4-2-4z M12 17v4',
  // cog
  'M12 8a4 4 0 1 0 0.01 0 M12 3v3 M12 18v3 M3 12h3 M18 12h3 M5.6 5.6l2.1 2.1 M16.3 16.3l2.1 2.1 M18.4 5.6l-2.1 2.1 M7.7 16.3l-2.1 2.1',
  // cracked shield
  'M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z M12 6l-1.5 4 3 2-2 5',
  // heart with a plaster
  'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.5-7 10-7 10z M8.5 12.5l7-3',
  // bolt
  'M13 3L6 13h5l-1 8 7-10h-5z',
  // lock
  'M7 11h10v9H7z M9 11V8a3 3 0 0 1 6 0v3 M12 15v2',
  // brick wall
  'M4 6h16v12H4z M4 10h16 M4 14h16 M9 6v4 M15 6v4 M7 10v4 M12 10v4 M17 10v4 M9 14v4 M15 14v4',
  // tongs
  'M8 3l3 10-2 8 M16 3l-3 10 2 8 M9 10h6',
];

export const glyphFor = (id: string) => hash(id) % GLYPHS.length;

export function Glyph({
  index,
  x,
  y,
  size,
}: {
  index: number;
  x: number;
  y: number;
  size: number;
}) {
  const s = size / 24;
  return (
    <path
      d={GLYPHS[index % GLYPHS.length]}
      transform={`translate(${x - size / 2} ${y - size / 2}) scale(${s})`}
      className="forge-glyph"
      vectorEffect="non-scaling-stroke"
    />
  );
}

export type TileState = 'earned' | 'next' | 'idle' | 'locked';

/** Rivets around the tile, one per level, lit up to the level reached. */
function Rivets({ cx, cy, r, level, levels }: Ring & { level: number; levels: number }) {
  return (
    <>
      {Array.from({ length: levels }, (_, i) => {
        const a = Math.PI / 2 + ((i - (levels - 1) / 2) * Math.PI) / 9;
        return (
          <circle
            key={i}
            cx={cx + r * 0.78 * Math.cos(a)}
            cy={cy + r * 0.78 * Math.sin(a)}
            r={r * 0.07}
            className={i < level ? 'forge-rivet forge-rivet--on' : 'forge-rivet'}
          />
        );
      })}
    </>
  );
}

interface Ring {
  cx: number;
  cy: number;
  r: number;
}

/** An octagonal tile: forged when earned, glowing when it's a good next step. */
export function TileShape({
  cx,
  cy,
  r,
  id,
  state,
  level,
  levels,
  kind,
}: Ring & {
  id: string;
  state: TileState;
  level: number;
  levels: number;
  /** Item type, for the tile's inner rim */
  kind: string;
}) {
  return (
    <g className={`forge-tile forge-tile--${state} forge-kind--${kind}`}>
      <polygon points={octagon(cx, cy, r)} className="forge-tile__outer" />
      <polygon points={octagon(cx, cy, r * 0.84)} className="forge-tile__rim" />
      <polygon points={octagon(cx, cy, r * 0.74)} className="forge-tile__face" />
      <Glyph index={glyphFor(id)} x={cx} y={cy - r * 0.06} size={r * 0.9} />
      <Rivets cx={cx} cy={cy} r={r} level={level} levels={levels} />
      {state === 'locked' && (
        <path
          d={`M${cx + r * 0.42} ${cy - r * 0.62}h${r * 0.36}v${r * 0.3}h-${r * 0.36}z`}
          className="forge-lock"
        />
      )}
    </g>
  );
}

/** A keystone: the larger tile at the head of a branch, with how much of it is started. */
export function KeystoneShape({
  id,
  share,
  size = 64,
}: {
  id: string;
  share: number;
  size?: number;
}) {
  const c = size / 2;
  const r = size * 0.42;
  const arc = 2 * Math.PI * (size * 0.47);
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      <circle cx={c} cy={c} r={size * 0.47} className="forge-progress__track" />
      {share > 0 && (
        <circle
          cx={c}
          cy={c}
          r={size * 0.47}
          className="forge-progress"
          strokeDasharray={`${arc * share} ${arc}`}
          transform={`rotate(-90 ${c} ${c})`}
        />
      )}
      <g className="forge-tile forge-tile--keystone">
        <polygon points={octagon(c, c, r)} className="forge-tile__outer" />
        <polygon points={octagon(c, c, r * 0.82)} className="forge-tile__face" />
        <Glyph index={glyphFor(id)} x={c} y={c} size={r} />
      </g>
    </svg>
  );
}

/** The emblem at the hub of the wheel: a hammer over an anvil. */
export function Emblem({ size = 96 }: { size?: number }) {
  const c = size / 2;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      <polygon points={octagon(c, c, size * 0.46)} className="forge-emblem" />
      <Glyph index={1} x={c} y={c + size * 0.12} size={size * 0.42} />
      <Glyph index={0} x={c} y={c - size * 0.14} size={size * 0.38} />
    </svg>
  );
}
