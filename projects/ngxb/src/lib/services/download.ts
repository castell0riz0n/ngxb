import { inject, Service } from '@angular/core';
import { ɵBsBrowser, ɵsaveBlob, ɵwriteCsv } from '@whiteink/ngxb';

export interface BsCsvFileOptions {
  /** Excel expects `;` where numbers have a comma. Default `','`. */
  delimiter?: string;
  /** The mark without which Excel does not read Persian, Arabic or Hebrew. Default true. */
  bom?: boolean;
  /**
   * The first line. For rows that are objects, their keys in this order, or `{ key: title }`.
   * Without it, these are all keys that they have.
   */
  headers?: readonly string[] | Readonly<Record<string, string>>;
}

/** Saves what the app made as a file. On a server, nothing happens. */
@Service()
export class BsDownloadService {
  private readonly browser = inject(ɵBsBrowser);

  downloadBlob(blob: Blob, filename: string): void {
    if (this.browser.window) ɵsaveBlob(this.browser.document, blob, filename);
  }

  /** From another origin, the browser decides about the name, and may open it instead. */
  downloadUrl(url: string, filename = ''): void {
    if (!this.browser.window) return;
    const link = this.browser.document.createElement('a');
    link.href = url;
    link.download = filename;
    link.rel = 'noopener';
    link.click();
  }

  downloadJson(data: unknown, filename: string, pretty = true): void {
    const text = JSON.stringify(data, null, pretty ? 2 : undefined);
    this.downloadText(text, filename, 'application/json');
  }

  downloadText(content: string, filename: string, mimeType = 'text/plain'): void {
    this.downloadBlob(new Blob([content], { type: `${mimeType};charset=utf-8` }), filename);
  }

  /** A text that a spreadsheet would run as a formula gets a `'` in front. */
  downloadCsv(
    rows: readonly (readonly unknown[] | object)[],
    filename: string,
    { bom = true, ...options }: BsCsvFileOptions = {},
  ): void {
    this.downloadText((bom ? '\uFEFF' : '') + toCsv(rows, options), filename, 'text/csv');
  }
}

/** @internal */
export function toCsv(
  rows: readonly (readonly unknown[] | object)[],
  { delimiter, headers }: BsCsvFileOptions = {},
): string {
  const isList = (value: unknown): value is readonly unknown[] => Array.isArray(value);
  if (rows.every(isList)) {
    const head = headers && (isList(headers) ? headers : Object.values(headers));
    return ɵwriteCsv(head ? [head, ...rows] : rows, delimiter);
  }
  const all = headers ?? [...new Set(rows.flatMap((row) => Object.keys(row)))];
  const keys = isList(all) ? (all as string[]) : Object.keys(all);
  const titles = isList(all) ? keys : Object.values(all);
  const lines = rows.map((row) => keys.map((key) => (row as Record<string, unknown>)[key]));
  return ɵwriteCsv([titles, ...lines], delimiter);
}
