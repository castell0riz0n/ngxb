import {
  afterNextRender,
  DestroyRef,
  Directive,
  DOCUMENT,
  ElementRef,
  inject,
  input,
  numberAttribute,
  output,
  signal,
} from '@angular/core';
import { ɵbuttonType, ɵinjectBsConfig } from '@whiteink/ngxb';

export interface BsCopyButtonLabels {
  /** Names a `bs-copy-button`. */
  copy: string;
  /** What screen readers hear once it is copied. */
  copied: string;
}

export interface BsCopyButtonConfig {
  labels?: Partial<BsCopyButtonLabels>;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    copyButton?: BsCopyButtonConfig;
  }
}

/** Copies a text when its button is pressed. */
@Directive({
  selector: '[bsCopy]',
  exportAs: 'bsCopy',
  host: { '[attr.type]': 'type', '(click)': 'copy()' },
})
export class BsCopy {
  readonly text = input.required<string>({ alias: 'bsCopy' });
  /** How long `copied` stays true, in milliseconds. */
  readonly copiedDuration = input(2000, {
    transform: (value: unknown) => numberAttribute(value, 2000),
  });
  /** Gives the text. */
  readonly copySuccess = output<string>();
  /** The browser refused. Gives its error. */
  readonly copyError = output<unknown>();

  private readonly isCopied = signal(false);
  readonly copied = this.isCopied.asReadonly();

  protected readonly type = ɵbuttonType();
  private readonly document = inject(DOCUMENT);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly label = ɵinjectBsConfig().copyButton?.labels?.copied ?? 'Copied';
  /** Has to be there before it says something. */
  private status?: HTMLElement;
  private timer?: ReturnType<typeof setTimeout>;
  private isGone = false;

  constructor() {
    afterNextRender(() => {
      this.status = this.document.createElement('span');
      this.status.className = 'visually-hidden';
      this.status.setAttribute('role', 'status');
      // As `absolute`, it would stick out of a box that scrolls.
      this.status.style.setProperty('position', 'fixed', 'important');
      // In a group, Bootstrap would no longer round the last button.
      const place = this.element.closest('.input-group, .btn-group') ?? this.element;
      place.after(this.status);
    });
    inject(DestroyRef).onDestroy(() => {
      this.isGone = true;
      clearTimeout(this.timer);
      this.status?.remove();
    });
  }

  async copy(): Promise<void> {
    const text = this.text();
    try {
      await this.write(text);
    } catch (error) {
      if (!this.isGone) this.copyError.emit(error);
      return;
    }
    if (this.isGone) return;
    this.show(true);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.show(false), this.copiedDuration());
    this.copySuccess.emit(text);
  }

  private show(isCopied: boolean): void {
    this.isCopied.set(isCopied);
    if (this.status) this.status.textContent = isCopied ? this.label : '';
  }

  private async write(text: string): Promise<void> {
    try {
      // Missing on a page without https.
      await this.document.defaultView!.navigator.clipboard.writeText(text);
    } catch (error) {
      if (!this.writeOldWay(text)) throw error;
    }
  }

  private writeOldWay(text: string): boolean {
    const { activeElement } = this.document;
    const area = this.document.createElement('textarea');
    area.value = text;
    area.readOnly = true;
    area.style.cssText = 'position: fixed; inset: 0 auto auto 0; opacity: 0';
    // Beside the button, because a dialog would keep it from being selected elsewhere.
    this.element.after(area);
    area.select();
    try {
      return this.document.execCommand('copy');
    } finally {
      area.remove();
      (activeElement as HTMLElement | null)?.focus({ preventScroll: true });
    }
  }
}
