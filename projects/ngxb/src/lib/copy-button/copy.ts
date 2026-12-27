import {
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
import { ɵbuttonType, ɵcopyText, ɵinjectBsConfig, ɵinjectStatus } from '@whiteink/ngxb';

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
  private readonly say = ɵinjectStatus();
  private timer?: ReturnType<typeof setTimeout>;
  private isGone = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.isGone = true;
      clearTimeout(this.timer);
    });
  }

  async copy(): Promise<void> {
    const text = this.text();
    try {
      await ɵcopyText(this.document, text, this.element);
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
    this.say(isCopied ? this.label : '');
  }
}
