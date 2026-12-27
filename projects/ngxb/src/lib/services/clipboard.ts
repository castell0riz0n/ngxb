import { DestroyRef, inject, Service, signal } from '@angular/core';
import { ɵBsBrowser, ɵcopyText } from '@whiteink/ngxb';

export interface BsClipboardResult {
  ok: boolean;
  /** What the browser said when it refused. */
  error?: unknown;
}

export interface BsClipboardText extends BsClipboardResult {
  /** Empty when it was refused. */
  text: string;
}

/** Writes and reads the clipboard. For a button alone, `[bsCopy]` is less work. */
@Service()
export class BsClipboardService {
  private readonly browser = inject(ɵBsBrowser);
  private readonly last = signal<string | null>(null);
  private readonly fresh = signal(false);
  private timer?: ReturnType<typeof setTimeout>;

  /** Whether the browser can write to it at all, if only in the older way. */
  readonly isSupported = this.browser.watch(
    false,
    ({ navigator, document }) => !!navigator.clipboard || !!document.execCommand,
    () => {},
  );
  readonly lastCopied = this.last.asReadonly();
  /** True for a moment after a text was copied, to say so. */
  readonly isCopied = this.fresh.asReadonly();

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  /** Never fails: it says in `ok` whether it worked. `resetAfterMs` is for `isCopied`. */
  async writeText(text: string, { resetAfterMs = 2000 } = {}): Promise<BsClipboardResult> {
    if (!this.browser.window) return { ok: false };
    try {
      await ɵcopyText(this.browser.document, text);
    } catch (error) {
      return { ok: false, error };
    }
    this.last.set(text);
    this.fresh.set(true);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.fresh.set(false), resetAfterMs);
    return { ok: true };
  }

  /** The browser may ask people first. There is no older way to read. */
  async readText(): Promise<BsClipboardText> {
    try {
      return { ok: true, text: await this.browser.window!.navigator.clipboard.readText() };
    } catch (error) {
      return { ok: false, text: '', error };
    }
  }
}
