import {
  afterNextRender,
  afterRenderEffect,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  input,
  numberAttribute,
  output,
  signal,
} from '@angular/core';
import { ɵlisten } from '@whiteink/ngxb';

/**
 * Tells when the element comes into view and when it leaves, to load more or to let it appear. As
 * `#it="bsIntersection"`, it has the signal `isIntersecting`.
 */
@Directive({ selector: '[bsIntersection]', exportAs: 'bsIntersection' })
export class BsIntersection {
  /** What it has to be seen in. Default is the window. */
  readonly root = input<Element | null>(null);
  /** Makes that larger or smaller. `'200px'` tells early enough to load something. */
  readonly rootMargin = input('0px');
  /** How much of it has to be seen, from 0 to 1. Several tell more often. */
  readonly threshold = input<number | readonly number[]>(0);
  /** Whether it is over after the first time in view. */
  readonly once = input(false);
  readonly bsIntersection = output<IntersectionObserverEntry>();

  private readonly current = signal(false);
  readonly isIntersecting = this.current.asReadonly();

  constructor() {
    const host = inject<ElementRef<Element>>(ElementRef).nativeElement;
    afterRenderEffect((onCleanup) => {
      // Simulated browsers have none.
      if (typeof IntersectionObserver === 'undefined') return;
      const once = this.once();
      const threshold = this.threshold();
      const options = {
        root: this.root(),
        rootMargin: this.rootMargin(),
        threshold: typeof threshold === 'number' ? threshold : [...threshold],
      };
      const observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
          this.current.set(entry.isIntersecting);
          this.bsIntersection.emit(entry);
          if (once && entry.isIntersecting) return observer.disconnect();
        }
      }, options);
      observer.observe(host);
      onCleanup(() => observer.disconnect());
    });
  }
}

export interface BsElementSize {
  /** Without padding and border, in pixels. */
  width: number;
  height: number;
  entry: ResizeObserverEntry;
}

/** Tells the size of the element, first and after each change. What only CSS needs, `@container` does. */
@Directive({ selector: '[bsResizeObserver]' })
export class BsResizeObserver {
  /** Tells at most once in this time, in milliseconds. */
  readonly throttleTime = input(0, { transform: numberAttribute });
  /** Only tells when nothing has changed for this time, in milliseconds. Counts more. */
  readonly debounceTime = input(0, { transform: numberAttribute });
  readonly bsResizeObserver = output<BsElementSize>();

  private timer?: ReturnType<typeof setTimeout>;
  private waiting: BsElementSize | null = null;

  constructor() {
    const host = inject<ElementRef<Element>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver((entries) => {
        const entry = entries.at(-1)!;
        const { width, height } = entry.contentRect;
        this.waiting = { width, height, entry };
        this.tell();
      });
      observer.observe(host);
      destroyRef.onDestroy(() => {
        observer.disconnect();
        clearTimeout(this.timer);
      });
    });
  }

  private tell(): void {
    const [debounce, throttle] = [this.debounceTime(), this.throttleTime()];
    if (debounce) {
      clearTimeout(this.timer);
      this.timer = setTimeout(() => this.emit(), debounce);
    } else if (!throttle) {
      this.emit();
    } else if (!this.timer) {
      this.emit();
      this.timer = setTimeout(() => {
        this.timer = undefined;
        if (this.waiting) this.tell();
      }, throttle);
    }
  }

  private emit(): void {
    const size = this.waiting!;
    this.waiting = null;
    this.bsResizeObserver.emit(size);
  }
}

const NONE = { top: false, bottom: false, start: false, end: false };

/**
 * Shows with a shadow where a part of the page scrolls on. The classes `ngxb-shadow-top`, `-bottom`,
 * `-start` and `-end` say the same, for a look of your own. The shadow lies behind what has a
 * background of its own, such as the cells of a table: make that transparent. Give the element a `tabindex="0"` and a
 * name, so that the keyboard can scroll it.
 */
@Directive({
  selector: '[bsScrollShadow]',
  exportAs: 'bsScrollShadow',
  host: {
    '[class.ngxb-shadow-top]': 'edges().top',
    '[class.ngxb-shadow-bottom]': 'edges().bottom',
    '[class.ngxb-shadow-start]': 'edges().start',
    '[class.ngxb-shadow-end]': 'edges().end',
    '[style.box-shadow]': 'shadow()',
  },
})
export class BsScrollShadow {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly found = signal(NONE, {
    equal: (a, b) => JSON.stringify(a) === JSON.stringify(b),
  });
  /** Where there is more. */
  readonly edges = this.found.asReadonly();
  private readonly isRtl = signal(false);

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      if (typeof ResizeObserver === 'undefined') return;
      const { host } = this;
      const update = () => this.update();
      // Of the children too, since what grows inside does not change the element itself.
      const sizes = new ResizeObserver(update);
      const observe = () => {
        sizes.disconnect();
        for (const element of [host, ...host.children]) sizes.observe(element);
        update();
      };
      const children = new MutationObserver(observe);
      children.observe(host, { childList: true });
      const end = ɵlisten(host, ['scroll'], update, { passive: true });
      observe();
      destroyRef.onDestroy(() => {
        sizes.disconnect();
        children.disconnect();
        end();
      });
    });
  }

  protected shadow(): string | null {
    const { top, bottom, start, end } = this.edges();
    const [left, right] = this.isRtl() ? [end, start] : [start, end];
    const at = (x: number, y: number) =>
      `inset ${x}px ${y}px 0.5rem -0.5rem var(--ngxb-scroll-shadow-color, rgb(0 0 0 / 0.4))`;
    const shadows = [
      top && at(0, 8),
      bottom && at(0, -8),
      left && at(8, 0),
      right && at(-8, 0),
    ].filter(Boolean);
    return shadows.join(', ') || null;
  }

  private update(): void {
    const { scrollTop, scrollLeft, scrollWidth, scrollHeight, clientWidth, clientHeight } =
      this.host;
    // Zoomed, these are a part of a pixel off. From right to left, `scrollLeft` is negative.
    const across = Math.abs(scrollLeft);
    this.isRtl.set(getComputedStyle(this.host).direction === 'rtl');
    this.found.set({
      top: scrollTop > 1,
      bottom: scrollTop + clientHeight < scrollHeight - 1,
      start: across > 1,
      end: across + clientWidth < scrollWidth - 1,
    });
  }
}
