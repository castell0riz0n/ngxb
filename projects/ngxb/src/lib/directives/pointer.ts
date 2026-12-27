import {
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  input,
  numberAttribute,
  output,
} from '@angular/core';
import { ɵblockClicks, ɵBsBrowser, ɵlisten } from '@whiteink/ngxb';

/**
 * Tells when people click or tap outside of the element, such as to close a panel. A click that
 * begins inside, to choose a text, is none, and neither is scrolling. Menus and dialogs of this
 * library do it by themselves.
 */
@Directive({ selector: '[bsClickOutside]' })
export class BsClickOutside {
  /** What counts as inside, such as the button that opens the panel: elements, or selectors. */
  readonly ignoreElements = input<readonly (Element | ElementRef<Element> | string)[]>([]);
  readonly bsClickOutside = output<PointerEvent>();

  constructor() {
    const { document, window } = inject(ɵBsBrowser);
    if (!window) return;
    const host = inject<ElementRef<Element>>(ElementRef).nativeElement;
    const isOutside = (event: Event) => {
      // The path still has the elements that a click takes away.
      const path = event.composedPath();
      return ![host, ...this.ignoreElements()].some((inside) =>
        typeof inside === 'string'
          ? path.some((it) => it instanceof Element && it.matches(inside))
          : path.includes(inside instanceof ElementRef ? inside.nativeElement : inside),
      );
    };
    let pressed: number | null = null;
    const end = ɵlisten(
      document,
      ['pointerdown', 'pointerup', 'pointercancel'],
      (event) => {
        const { type, pointerId, button, isPrimary } = event as PointerEvent;
        if (type === 'pointerdown') {
          pressed = isPrimary && !button && isOutside(event) ? pointerId : null;
          return;
        }
        const isClick = type === 'pointerup' && pressed === pointerId && isOutside(event);
        pressed = null;
        if (isClick) this.bsClickOutside.emit(event as PointerEvent);
      },
      { capture: true },
    );
    inject(DestroyRef).onDestroy(end);
  }
}

/**
 * Lets the first of several quick clicks through, and no other until there was a pause. The others
 * reach neither `(click)` nor the form. For as long as something is saved, `[bsButton]` is better.
 */
@Directive({ selector: '[bsDebounceClick]', host: { '(click)': 'bsDebounceClick.emit($event)' } })
export class BsDebounceClick {
  /** How long the pause is, in milliseconds. */
  readonly debounceTime = input(300, {
    transform: (value: unknown) => numberAttribute(value, 300),
  });
  /** The same as `(click)`. */
  readonly bsDebounceClick = output<MouseEvent>();

  constructor() {
    let last = -Infinity;
    ɵblockClicks(() => {
      const now = performance.now();
      const isTooSoon = now - last < this.debounceTime();
      last = now;
      return isTooSoon;
    });
  }
}

/**
 * Tells when people hold the element down with a finger, the mouse or the space bar. The click that
 * would follow does not come. Nobody expects it, so offer the same in another way, too.
 */
@Directive({
  selector: '[bsLongPress]',
  host: {
    '[style.user-select]': '"none"',
    '[style.-webkit-touch-callout]': '"none"',
    '(pointerdown)': 'onPointerDown($event)',
    '(keydown)': 'onKeyDown($event)',
    '(keyup)': 'stop()',
    '(blur)': 'stop()',
    '(contextmenu)': 'isTouched && $event.preventDefault()',
  },
})
export class BsLongPress {
  /** In milliseconds. */
  readonly pressTime = input(500, { transform: (value: unknown) => numberAttribute(value, 500) });
  /** How far a finger may move and still rest, in pixels. */
  readonly moveThreshold = input(10, { transform: (value: unknown) => numberAttribute(value, 10) });
  readonly bsLongPress = output<PointerEvent | KeyboardEvent>();

  private readonly document = inject(ɵBsBrowser).document;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected isTouched = false;
  private isDone = false;
  protected stop = () => {};

  constructor() {
    ɵblockClicks(() => {
      const { isDone } = this;
      this.isDone = false;
      return isDone;
    });
    inject(DestroyRef).onDestroy(() => this.stop());
  }

  protected onPointerDown(event: PointerEvent): void {
    this.isTouched = event.pointerType === 'touch';
    if (!event.isPrimary || event.button) return;
    const end = ɵlisten(
      this.document,
      ['pointermove', 'pointerup', 'pointercancel'],
      (next) => {
        const { type, clientX, clientY } = next as PointerEvent;
        const way = Math.hypot(clientX - event.clientX, clientY - event.clientY);
        if (type !== 'pointermove' || way > this.moveThreshold()) this.stop();
      },
      { capture: true },
    );
    this.start(event, end);
  }

  protected onKeyDown(event: KeyboardEvent): void {
    if (event.key !== ' ' || event.target !== this.host) return;
    // Else the page would scroll. A button needs it for its click.
    if (this.host.localName !== 'button') event.preventDefault();
    if (!event.repeat) this.start(event);
  }

  private start(event: PointerEvent | KeyboardEvent, end = () => {}): void {
    this.stop();
    this.isDone = false;
    const timer = setTimeout(() => {
      this.stop();
      this.isDone = true;
      // Only the click that comes from letting go. One of a program or of a screen reader counts.
      const forget = ɵlisten(
        this.document,
        ['pointerup', 'pointercancel', 'keyup'],
        () => {
          forget();
          setTimeout(() => (this.isDone = false), 50);
        },
        { capture: true },
      );
      this.bsLongPress.emit(event);
    }, this.pressTime());
    this.stop = () => {
      clearTimeout(timer);
      end();
      this.stop = () => {};
    };
  }
}
