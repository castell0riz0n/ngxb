import {
  afterRenderEffect,
  computed,
  DestroyRef,
  Directive,
  DOCUMENT,
  ElementRef,
  inject,
  input,
  model,
  numberAttribute,
  output,
  untracked,
} from '@angular/core';
import {
  ɵbuttonType,
  ɵinjectBsConfig,
  ɵholdDisplay,
  ɵoptionalBoolean,
  ɵtransitionsEnd,
} from '@whiteink/ngxb';

export interface BsToastBehavior {
  /** Whether it goes by itself. Default true. */
  autohide?: boolean;
  /** After how many milliseconds. Default 5000. */
  delay?: number;
  /** Default true. */
  animation?: boolean;
}

/** The corner of the window for toasts that the service shows. */
export type BsToastPlacement = `${'top' | 'bottom'}-${'start' | 'center' | 'end'}`;

export interface BsToastConfig extends BsToastBehavior {
  /** Where the service puts its toasts. Default `'bottom-end'`. */
  placement?: BsToastPlacement;
  /** The name of the service's close button for screen readers. Default `'Close'`. */
  closeLabel?: string;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    toast?: BsToastConfig;
  }
}

/** A short message that goes by itself, unless someone is using it. */
@Directive({
  selector: '[bsToast]',
  exportAs: 'bsToast',
  host: {
    class: 'toast',
    '[class.show]': 'open()',
    '[class.toast-instant]': '!isAnimated()',
    '[attr.role]': 'politeness() === "assertive" ? "alert" : "status"',
    '[attr.aria-live]': 'politeness()',
    'aria-atomic': 'true',
    '(mouseenter)': 'restart()',
    '(mouseleave)': 'restart()',
    '(focusin)': 'onFocus($event)',
    '(focusout)': 'restart()',
  },
})
export class BsToast {
  readonly open = model(false);
  readonly autohide = input(undefined, { transform: ɵoptionalBoolean });
  readonly delay = input(undefined, {
    transform: (value: unknown) => (value == null ? undefined : numberAttribute(value)),
  });
  readonly animation = input(undefined, { transform: ɵoptionalBoolean });
  /** `'assertive'` interrupts what a screen reader is saying. */
  readonly politeness = input<'polite' | 'assertive'>('polite');

  /** Fully visible. */
  readonly shown = output();
  /** Fully gone. */
  readonly hidden = output();

  private readonly config: BsToastConfig = ɵinjectBsConfig().toast ?? {};
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly document = inject(DOCUMENT);
  protected readonly isAnimated = computed(() => this.animation() ?? this.config.animation ?? true);
  /** How long it stays, or null for good. */
  private readonly time = computed(() =>
    (this.autohide() ?? this.config.autohide ?? true)
      ? (this.delay() ?? this.config.delay ?? 5000)
      : null,
  );
  /** Changes with every showing and hiding, so that what waits for an older one can tell. */
  private run = 0;
  private isShown = false;
  /** Ends what keeps it drawn while it fades out. Null once it is gone. */
  private letGo: (() => void) | null = null;
  private timer?: ReturnType<typeof setTimeout>;
  private returnFocusTo: Element | null = null;

  constructor() {
    afterRenderEffect(() => {
      const open = this.open();
      untracked(() => {
        if (open) this.show();
        else if (this.letGo) this.leave();
      });
    });
    afterRenderEffect(() => {
      this.time();
      this.restart();
    });
    inject(DestroyRef).onDestroy(() => {
      this.run++;
      clearTimeout(this.timer);
    });
  }

  hide(): void {
    if (!untracked(this.open)) return;
    this.open.set(false);
    // It may be hidden before it was ever drawn.
    if (!this.letGo) this.hidden.emit();
  }

  private show(): void {
    this.letGo ??= ɵholdDisplay(this.element);
    this.afterTransitions(() => {
      this.isShown = true;
      this.restart();
      this.shown.emit();
    });
  }

  private leave(): void {
    const { element, returnFocusTo } = this;
    this.isShown = false;
    clearTimeout(this.timer);
    if (element.contains(this.document.activeElement)) {
      (returnFocusTo as HTMLElement | null)?.focus({ preventScroll: true });
    }
    this.afterTransitions(() => {
      this.letGo?.();
      this.letGo = null;
      this.hidden.emit();
    });
  }

  private afterTransitions(next: () => void): void {
    const run = ++this.run;
    ɵtransitionsEnd(this.element).then(() => {
      if (run === this.run) next();
    });
  }

  protected onFocus({ relatedTarget }: FocusEvent): void {
    if (!this.element.contains(relatedTarget as Node | null)) {
      this.returnFocusTo = relatedTarget as Element | null;
    }
    this.restart();
  }

  /**
   * Its time begins again whenever someone comes or goes. Whether anyone is there is only asked
   * at the end, because no event tells of a toast that moved from under the mouse.
   */
  protected restart(): void {
    clearTimeout(this.timer);
    const time = this.time();
    if (time === null || !this.isShown) return;
    this.timer = setTimeout(() => {
      const isUsed = this.element.matches(':hover, :focus-within');
      if (isUsed) this.restart();
      else this.hide();
    }, time);
  }
}

/** Hides the toast around it. */
@Directive({
  selector: '[bsToastDismiss]',
  host: { '[attr.type]': 'type', '(click)': 'toast.hide()' },
})
export class BsToastDismiss {
  protected readonly toast = inject(BsToast);
  protected readonly type = ɵbuttonType();
}
