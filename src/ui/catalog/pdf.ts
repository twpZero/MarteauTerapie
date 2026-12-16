import { MAX_PDF_BYTES } from '@/modules/catalog';

/** Standard base64 (not url-safe), in slices so large files don't overflow the stack. */
export function toBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let at = 0; at < bytes.length; at += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(at, at + 0x8000));
  }
  return btoa(binary);
}

export function fromBase64(data: string): Uint8Array<ArrayBuffer> {
  const binary = atob(data);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/** "1.2 MB", "350 KB". */
export function fileSize(bytes: number, locale: string): string {
  const mb = bytes >= 1_000_000;
  const value = mb ? bytes / 1_000_000 : Math.max(1, Math.round(bytes / 1000));
  return `${value.toLocaleString(locale, { maximumFractionDigits: 1 })} ${mb ? 'MB' : 'KB'}`;
}

export interface PdfFile {
  name: string;
  size: number;
  data: string;
}

/** Reads a chosen file as a PDF the lesson can hold, or says why it can't. */
export async function readPdf(file: File): Promise<PdfFile | 'too-large' | 'not-pdf'> {
  if (file.size > MAX_PDF_BYTES) return 'too-large';
  const bytes = new Uint8Array(await file.arrayBuffer());
  const magic = String.fromCharCode(...bytes.subarray(0, 5));
  if (magic !== '%PDF-') return 'not-pdf';
  return { name: file.name, size: bytes.length, data: toBase64(bytes) };
}
