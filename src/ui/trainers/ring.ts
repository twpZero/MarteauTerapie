import type { Rank } from '@/modules/trainers';

export interface RingOptions {
  rank?: Rank;
  rankName?: string;
  grade: number;
  /** Initials shown when there is no photo. */
  initials: string;
  /** A photo as a data URL, clipped to the circle (only for the downloaded image). */
  photo?: string;
  /** One flag per micro-badge: a wheel of segments lit as they are earned. */
  wheel?: boolean[];
  /** Colour of the unlit parts. */
  dim?: string;
}

const NEUTRAL = '#8b949e';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const polar = (r: number, deg: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [60 + r * Math.cos(a), 60 + r * Math.sin(a)] as const;
};

function arc(r: number, from: number, to: number): string {
  const [x1, y1] = polar(r, from);
  const [x2, y2] = polar(r, to);
  return `M${x1.toFixed(2)} ${y1.toFixed(2)} A${r} ${r} 0 0 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

/**
 * The rank ring as SVG: a ring in the rank's colour around the photo or initials, five
 * dots for the grade, the rank's name, and optionally a wheel of micro-badges outside.
 * One function for the page and for the downloaded PNG, so both look the same.
 */
export function ringSvg(o: RingOptions): string {
  const color = o.rank?.color ?? NEUTRAL;
  const accent = o.rank?.accent;
  const dim = o.dim ?? 'rgba(139,148,158,0.35)';
  const parts: string[] = [];
  if (o.wheel?.length) {
    const step = 360 / o.wheel.length;
    o.wheel.forEach((lit, i) => {
      parts.push(
        `<path d="${arc(57, i * step + 0.6, (i + 1) * step - 0.6)}" stroke="${lit ? (accent ?? color) : dim}" stroke-width="4" fill="none"/>`,
      );
    });
  }
  parts.push(`<circle cx="60" cy="60" r="49" fill="none" stroke="${color}" stroke-width="7"/>`);
  if (accent) {
    parts.push(
      `<circle cx="60" cy="60" r="45" fill="none" stroke="${accent}" stroke-width="1.5"/>`,
    );
  }
  parts.push(
    `<clipPath id="ring-face"><circle cx="60" cy="60" r="44"/></clipPath>`,
    `<circle cx="60" cy="60" r="44" fill="#21262d"/>`,
  );
  if (o.photo) {
    parts.push(
      `<image href="${esc(o.photo)}" x="16" y="16" width="88" height="88" preserveAspectRatio="xMidYMid slice" clip-path="url(#ring-face)"/>`,
    );
  } else {
    parts.push(
      `<text x="60" y="61" text-anchor="middle" dominant-baseline="middle" font-family="system-ui, sans-serif" font-size="30" font-weight="600" fill="#e6edf3">${esc(o.initials)}</text>`,
    );
  }
  // Five dots on the top of the ring: filled up to the grade
  for (let i = 0; i < 5; i++) {
    const [x, y] = polar(49, -24 + i * 12);
    const filled = i < o.grade;
    parts.push(
      `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="2.6" fill="${filled ? (accent ?? '#ffffff') : color}" stroke="#ffffff" stroke-width="${filled ? 0 : 0.8}"/>`,
    );
  }
  if (o.rankName) {
    const width = Math.min(96, 14 + o.rankName.length * 6.2);
    parts.push(
      `<rect x="${60 - width / 2}" y="98" width="${width}" height="15" rx="7.5" fill="${color}" stroke="${accent ?? '#ffffff'}" stroke-width="1"/>`,
      `<text x="60" y="106" text-anchor="middle" dominant-baseline="middle" font-family="system-ui, sans-serif" font-size="9" font-weight="700" fill="${accent ?? '#ffffff'}">${esc(o.rankName)}</text>`,
    );
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="120" height="120">${parts.join('')}</svg>`;
}

export const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('') || '?';

/** Draws the ring on a canvas and downloads it as a PNG. */
export async function downloadRing(svg: string, fileName: string, size = 512): Promise<void> {
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is not available');
  ctx.drawImage(img, 0, 0, size, size);
  const link = document.createElement('a');
  link.href = canvas.toDataURL('image/png');
  link.download = fileName;
  link.click();
}

/** Reads a picture chosen on this device. It stays on the device. */
export function readPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error('Could not read the picture'));
    reader.readAsDataURL(file);
  });
}
