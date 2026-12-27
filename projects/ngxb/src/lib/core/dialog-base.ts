import {
  afterRenderEffect,
  DestroyRef,
  Directive,
  DOCUMENT,
  ElementRef,
  inject,
  input,
  model,
  output,
  Service,
  untracked,
} from '@angular/core';
import { ɵoptionalBoolean } from './boolean';
import { BsOverlayStackService } from './overlay-stack';
import { ɵlockScroll } from './scroll-lock';
import { ɵtransitionsEnd } from './transition';

/** Settings that a dialog and a drawer share. */
export interface BsDialogBehavior {
  /** `'static'` does not close on a press outside. Default true. */
  backdrop?: boolean | 'static';
  /** Whether Escape closes it. Default true. */
  keyboard?: boolean;
  /** Default true. */
  animation?: boolean;
}

/** Asked before a dismissal. `false` keeps it open. */
export type BsBeforeDismiss = (reason: unknown) => boolean | Promise<boolean>;

const backdropAttribute = (value: unknown) =>
  value === 'static' ? value : ɵoptionalBoolean(value);

/** All that are open or still closing. */
@Service()
class ShownDialogs {
  readonly all = new Set<ɵDialogBase>();
}

/** Opens and closes a native `<dialog>`, for dialogs and drawers. */
@Directive({
  host: {
    '(cancel)': 'onCancel($event)',
    '(close)': 'onClose($event)',
    '(pointerdown)': 'onPress($event)',
    '(click)': 'onClick($event)',
  },
})
export abstract class ɵDialogBase<R = unknown> {
  readonly open = model(false);
  readonly backdrop = input(undefined, { transform: backdropAttribute });
  readonly keyboard = input(undefined, { transform: ɵoptionalBoolean });
  readonly animation = input(undefined, { transform: ɵoptionalBoolean });
  readonly beforeDismiss = input<BsBeforeDismiss>();

  /** Fully visible. */
  readonly shown = output();
  /** Fully gone. */
  readonly hidden = output();
  /** Closed with a value. */
  readonly closed = output<R>();
  /** Closed without one. Gives the reason. */
  readonly dismissed = output<unknown>();

  protected abstract readonly settings: BsDialogBehavior;
  protected abstract readonly staticClass: string;
  protected abstract isModal(): boolean;
  protected abstract locksScroll(): boolean;
  protected canShow(): boolean {
    return true;
  }

  protected readonly element = inject<ElementRef<HTMLDialogElement>>(ElementRef).nativeElement;
  private readonly document = inject(DOCUMENT);
  private readonly stack = inject(BsOverlayStackService);
  private readonly others = inject(ShownDialogs).all;

  private phase: 'closed' | 'open' | 'hiding' = 'closed';
  /** Changes with every opening and closing, so that what waits for an older one can tell. */
  private run = 0;
  /** The `run` in which `beforeDismiss` is thinking. */
  private askingIn = -1;
  private pressedOutside = false;
  private returnFocusTo: Element | null = null;
  /** What had the focus in it when it began to close. */
  private lastFocused: HTMLElement | null = null;
  private leaveStack = () => {};
  private unlockScroll = () => {};

  constructor() {
    afterRenderEffect(() => {
      const open = this.open();
      untracked(() => {
        if (open && !this.canShow()) this.open.set(false);
        else if (open && this.phase !== 'open') this.show();
        else if (!open && this.phase === 'open') this.hide();
      });
    });
    inject(DestroyRef).onDestroy(() => {
      this.run++;
      if (this.phase !== 'closed') this.cleanUp();
    });
  }

  /** Closes it with a value. `beforeDismiss` is not asked. */
  close(value: R): void {
    this.end(() => this.closed.emit(value));
  }

  /** Closes it without a value, if `beforeDismiss` agrees. */
  dismiss(reason?: unknown): Promise<void> {
    // Untracked, like `end`, or an effect that calls it would do so again once it is opened.
    return untracked(() => this.ask(reason));
  }

  private async ask(reason: unknown): Promise<void> {
    const { run } = this;
    if (!this.open() || this.askingIn === run) return;
    this.askingIn = run;
    try {
      let answer = this.beforeDismiss()?.(reason) ?? true;
      // Without a promise to wait for, everything happens at once.
      if (typeof answer !== 'boolean') answer = await answer;
      if (run !== this.run) return;
      if (answer) this.end(() => this.dismissed.emit(reason));
      else this.bounce();
    } finally {
      if (this.askingIn === run) this.askingIn = -1;
    }
  }

  private end(tell: () => void): void {
    if (!untracked(this.open)) return;
    this.open.set(false);
    tell();
    // It may be closed before it was ever drawn.
    if (this.phase === 'closed') this.hidden.emit();
  }

  private show(): void {
    const { element } = this;
    const modal = this.isModal();
    // First, because opening moves focus into it, and that may open a tooltip on top.
    this.leaveStack = this.stack.add({
      element,
      dismiss: () => this.onEscape(),
      needsFocus: !modal,
    });
    if (this.phase === 'closed') {
      this.returnFocusTo = this.document.activeElement;
      this.others.add(this);
      // Bootstrap: keeps the browser from closing it when Escape may not.
      element.setAttribute('closedby', modal && this.allowsKeyboard() ? 'closerequest' : 'none');
      if (modal) element.showModal();
      else element.show();
      if (this.locksScroll()) this.unlockScroll = ɵlockScroll(this.document);
    }
    element.classList.remove('hiding');
    element.inert = false;
    if (this.phase === 'hiding') {
      // Once it has faded out, it is hidden until the next frame, and nothing hidden takes focus.
      for (const animation of element.getAnimations?.() ?? []) {
        if ((animation as CSSTransition).transitionProperty === 'visibility') animation.finish();
      }
      this.lastFocused?.focus({ preventScroll: true });
    }
    this.phase = 'open';
    this.afterTransitions(() => this.shown.emit());
  }

  /** It stays open, for the browser, until it has faded out. Nothing in it can be used by then. */
  private hide(): void {
    this.phase = 'hiding';
    this.leaveStack();
    this.stack.dismissInside(this.element);
    this.element.classList.add('hiding');
    const { activeElement } = this.document;
    this.lastFocused = this.element.contains(activeElement) ? (activeElement as HTMLElement) : null;
    // Moves focus out, which matters below only when the page is unusable anyway.
    if (this.element.matches(':modal')) this.element.inert = true;
    this.afterTransitions(() => this.finish());
  }

  private finish(): void {
    this.cleanUp();
    this.hidden.emit();
  }

  private cleanUp(): void {
    const { element, returnFocusTo } = this;
    this.phase = 'closed';
    this.leaveStack();
    element.classList.remove('hiding', this.staticClass);
    element.inert = false;
    element.close();
    this.unlockScroll();
    const { activeElement, body } = this.document;
    if (activeElement === body || element.contains(activeElement)) {
      (returnFocusTo as HTMLElement | null)?.focus({ preventScroll: true });
    }
    this.returnFocusTo = null;
    this.others.delete(this);
    // One that was opened from this one, as a next step, cannot give the focus back to it.
    for (const other of this.others) {
      const isLost = other.returnFocusTo === body || element.contains(other.returnFocusTo);
      if (isLost) other.returnFocusTo = returnFocusTo;
    }
  }

  private afterTransitions(next: () => void): void {
    const run = ++this.run;
    ɵtransitionsEnd(this.element).then(() => {
      if (run === this.run) next();
    });
  }

  protected backdropMode(): boolean | 'static' {
    return this.backdrop() ?? this.settings.backdrop ?? true;
  }

  private allowsKeyboard(): boolean {
    return this.keyboard() ?? this.settings.keyboard ?? true;
  }

  private onEscape(): void {
    if (this.allowsKeyboard()) this.dismiss('escape');
    else this.bounce();
  }

  /** The browser asks to close it, for one with the back gesture of Android. */
  protected onCancel(event: Event): void {
    if (event.target !== this.element) return;
    event.preventDefault();
    this.onEscape();
  }

  /** Also comes from `<form method="dialog">` and other native ways to close. */
  protected onClose(event: Event): void {
    if (event.target !== this.element || this.element.open || this.phase === 'closed') return;
    this.run++;
    this.stack.dismissInside(this.element);
    if (this.open()) {
      this.open.set(false);
      this.dismissed.emit(undefined);
    }
    this.finish();
  }

  // A method, because Angular cancels an event when an expression gives false.
  protected onPress(event: MouseEvent): void {
    this.pressedOutside = this.isOutside(event);
  }

  protected onClick(event: MouseEvent): void {
    const isPressOutside = this.pressedOutside && event.detail > 0 && this.isOutside(event);
    this.pressedOutside = false;
    if (!isPressOutside || !this.element.matches(':modal')) return;
    const backdrop = this.backdropMode();
    if (backdrop === 'static') this.bounce();
    else if (backdrop) this.dismiss('backdrop');
  }

  /** The backdrop belongs to the dialog, so only the position tells them apart. */
  private isOutside({ target, button, clientX, clientY }: MouseEvent): boolean {
    if (target !== this.element || button !== 0) return false;
    const { left, right, top, bottom } = this.element.getBoundingClientRect();
    return clientX < left || clientX >= right || clientY < top || clientY >= bottom;
  }

  protected dismissBySwipe(): void {
    if (this.backdropMode() === 'static') this.bounce();
    else this.dismiss('swipe');
  }

  /** Shows that it stays open. */
  private bounce(): void {
    if (this.phase !== 'open' || !this.element.matches(':modal')) return;
    this.element.classList.add(this.staticClass);
    ɵtransitionsEnd(this.element).then(() => this.element.classList.remove(this.staticClass));
  }
}
