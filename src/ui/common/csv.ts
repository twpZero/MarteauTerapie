/**
 * CSV for spreadsheets. French spreadsheets expect semicolons; a byte order mark makes
 * them read UTF-8. Cells that a spreadsheet would run as a formula are quoted as text.
 */
export function toCsv(rows: (string | number)[][], locale: string): string {
  const separator = locale.startsWith('fr') ? ';' : ',';
  const cell = (value: string | number) => {
    let text = String(value);
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return /[",;\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return `\uFEFF${rows.map((r) => r.map(cell).join(separator)).join('\r\n')}\r\n`;
}

export function downloadText(filename: string, text: string, type = 'text/csv;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** "network-scanning-2026-03-02" */
export const fileSlug = (...parts: string[]) =>
  parts
    .join('-')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80) || 'export';
