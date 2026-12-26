import {
  afterNextRender,
  booleanAttribute,
  computed,
  contentChildren,
  DestroyRef,
  Directive,
  DOCUMENT,
  ElementRef,
  inject,
  Injector,
  input,
  model,
  output,
  signal,
  untracked,
} from '@angular/core';
import { ɵinjectBsConfig, ɵinjectStatus, ɵtrackDrag } from '@whiteink/ngxb';
import { ɵinjectSortableStyles } from './sortable-styles';

export interface BsSortableLabels {
  /** The name of a handle. */
  handle: (name: string) => string;
  /** How to use it, read after the name. */
  instructions: string;
  /** Read out as it goes on. Places count from 1. */
  grabbed: (name: string, place: number, total: number) => string;
  moved: (name: string, place: number, total: number) => string;
  dropped: (name: string, place: number, total: number) => string;
  cancelled: (name: string, place: number, total: number) => string;
}

export interface BsSortableConfig {
  labels?: Partial<BsSortableLabels>;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    sortable?: BsSortableConfig;
  }
}

const DEFAULT_LABELS: BsSortableLabels = {
  handle: (name) => `Move ${name}`,
  instructions:
    'Press Space to pick it up, the arrow keys to move it, Space to drop it, and Escape to put it back.',
  grabbed: (name, place, total) => `${name} picked up. Place ${place} of ${total}.`,
  moved: (name, place, total) => `${name}, place ${place} of ${total}.`,
  dropped: (name, place, total) => `${name} dropped at place ${place} of ${total}.`,
  cancelled: (name, place, total) => `${name} is back at place ${place} of ${total}.`,
};

/** Someone has moved an item. */
export interface BsSortableMove<T> {
  item: T;
  /** The places in the array before and after, from 0. */
  from: number;
  to: number;
  /** Puts it back, for one when the server refuses. */
  revert: () => void;
}

/** How near the pointer is to the end of what scrolls before it scrolls, in pixels. */
const EDGE = 48;

let lastId = 0;

/** One item of a list that people sort. */
@Directive({
  selector: '[bsSortableItem]',
  host: { class: 'bs-sortable-item', '[class.bs-sortable-active]': 'isActive()' },
})
export class BsSortableItem<T = unknown> {
  /** The item of the array that this element shows. */
  readonly bsSortableItem = input.required<T>();
  /** @internal */
  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** @internal */
  handle?: HTMLButtonElement;
  protected readonly list = inject<BsSortable<T>>(BsSortable);
  protected readonly isActive = computed(() => this.list.active() === this.bsSortableItem());
}

/** The button that an item is moved with. The rest of the item stays free for clicks and for scrolling. */
@Directive({
  selector: 'button[bsSortableHandle]',
  host: {
    type: 'button',
    class: 'bs-sortable-handle',
    '[disabled]': 'list.disabled()',
    '[attr.aria-label]': 'label()',
    '[attr.aria-pressed]': 'list.grabbed() === item.bsSortableItem()',
    '[attr.aria-describedby]': 'list.instructionsId',
    '(pointerdown)': 'list.onPress($event, item)',
    '(mousedown)': 'onMouseDown($event)',
    '(click)': 'list.onHandleClick(item)',
    '(keydown)': 'list.onKeydown($event)',
    '(blur)': 'list.onBlur()',
  },
})
export class BsSortableHandle {
  protected readonly ariaLabel = input<string>(undefined, { alias: 'aria-label' });
  protected readonly item = inject(BsSortableItem);
  protected readonly list: BsSortable<unknown> = inject(BsSortable);
  protected readonly label = computed(
    () => this.ariaLabel() ?? this.list.labels.handle(this.list.nameOf(this.item.bsSortableItem())),
  );

  constructor() {
    this.item.handle = inject<ElementRef<HTMLButtonElement>>(ElementRef).nativeElement;
  }

  /** The item that is picked up is put here by the click, so it must not lose the focus before. */
  protected onMouseDown(event: Event): void {
    if (this.list.grabbed() !== null) event.preventDefault();
  }
}

/** A list whose items people put in order, with the mouse, a finger or the keyboard. */
@Directive({ selector: '[bsSortable]', exportAs: 'bsSortable' })
export class BsSortable<T = unknown> {
  /** The array, in its order. A move writes a new one. No item may be in it twice. */
  readonly bsSortable = model.required<readonly T[]>();
  readonly orientation = input<'vertical' | 'horizontal'>('vertical');
  readonly disabled = input(false, { transform: booleanAttribute });
  /** The name of an item, for screen readers. Items that are texts have one. */
  readonly itemLabel = input<(item: T) => string>(String);
  /** Once for each move, when the item is dropped at another place. */
  readonly moved = output<BsSortableMove<T>>();

  /** @internal */
  readonly labels = { ...DEFAULT_LABELS, ...ɵinjectBsConfig().sortable?.labels };
  /** @internal */
  readonly instructionsId = `bs-sortable-${lastId++}`;
  /** Picked up with the keyboard or a tap. @internal */
  readonly grabbed = signal<T | null>(null);
  private readonly dragged = signal<T | null>(null);
  /** @internal */
  readonly active = computed(() => this.dragged() ?? this.grabbed());

  private readonly items = contentChildren<BsSortableItem<T>>(BsSortableItem, {
    descendants: true,
  });
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly document = inject(DOCUMENT);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly say = ɵinjectStatus();
  /** Where the picked up item was. */
  private from = 0;
  /** Its element is being moved, which takes the focus away. */
  private isMoving = false;
  private stopDrag = () => {};

  constructor() {
    ɵinjectSortableStyles();
    let instructions: HTMLElement | undefined;
    afterNextRender(() => {
      instructions = this.document.createElement('span');
      instructions.id = this.instructionsId;
      instructions.hidden = true;
      instructions.textContent = this.labels.instructions;
      this.element.after(instructions);
    });
    this.destroyRef.onDestroy(() => {
      this.stopDrag();
      instructions?.remove();
    });
  }

  /** @internal */
  nameOf(item: T): string {
    return this.itemLabel()(item);
  }

  /** Enter and Space click it, too. A second handle is where the picked up item goes. @internal */
  onHandleClick({ bsSortableItem, handle }: BsSortableItem<T>): void {
    const item = bsSortableItem();
    const grabbed = this.grabbed();
    const index = this.bsSortable().indexOf(item);
    if (grabbed === null) {
      // Safari gives a button no focus after a tap, and the arrow keys need it.
      handle?.focus();
      this.grabbed.set(item);
      this.from = index;
      this.tell(this.labels.grabbed, item);
    } else {
      if (grabbed !== item) this.move(grabbed, index);
      this.drop();
    }
  }

  /** @internal */
  onKeydown(event: KeyboardEvent): void {
    const item = this.grabbed();
    if (item === null) return;
    const last = this.bsSortable().length - 1;
    const at = this.bsSortable().indexOf(item);
    const isAcross = this.orientation() === 'horizontal';
    const [back, on] = !isAcross
      ? ['ArrowUp', 'ArrowDown']
      : this.isRtl()
        ? ['ArrowRight', 'ArrowLeft']
        : ['ArrowLeft', 'ArrowRight'];
    const places: Record<string, number> = { [back]: at - 1, [on]: at + 1, Home: 0, End: last };
    if (event.key === 'Escape') {
      this.move(item, this.from);
      this.grabbed.set(null);
      this.tell(this.labels.cancelled, item);
    } else if (event.key in places) {
      const to = Math.min(Math.max(places[event.key], 0), last);
      if (to !== at) this.move(item, to);
      this.tell(this.labels.moved, item);
    } else return;
    event.preventDefault();
    // Escape is for the item only, not for a dialog around the list.
    event.stopPropagation();
  }

  /** @internal */
  onBlur(): void {
    if (!this.isMoving) this.drop();
  }

  private drop(): void {
    const item = this.grabbed();
    if (item === null) return;
    this.grabbed.set(null);
    this.tell(this.labels.dropped, item);
    this.finish(item, this.from);
  }

  private finish(item: T, from: number): void {
    const to = this.bsSortable().indexOf(item);
    if (to < 0 || to === from) return;
    this.moved.emit({ item, from, to, revert: () => this.move(item, from) });
  }

  private tell(label: BsSortableLabels['moved'], item: T): void {
    const all = this.bsSortable();
    this.say(label(this.nameOf(item), all.indexOf(item) + 1, all.length));
  }

  private move(item: T, to: number): void {
    const all = untracked(this.bsSortable);
    if (!all.includes(item) || all.indexOf(item) === to) return;
    const others = all.filter((other) => other !== item);
    this.bsSortable.set([...others.slice(0, to), item, ...others.slice(to)]);
    const handle = () => this.items().find((one) => one.bsSortableItem() === item)?.handle;
    if (this.document.activeElement !== handle()) return;
    this.isMoving = true;
    afterNextRender(
      {
        write: () => {
          handle()?.focus();
          this.isMoving = false;
        },
      },
      { injector: this.injector },
    );
  }

  private isRtl(): boolean {
    return getComputedStyle(this.element).direction === 'rtl';
  }

  /** @internal */
  onPress(down: PointerEvent, moving: BsSortableItem<T>): void {
    if (down.button !== 0 || this.disabled()) return;
    const isAcross = this.orientation() === 'horizontal';
    const sign = isAcross && this.isRtl() ? -1 : 1;
    const item = moving.bsSortableItem();
    const all = [...this.items()];
    const from = all.indexOf(moving);
    /** Along the list, in reading direction. */
    const spans = all.map(({ element }) => {
      const { left, right, top, bottom } = element.getBoundingClientRect();
      const [a, b] = isAcross ? [left * sign, right * sign] : [top, bottom];
      return { start: Math.min(a, b), end: Math.max(a, b) };
    });
    const own = spans[from];
    const gap = spans.length > 1 ? Math.max(0, spans[1].start - spans[0].end) : 0;
    const room = own.end - own.start + gap;
    const axis = isAcross ? 'X' : 'Y';
    const positionOf = (event: PointerEvent) => (isAcross ? event.clientX : event.clientY);
    const box = this.scrollBox(isAcross);
    const scrolled = () => (isAcross ? box.scrollLeft : box.scrollTop);
    const scrolledFirst = scrolled();
    let to = from;
    let position = positionOf(down);
    let frame = 0;

    const place = () => {
      const pulled = (position - positionOf(down) + scrolled() - scrolledFirst) * sign;
      // Outside of the list it would make what scrolls longer and longer.
      const by = Math.min(
        Math.max(pulled, spans[0].start - own.start),
        spans[spans.length - 1].end - own.end,
      );
      const middleOf = ({ start, end }: (typeof spans)[0]) => (start + end) / 2;
      to = spans.filter((span, index) =>
        index < from
          ? middleOf(span) < own.start + by
          : index > from && middleOf(span) < own.end + by,
      ).length;
      all.forEach(({ element }, index) => {
        const shift =
          index === from
            ? by
            : index > from && index <= to
              ? -room
              : index < from && index >= to
                ? room
                : 0;
        element.style.transform = shift ? `translate${axis}(${shift * sign}px)` : '';
      });
    };
    const scroll = () => {
      frame = 0;
      const { left, right, top, bottom } =
        box === this.document.scrollingElement
          ? { left: 0, top: 0, right: innerWidth, bottom: innerHeight }
          : box.getBoundingClientRect();
      const [first, last] = isAcross ? [left, right] : [top, bottom];
      const speed =
        Math.min(0, position - first - EDGE) / 4 + Math.max(0, position - last + EDGE) / 4;
      const before = scrolled();
      if (speed) box.scrollBy(isAcross ? speed : 0, isAcross ? 0 : speed);
      if (scrolled() === before) return;
      place();
      frame = requestAnimationFrame(scroll);
    };

    this.stopDrag = ɵtrackDrag(down, {
      onMove: (event) => {
        if (this.dragged() === null) {
          this.drop();
          this.dragged.set(item);
          // At once, and not with the next check, or it would glide after the pointer at first.
          moving.element.classList.add('bs-sortable-active');
        }
        position = positionOf(event);
        place();
        frame ||= requestAnimationFrame(scroll);
      },
      onEnd: (isDone) => {
        cancelAnimationFrame(frame);
        // The list has gone away with the item in someone's hand.
        if (this.destroyRef.destroyed) return;
        if (isDone) this.move(item, to);
        this.dragged.set(null);
        this.tell(isDone ? this.labels.dropped : this.labels.cancelled, item);
        // With the new order, or it would jump back for a moment.
        afterNextRender(
          { write: () => all.forEach(({ element }) => (element.style.transform = '')) },
          { injector: this.injector },
        );
        if (isDone) this.finish(item, from);
      },
    });
  }

  /** The nearest part of the page that scrolls along the list. */
  private scrollBox(isAcross: boolean): Element {
    for (let box = this.element as Element | null; box; box = box.parentElement) {
      const style = getComputedStyle(box);
      const canScroll = isAcross
        ? box.scrollWidth > box.clientWidth
        : box.scrollHeight > box.clientHeight;
      if (canScroll && /auto|scroll/.test(isAcross ? style.overflowX : style.overflowY)) return box;
    }
    return this.document.scrollingElement ?? this.document.documentElement;
  }
}
