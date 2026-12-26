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
  signal,
  untracked,
} from '@angular/core';
import {
  ɵbuttonType,
  ɵinjectBsConfig,
  ɵholdDisplay,
  ɵoptionalBoolean,
  ɵtransitionsEnd,
} from '@whiteink/ngxb';
import { ToastStyles } from './toast-styles';

export interface BsToastBehavior {
  /** Whether it goes by itself. Default true. */
  autohide?: boolean;
  /** After how many milliseconds. Default 5000. */
  delay?: number;
  /** Default true. */
  animation?: boolean;
  /** Whether a bar shows how much of its time is left. Default false. */
  progress?: boolean;
}

/** What it is about. `'neutral'` has no colour. */
export type BsToastVariant = 'success' | 'danger' | 'warning' | 'info' | 'neutral';

/** The corner of the window for toasts that the service shows. */
export type BsToastPlacement = `${'top' | 'bottom'}-${'start' | 'center' | 'end'}`;

export interface BsToastConfig extends BsToastBehavior {
  /** Where the service puts its toasts. Default `'bottom-end'`. */
  placement?: BsToastPlacement;
  /** How many the service shows at once in one place. The others wait. Default 5. */
  maxVisible?: number;
  /** Whether the service's toasts lie in a pile until someone comes to it. Default false. */
  stack?: boolean;
  /** Whether the page shines through the service's toasts. Default false. */
  blur?: boolean;
  /** Whether a toast can be pushed out to the side. Default true. */
  swipe?: boolean;
  /** The name of the service's close button for screen readers. Default `'Close'`. */
  closeLabel?: string;
  /** Classes to add to the service's toasts. */
  toastClass?: string;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    toast?: BsToastConfig;
  }
}

/** Where a press is not the beginning of a swipe. */
const CONTROLS = 'a, button, input, select, textarea, label, summary, [contenteditable]';

/** A short message that goes by itself, unless someone is using it. */
@Directive({
  selector: '[bsToast]',
  exportAs: 'bsToast',
  host: {
    class: 'toast',
    '[class.show]': 'open()',
    '[class]': 'theme()',
    '[class.toast-instant]': '!isAnimated()',
    '[class.bs-toast-shown]': 'isShown()',
    '[class.bs-toast-progress]': 'hasBar()',
    '[style.--_ngxb-toast-time]': 'hasBar() ? time() + "ms" : null',
    '[style.touch-action]': 'canSwipe() ? "pan-y" : null',
    '[attr.role]': 'liveness() === "assertive" ? "alert" : "status"',
    '[attr.aria-live]': 'liveness()',
    'aria-atomic': 'true',
    '(mouseenter)': 'restart()',
    '(mouseleave)': 'restart()',
    '(focusin)': 'onFocus($event)',
    '(focusout)': 'restart()',
    '(document:visibilitychange)': 'restart()',
    '(pointerdown)': 'onPointerDown($event)',
  },
})
export class BsToast {
  readonly open = model(false);
  readonly autohide = input(undefined, { transform: ɵoptionalBoolean });
  readonly delay = input(undefined, {
    transform: (value: unknown) => (value == null ? undefined : numberAttribute(value)),
  });
  readonly animation = input(undefined, { transform: ɵoptionalBoolean });
  readonly variant = input<BsToastVariant>('neutral');
  readonly progress = input(undefined, { transform: ɵoptionalBoolean });
  readonly swipe = input(undefined, { transform: ɵoptionalBoolean });
  /** `'assertive'` interrupts what a screen reader is saying. Only danger does by default. */
  readonly politeness = input<'polite' | 'assertive'>();

  /** Fully visible. */
  readonly shown = output();
  /** Fully gone. */
  readonly hidden = output();

  private readonly config: BsToastConfig = ɵinjectBsConfig().toast ?? {};
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly document = inject(DOCUMENT);
  protected readonly isAnimated = computed(() => this.animation() ?? this.config.animation ?? true);
  /** How long it stays, or null for good. */
  protected readonly time = computed(() =>
    (this.autohide() ?? this.config.autohide ?? true)
      ? (this.delay() ?? this.config.delay ?? 5000)
      : null,
  );
  protected readonly hasBar = computed(
    () => (this.progress() ?? this.config.progress ?? false) && this.time() !== null,
  );
  protected readonly canSwipe = computed(() => this.swipe() ?? this.config.swipe ?? true);
  protected readonly liveness = computed(
    () => this.politeness() ?? (this.variant() === 'danger' ? 'assertive' : 'polite'),
  );
  protected readonly theme = computed(() => {
    const variant = this.variant();
    return variant === 'neutral' ? '' : `bs-toast-tinted theme-${variant}`;
  });
  /** Changes with every showing and hiding, so that what waits for an older one can tell. */
  private run = 0;
  protected readonly isShown = signal(false);
  private isSwiped = false;
  /** Ends what keeps it drawn while it fades out. Null once it is gone. */
  private letGo: (() => void) | null = null;
  private timer?: ReturnType<typeof setTimeout>;
  private returnFocusTo: Element | null = null;

  constructor() {
    inject(ToastStyles);
    afterRenderEffect(() => {
      const open = this.open();
      untracked(() => {
        if (open) this.show();
        else if (this.letGo) this.leave();
      });
    });
    afterRenderEffect(() => {
      this.time();
      untracked(() => this.restart());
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
    this.element.style.removeProperty('--_ngxb-toast-from');
    this.letGo ??= ɵholdDisplay(this.element);
    this.measure();
    this.afterTransitions(() => {
      this.isShown.set(true);
      this.restart();
      this.shown.emit();
    });
  }

  private leave(): void {
    const { element, returnFocusTo } = this;
    this.isShown.set(false);
    clearTimeout(this.timer);
    this.measure();
    // From where a swipe has brought it.
    element.style.translate = '';
    if (element.contains(this.document.activeElement)) {
      (returnFocusTo as HTMLElement | null)?.focus({ preventScroll: true });
    }
    this.afterTransitions(() => {
      this.letGo?.();
      this.letGo = null;
      this.hidden.emit();
    });
  }

  /**
   * For the others to take its place without a jump.
   * shortcut: a pile does not notice a toast that grows later, measure again if one does.
   */
  private measure(): void {
    this.element.style.setProperty('--_ngxb-toast-height', `${this.element.offsetHeight}px`);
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
    // The bar begins again too.
    for (const animation of this.element.getAnimations?.({ subtree: true }) ?? []) {
      if ((animation as CSSAnimation).animationName === 'bs-toast-time') animation.currentTime = 0;
    }
    const time = this.time();
    if (time === null || !this.isShown() || this.document.hidden) return;
    this.timer = setTimeout(() => {
      const isUsed = this.isSwiped || this.element.matches(':hover, :focus-within');
      if (isUsed) this.restart();
      else this.hide();
    }, time);
  }

  /** Follows a finger or the mouse to the nearer side of the window, or to both in the middle. */
  protected onPointerDown(down: PointerEvent): void {
    const isOnControl = (down.target as Element).closest(CONTROLS);
    if (!this.canSwipe() || !this.isShown() || !down.isPrimary || down.button || isOnControl)
      return;
    const { element } = this;
    const { style } = element;
    const { left, right, width } = element.getBoundingClientRect();
    const beside = left + right - this.document.documentElement.clientWidth;
    const way = (event: PointerEvent) => {
      const x = event.clientX - down.clientX;
      return Math.abs(beside) < 32 || x * beside > 0 ? x : 0;
    };
    let last = down;
    let speed = 0;
    const controller = new AbortController();
    const stop = () => {
      controller.abort();
      this.isSwiped = false;
      style.transition = style.userSelect = '';
    };
    const listen = (type: string, listener: (event: PointerEvent) => void) =>
      element.addEventListener(
        type,
        (event) => {
          if ((event as PointerEvent).pointerId === down.pointerId) listener(event as PointerEvent);
        },
        { signal: controller.signal },
      );

    listen('pointermove', (event) => {
      if (!this.isSwiped) {
        const x = Math.abs(event.clientX - down.clientX);
        const y = Math.abs(event.clientY - down.clientY);
        if (Math.hypot(x, y) < 10) return;
        if (x <= y) return stop();
        this.isSwiped = true;
        element.setPointerCapture(event.pointerId);
        style.transition = 'none';
        style.userSelect = 'none';
        this.document.getSelection()?.removeAllRanges();
      }
      const time = event.timeStamp - last.timeStamp;
      if (time > 0) speed = (way(event) - way(last)) / time;
      last = event;
      style.translate = `${way(event)}px`;
    });
    listen('pointerup', (event) => {
      const isSwiped = this.isSwiped;
      stop();
      if (!isSwiped) return;
      const distance = way(event);
      const side = Math.sign(distance);
      // A finger that rested before it let go was not fast.
      const isFast = speed * side > 0.5 && event.timeStamp - last.timeStamp < 100;
      if (isFast || Math.abs(distance) > width * 0.4) {
        style.setProperty('--_ngxb-toast-from', `calc(${side} * (100% + 2rem)) 0`);
        this.hide();
      } else {
        style.translate = '';
        this.restart();
      }
    });
    listen('pointercancel', () => {
      stop();
      style.translate = '';
    });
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
