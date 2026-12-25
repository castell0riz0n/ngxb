import {
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  contentChildren,
  DestroyRef,
  Directive,
  DOCUMENT,
  ElementRef,
  HostAttributeToken,
  inject,
  input,
  linkedSignal,
  model,
  numberAttribute,
  output,
  Signal,
  signal,
  untracked,
} from '@angular/core';
import { ɵinjectBsConfig, ɵtransitionsEnd } from '@whiteink/ngxb';

export interface BsCarouselLabels {
  /** Names a slide, and the button that leads to it. `n` starts at 1. */
  slide: (n: number, total: number) => string;
  play: string;
  pause: string;
}

export interface BsCarouselConfig {
  labels?: Partial<BsCarouselLabels>;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    carousel?: BsCarouselConfig;
  }
}

const DEFAULT_LABELS: BsCarouselLabels = {
  slide: (n, total) => `Slide ${n} of ${total}`,
  play: 'Play',
  pause: 'Pause',
};

/** Scrolling is over when nothing has moved for this long. Safari has no `scrollend` yet. */
const SETTLED = 100;

const optionalNumber = (value: unknown) => (value == null ? undefined : numberAttribute(value));

/**
 * Slides in a row that the browser scrolls. This adds buttons, `active` and autoplay. With the
 * class `carousel-fade` the slides lie on top of each other instead.
 */
@Directive({
  selector: '[bsCarousel]',
  exportAs: 'bsCarousel',
  host: {
    role: 'group',
    '[class.carousel-playing]': 'isRunning()',
    '(keydown)': 'onKeydown($event)',
    '(pointerenter)': 'onHover($event, true)',
    '(pointerleave)': 'onHover($event, false)',
    '(focusin)': 'onFocusIn($event)',
    '(focusout)': 'onFocusOut($event)',
  },
})
export class BsCarousel {
  /** The index of the slide in view, or of the first one if there are several. */
  readonly active = model(0);
  readonly autoplay = input(false, { transform: booleanAttribute });
  /** Milliseconds that autoplay shows a slide. */
  readonly interval = input(5000, { transform: numberAttribute });
  /** What comes after the last slide: the first one, or nothing. */
  readonly ends = input<'wrap' | 'stop'>('wrap');
  /** Whether the left and right arrow keys work. */
  readonly keyboard = input(true, { transform: booleanAttribute });
  /** Whether autoplay waits while the mouse is over it. */
  readonly pauseOnHover = input(true, { transform: booleanAttribute });

  /** The index of a slide that has come to rest. */
  readonly slid = output<number>();

  /** @internal */
  readonly items: Signal<readonly BsCarouselItem[]> = contentChildren(BsCarouselItem, {
    descendants: true,
  });
  /** `active`, if there is such a slide. */
  readonly current = computed(() => Math.max(0, Math.min(this.active(), this.items().length - 1)));
  /** Whether autoplay is on. It may still be waiting for the mouse or the focus to leave. */
  readonly isPlaying = linkedSignal(() => this.autoplay() && !this.wantsLessMotion);
  /** @internal */
  readonly isAtStart = signal(false);
  /** @internal */
  readonly isAtEnd = signal(false);
  /** @internal */
  readonly labels: BsCarouselLabels = { ...DEFAULT_LABELS, ...ɵinjectBsConfig().carousel?.labels };

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly document = inject(DOCUMENT);
  private readonly wantsLessMotion = !!this.document.defaultView?.matchMedia?.(
    '(prefers-reduced-motion: reduce)',
  ).matches;
  private readonly isHovered = signal(false);
  private readonly isFocused = signal(false);
  protected readonly isRunning = computed(
    () => this.isPlaying() && !this.isFocused() && !(this.isHovered() && this.pauseOnHover()),
  );

  /** The slide that is in view or on its way there, as opposed to what `active` asks for. */
  private shown = -1;
  private shownItems: readonly BsCarouselItem[] = [];
  /** The slide that `slid` told about last. */
  private rested = -1;
  /** Whether this directive scrolls, and not a person. */
  private isMoving = false;
  /** Of the viewport, when it was measured last. */
  private width = 0;
  private settleTimer: ReturnType<typeof setTimeout> | undefined;
  private isDestroyed = false;

  constructor() {
    afterRenderEffect(() => {
      const items = this.items();
      const index = this.current();
      this.ends();
      untracked(() => {
        if (items !== this.shownItems || index !== this.shown) this.show(items, index);
        this.update();
      });
    });
    afterRenderEffect((onCleanup) => {
      const isRunning = this.isRunning();
      const { live, wait } = isRunning
        ? { live: 'off', wait: this.items()[this.current()]?.interval() ?? this.interval() }
        : { live: 'polite', wait: 0 };
      this.viewport()?.setAttribute('aria-live', live);
      if (!isRunning) return;
      this.element.style.setProperty('--bs-carousel-interval', `${wait}ms`);
      const timer = setInterval(() => this.playNext(), wait);
      onCleanup(() => clearInterval(timer));
    });
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const viewport = this.viewport();
      if (!viewport) return;
      viewport.addEventListener('scroll', () => this.onScroll(), { passive: true });
      viewport.addEventListener('wheel', () => (this.isMoving = false), { passive: true });
      viewport.addEventListener('pointerdown', () => {
        this.isMoving = false;
        this.pause();
      });
      // Focus goes to it from a slide that leaves. Safari does not let people scroll it otherwise.
      if (!viewport.hasAttribute('tabindex')) viewport.tabIndex = this.isFade() ? -1 : 0;
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(() => {
        // Not for the first report, before which someone may already have scrolled.
        if (viewport.clientWidth !== this.width) this.onResize();
      });
      observer.observe(viewport);
      destroyRef.onDestroy(() => observer.disconnect());
    });
    destroyRef.onDestroy(() => {
      this.isDestroyed = true;
      clearTimeout(this.settleTimer);
    });
  }

  next(): void {
    this.step(1);
  }

  prev(): void {
    this.step(-1);
  }

  play(): void {
    this.isPlaying.set(true);
    // Whoever presses a button for it has the mouse and the focus here.
    this.isHovered.set(false);
    this.isFocused.set(false);
  }

  pause(): void {
    this.isPlaying.set(false);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (!this.keyboard() || event.defaultPrevented) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    const target = event.target as HTMLElement;
    if (target.closest('input, textarea, select') || target.isContentEditable) return;
    event.preventDefault();
    this.pause();
    this.step((event.key === 'ArrowRight') === this.isRtl() ? -1 : 1);
  }

  protected onHover({ pointerType }: PointerEvent, isOver: boolean): void {
    if (pointerType === 'mouse') this.isHovered.set(isOver);
  }

  protected onFocusIn({ target }: Event): void {
    this.isFocused.set(!(target as Element).closest('.carousel-control-play-pause'));
  }

  protected onFocusOut({ relatedTarget }: FocusEvent): void {
    if (!this.element.contains(relatedTarget as Node | null)) this.isFocused.set(false);
  }

  private step(by: 1 | -1): void {
    const last = this.items().length - 1;
    // With several slides in view, the ones after the first cannot all come first.
    const index = this.isMoving || this.shown < 0 ? this.current() : this.nearest();
    const isOver = by > 0 ? this.isEnd(index) : this.isStart(index);
    if (isOver && this.ends() === 'stop') return;
    this.active.set(isOver ? (by > 0 ? 0 : last) : index + by);
  }

  private playNext(): void {
    // Nobody would see it, and browsers do not scroll smoothly then.
    if (this.document.hidden) return;
    if (this.ends() === 'stop' && this.isEnd(this.current())) this.pause();
    else this.step(1);
  }

  /** Brings what `active` asks for into view. */
  private show(items: readonly BsCarouselItem[], index: number): void {
    const isFirst = this.shown < 0;
    const isSame = items === this.shownItems;
    this.shownItems = items;
    this.shown = index;
    if (isFirst) this.rested = index;
    if (this.isFade()) {
      this.keepFocus();
      const item = items[index]?.element;
      if (item) {
        ɵtransitionsEnd(item).then(() => {
          if (this.shown === index) this.rest();
        });
      }
      return;
    }
    this.place(index, isSame && !isFirst ? 'auto' : 'instant');
  }

  /** Scrolls a slide to its place. `'auto'` is smooth, unless someone wants less motion. */
  private place(index: number, behavior: ScrollBehavior): void {
    const viewport = this.viewport();
    if (!viewport || index < 0 || this.isFade()) return;
    this.width = viewport.clientWidth;
    const left = this.positionOf(index);
    if (Math.abs(left - viewport.scrollLeft) >= 1) {
      this.isMoving = true;
      viewport.scrollTo({ left, behavior });
    }
    if (behavior === 'instant') this.settle();
    else this.settleSoon();
  }

  private onResize(): void {
    this.place(this.shown, 'instant');
    this.update();
  }

  private onScroll(): void {
    // Safari snaps to another slide before it reports the new size.
    if (this.viewport()?.clientWidth !== this.width) return this.onResize();
    if (!this.isMoving && !this.isAt(this.shown)) {
      this.shown = this.nearest();
      this.active.set(this.shown);
    }
    this.update();
    this.settleSoon();
  }

  private settleSoon(): void {
    clearTimeout(this.settleTimer);
    this.settleTimer = setTimeout(() => this.settle(), SETTLED);
  }

  private settle(): void {
    const viewport = this.viewport();
    if (!viewport) return;
    if (this.isMoving && !this.isAt(this.shown)) {
      // A busy browser may not have begun to scroll, or has given up.
      viewport.scrollTo({ left: this.positionOf(this.shown), behavior: 'instant' });
    }
    this.isMoving = false;
    this.keepFocus();
    this.items().forEach(({ element }, index) => (element.inert = !this.isInView(index)));
    this.update();
    this.rest();
  }

  private rest(): void {
    if (this.isDestroyed || this.rested === this.shown) return;
    this.rested = this.shown;
    this.slid.emit(this.shown);
  }

  /** A slide that leaves would take the focus with it, and then the arrow keys do nothing. */
  private keepFocus(): void {
    const { activeElement } = this.document;
    const isLeaving = this.items().some(
      ({ element }, index) => element.contains(activeElement) && !this.isInView(index),
    );
    if (isLeaving) this.viewport()?.focus({ preventScroll: true });
  }

  private isInView(index: number): boolean {
    const viewport = this.viewport();
    if (this.isFade() || !viewport) return index === this.shown;
    const view = viewport.getBoundingClientRect();
    const { left, right, width } = this.items()[index].element.getBoundingClientRect();
    return Math.min(right, view.right) - Math.max(left, view.left) >= width / 2;
  }

  private update(): void {
    const isStopping = this.ends() === 'stop';
    this.isAtStart.set(isStopping && this.isStart(this.current()));
    this.isAtEnd.set(isStopping && this.isEnd(this.current()));
  }

  private isStart(index: number): boolean {
    return this.canScroll() ? Math.abs(this.positionOf(index)) < 1 : index === 0;
  }

  private isEnd(index: number): boolean {
    return this.canScroll()
      ? Math.abs(this.positionOf(index)) > this.length() - 1
      : index === this.items().length - 1;
  }

  /** Whether the slide is where it would be scrolled to. */
  private isAt(index: number): boolean {
    return Math.abs(this.positionOf(index) - (this.viewport()?.scrollLeft ?? 0)) < 2;
  }

  /** The slide that is closest to where the first one in view belongs. */
  private nearest(): number {
    if (!this.canScroll()) return this.current();
    const distances = this.items().map((_, index) => Math.abs(this.distanceTo(index)));
    return distances.indexOf(Math.min(...distances));
  }

  /** The `scrollLeft` that brings a slide to its place, as far as scrolling goes. */
  private positionOf(index: number): number {
    const viewport = this.viewport();
    if (!viewport || !this.items()[index]) return 0;
    const wish = viewport.scrollLeft + this.distanceTo(index);
    const [min, max] = this.isRtl() ? [-this.length(), 0] : [0, this.length()];
    return Math.max(min, Math.min(wish, max));
  }

  /** How far a slide is from its place. */
  private distanceTo(index: number): number {
    const viewport = this.viewport()!;
    const view = viewport.getBoundingClientRect();
    const slide = this.items()[index].element.getBoundingClientRect();
    if (this.element.classList.contains('carousel-center')) {
      return slide.left + slide.width / 2 - (view.left + view.width / 2);
    }
    const { scrollPaddingInlineStart, direction } = getComputedStyle(viewport);
    const padding = parseFloat(scrollPaddingInlineStart) || 0;
    return direction === 'rtl'
      ? slide.right - (view.right - padding)
      : slide.left - (view.left + padding);
  }

  /** How far the slides can be scrolled. */
  private length(): number {
    const viewport = this.viewport();
    return viewport ? viewport.scrollWidth - viewport.clientWidth : 0;
  }

  private canScroll(): boolean {
    return !this.isFade() && this.length() > 0;
  }

  private isFade(): boolean {
    return this.element.classList.contains('carousel-fade');
  }

  private isRtl(): boolean {
    return getComputedStyle(this.element).direction === 'rtl';
  }

  private viewport(): HTMLElement | null {
    return this.element.querySelector<HTMLElement>('.carousel-inner');
  }
}

/** One slide. */
@Directive({
  selector: '[bsCarouselItem]',
  host: {
    role: 'group',
    '[class.active]': 'index() === carousel.current()',
    '[attr.aria-label]': 'label()',
  },
})
export class BsCarouselItem {
  /** Milliseconds that autoplay shows this slide, if not as long as the others. */
  readonly interval = input(undefined, { transform: optionalNumber });

  /** @internal */
  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly carousel = inject(BsCarousel);
  protected readonly index = computed(() => this.carousel.items().indexOf(this));
  private readonly ownLabel = inject(new HostAttributeToken('aria-label'), { optional: true });
  protected readonly label = computed(
    () =>
      this.ownLabel ?? this.carousel.labels.slide(this.index() + 1, this.carousel.items().length),
  );
}

@Directive({
  selector: 'button[bsCarouselPrev]',
  host: {
    type: 'button',
    // Not `disabled`, which would lose the focus.
    '[class.disabled]': 'carousel.isAtStart()',
    '[attr.aria-disabled]': 'carousel.isAtStart() || null',
    '(click)': 'carousel.pause(); carousel.prev()',
  },
})
export class BsCarouselPrev {
  protected readonly carousel = inject(BsCarousel);
}

@Directive({
  selector: 'button[bsCarouselNext]',
  host: {
    type: 'button',
    '[class.disabled]': 'carousel.isAtEnd()',
    '[attr.aria-disabled]': 'carousel.isAtEnd() || null',
    '(click)': 'carousel.pause(); carousel.next()',
  },
})
export class BsCarouselNext {
  protected readonly carousel = inject(BsCarousel);
}

/** Stops and starts autoplay. Holds both of Bootstrap's icons, of which one is shown. */
@Directive({
  selector: 'button[bsCarouselPlayPause]',
  host: {
    type: 'button',
    class: 'carousel-control-play-pause',
    '[class.paused]': '!carousel.isPlaying()',
    '[attr.aria-label]': 'carousel.isPlaying() ? carousel.labels.pause : carousel.labels.play',
    '(click)': 'carousel.isPlaying() ? carousel.pause() : carousel.play()',
  },
})
export class BsCarouselPlayPause {
  protected readonly carousel = inject(BsCarousel);
}

/** Leads to a slide. */
@Directive({
  selector: 'button[bsCarouselTo]',
  host: {
    type: 'button',
    // Bootstrap's CSS draws the indicators by it.
    'data-bs-target': '',
    '[class.active]': 'isActive()',
    '[attr.aria-current]': 'isActive() || null',
    '[attr.aria-label]': 'label()',
    '(click)': 'carousel.pause(); carousel.active.set(bsCarouselTo())',
  },
})
export class BsCarouselTo {
  /** The index of the slide. */
  readonly bsCarouselTo = input.required({ transform: numberAttribute });

  protected readonly carousel = inject(BsCarousel);
  protected readonly isActive = computed(() => this.carousel.current() === this.bsCarouselTo());
  private readonly ownLabel = inject(new HostAttributeToken('aria-label'), { optional: true });
  protected readonly label = computed(
    () =>
      this.ownLabel ??
      this.carousel.labels.slide(this.bsCarouselTo() + 1, this.carousel.items().length),
  );
}
