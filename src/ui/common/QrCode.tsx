import { encode } from 'uqr';

/** A QR code drawn on this device: what it holds never goes to a web service. */
export function QrCode({
  value,
  label,
  light,
}: {
  value: string;
  label: string;
  /** Less error correction and so bigger dots, for long links printed small */
  light?: boolean;
}) {
  const { data, size } = encode(value, { ecc: light ? 'L' : 'M', border: 4 });
  const path = data
    .flatMap((row, y) => row.map((dark, x) => (dark ? `M${x} ${y}h1v1h-1z` : '')))
    .join('');
  return (
    <svg className="qr" viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label}>
      <rect width={size} height={size} fill="#fff" />
      <path d={path} fill="#000" shapeRendering="crispEdges" />
    </svg>
  );
}
