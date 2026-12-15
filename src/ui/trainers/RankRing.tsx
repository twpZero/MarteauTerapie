import { useMemo } from 'react';
import { ringSvg, type RingOptions } from './ring';

/** The rank ring around a trainer's initials. `label` says what it shows, for everyone. */
export function RankRing({
  label,
  size = 72,
  ...options
}: RingOptions & { label: string; size?: number }) {
  const svg = useMemo(() => ringSvg(options), [options]);
  return (
    <span
      className="rank-ring"
      role="img"
      aria-label={label}
      style={{ width: size, height: size }}
      dangerouslySetInnerHTML={{ __html: svg }}
    />
  );
}
