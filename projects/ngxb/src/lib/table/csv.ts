/**
 * RFC 4180, with CRLF between the lines. A text that a spreadsheet would run as a formula gets a `'`
 * in front. Numbers do not: `-5` is no danger, and it must stay a number.
 */
export function writeCsv(lines: readonly (readonly unknown[])[]): string {
  return lines.map((cells) => cells.map(writeCell).join(',')).join('\r\n');
}

function writeCell(value: unknown): string {
  let text = value instanceof Date ? toIso(value) : String(value ?? '');
  if (!['number', 'bigint'].includes(typeof value) && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

function toIso(date: Date): string {
  return isNaN(date.getTime()) ? '' : date.toISOString();
}
