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
  Service,
  signal,
  untracked,
} from '@angular/core';
import { ɵedgeScroll, ɵinjectBsConfig, ɵinjectStatus, ɵtrackDrag } from '@whiteink/ngxb';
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
  /** The same for lists with a `group`. */
  instructionsLinked: string;
  movedTo: (name: string, list: string, place: number, total: number) => string;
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
  instructionsLinked:
    'Press Space to pick it up, the arrow keys to move it in its list or to another one, Space to drop it, and Escape to put it back.',
  movedTo: (name, list, place, total) =>
    `${name}, now in ${list || 'another list'}, place ${place} of ${total}.`,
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

/** Someone has moved an item to another list of the same `group`. */
export interface BsSortableTransfer<T> extends BsSortableMove<T> {
  /** The `listId` of both. `from` is a place in the first, and `to` one in the second. */
  fromList: unknown;
  toList: unknown;
}

let lastId = 0;

/** All lists, so that those of one group find each other. */
@Service()
class SortableLists {
  readonly all = new Set<BsSortable>();
}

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
  /** @internal */
  readonly list = inject<BsSortable<T>>(BsSortable);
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
    if (this.list.holder()) event.preventDefault();
  }
}

/** A list whose items people put in order, with the mouse, a finger or the keyboard. */
@Directive({
  selector: '[bsSortable]',
  exportAs: 'bsSortable',
  host: {
    '[class.bs-sortable-empty]': '!bsSortable().length',
    '[class.bs-sortable-over]': "over() === 'open'",
    '[class.bs-sortable-refused]': "over() === 'refused'",
    '(mousedown)': 'onListMouseDown($event)',
    '(click)': 'onListClick($event)',
  },
})
export class BsSortable<T = unknown> {
  /** The array, in its order. A move writes a new one. No item may be in it twice. */
  readonly bsSortable = model.required<readonly T[]>();
  readonly orientation = input<'vertical' | 'horizontal'>('vertical');
  readonly disabled = input(false, { transform: booleanAttribute });
  /** The name of an item, for screen readers. Items that are texts have one. */
  readonly itemLabel = input<(item: T) => string>(String);
  /** Lists with the same name give items to each other. */
  readonly group = input<string>();
  /** What `transferred` and `canReceive` call this list. */
  readonly listId = input<unknown>();
  /** The name of this list, for screen readers. */
  readonly listLabel = input('');
  /** Whether an item of another list may come here. */
  readonly canReceive = input<(item: T, fromListId: unknown) => boolean>(() => true);
  /** Once for each move, when the item is dropped at another place of the same list. */
  readonly moved = output<BsSortableMove<T>>();
  /** The same for an item that has come from another list. The other list says nothing. */
  readonly transferred = output<BsSortableTransfer<T>>();

  /** @internal */
  readonly labels = { ...DEFAULT_LABELS, ...ɵinjectBsConfig().sortable?.labels };
  /** @internal */
  readonly instructionsId = `bs-sortable-${lastId++}`;
  /** Picked up with the keyboard or a tap. @internal */
  readonly grabbed = signal<T | null>(null);
  private readonly dragged = signal<T | null>(null);
  /** @internal */
  readonly active = computed(() => this.dragged() ?? this.grabbed());

  /** Something is held over this list. @internal */
  readonly over = signal<'open' | 'refused' | null>(null);

  private readonly children = contentChildren<BsSortableItem<T>>(BsSortableItem, {
    descendants: true,
  });
  /** Not those of lists inside of an item. */
  private readonly items = computed(() => this.children().filter(({ list }) => list === this));
  private readonly lists = inject(SortableLists).all as Set<BsSortable<T>>;
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly document = inject(DOCUMENT);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly say = ɵinjectStatus();
  /** Where the picked up item was. */
  private from: { list: BsSortable<T>; index: number } = { list: this, index: 0 };
  /** Its element is being moved, which takes the focus away. */
  private isMoving = false;
  private stopDrag = () => {};

  constructor() {
    ɵinjectSortableStyles();
    this.lists.add(this);
    let instructions: HTMLElement | undefined;
    afterNextRender(() => {
      instructions = this.document.createElement('span');
      instructions.id = this.instructionsId;
      instructions.hidden = true;
      instructions.textContent =
        this.group() === undefined ? this.labels.instructions : this.labels.instructionsLinked;
      this.element.after(instructions);
    });
    this.destroyRef.onDestroy(() => {
      this.lists.delete(this);
      this.stopDrag();
      instructions?.remove();
    });
  }

  /** @internal */
  rect(): DOMRect {
    return this.element.getBoundingClientRect();
  }

  /** @internal */
  nameOf(item: T): string {
    return this.itemLabel()(item);
  }

  /** This list and those that it is linked with, in the order of the document. */
  private linked(): BsSortable<T>[] {
    const group = this.group();
    if (group === undefined) return [this];
    return [...this.lists]
      .filter((list) => list === this || (list.group() === group && !list.disabled()))
      .sort((a, b) =>
        a.element.compareDocumentPosition(b.element) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
      );
  }

  /** The one of them that has the item which is picked up. @internal */
  holder(): BsSortable<T> | undefined {
    return this.linked().find((list) => list.grabbed() !== null);
  }

  /** An item always finds back to the list that it is from. */
  private accepts(item: T, from: BsSortable<T>): boolean {
    return this === from || this.canReceive()(item, from.listId());
  }

  /** Enter and Space click it, too. A second handle is where the picked up item goes. @internal */
  onHandleClick({ bsSortableItem, handle }: BsSortableItem<T>): void {
    const item = bsSortableItem();
    const index = this.bsSortable().indexOf(item);
    const holder = this.holder();
    if (holder) return holder.dropAt(this, item === holder.grabbed() ? null : index);
    // Safari gives a button no focus after a tap, and the arrow keys need it.
    handle?.focus();
    this.grabbed.set(item);
    this.from = { list: this, index };
    this.tell(this.labels.grabbed, item);
  }

  /** The item that is picked up must not lose the focus before the click. @internal */
  onListMouseDown(event: Event): void {
    if (this.isFreePlace(event) && this.holder()) event.preventDefault();
  }

  /** An empty list has no handle to click. @internal */
  onListClick(event: Event): void {
    if (this.isFreePlace(event)) this.holder()?.dropAt(this, this.bsSortable().length);
  }

  /** Below the items, or in a list without any. */
  private isFreePlace({ target }: Event): boolean {
    return target === this.element && this.group() !== undefined && !this.disabled();
  }

  /** `null` is where it is. */
  private dropAt(list: BsSortable<T>, index: number | null): void {
    const item = this.grabbed()!;
    if (!list.accepts(item, this.from.list)) return;
    if (index !== null) this.give(item, list, index);
    (index === null ? this : list).drop();
  }

  /** @internal */
  onKeydown(event: KeyboardEvent): void {
    const item = this.grabbed();
    if (item === null) return;
    const last = this.bsSortable().length - 1;
    const at = this.bsSortable().indexOf(item);
    const isAcross = this.orientation() === 'horizontal';
    const vertical = ['ArrowUp', 'ArrowDown'];
    const horizontal = this.isRtl() ? ['ArrowRight', 'ArrowLeft'] : ['ArrowLeft', 'ArrowRight'];
    const [back, on] = isAcross ? horizontal : vertical;
    const way = (isAcross ? vertical : horizontal).indexOf(event.key);
    const places: Record<string, number> = { [back]: at - 1, [on]: at + 1, Home: 0, End: last };
    if (event.key === 'Escape') {
      const { list, index } = this.from;
      this.give(item, list, index);
      list.grabbed.set(null);
      list.tell(this.labels.cancelled, item);
    } else if (event.key in places) {
      const to = Math.min(Math.max(places[event.key], 0), last);
      if (to !== at) this.move(item, to);
      this.tell(this.labels.moved, item);
    } else if (way >= 0 && this.group() !== undefined) {
      const lists = this.linked();
      const here = lists.indexOf(this);
      const others = way ? lists.slice(here + 1) : lists.slice(0, here).reverse();
      const next = others.find((list) => list.accepts(item, this.from.list));
      if (next) {
        this.give(item, next, Math.min(at, next.bsSortable().length));
        next.tell(
          (name, place, total) => this.labels.movedTo(name, next.listLabel(), place, total),
          item,
        );
      } else this.tell(this.labels.moved, item);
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

  private finish(item: T, { list, index: from }: { list: BsSortable<T>; index: number }): void {
    const to = this.bsSortable().indexOf(item);
    if (to < 0 || (list === this && to === from)) return;
    const move = { item, from, to, revert: () => this.give(item, list, from) };
    if (list === this) this.moved.emit(move);
    else this.transferred.emit({ ...move, fromList: list.listId(), toList: this.listId() });
  }

  private tell(label: BsSortableLabels['moved'], item: T): void {
    const all = this.bsSortable();
    this.say(label(this.nameOf(item), all.indexOf(item) + 1, all.length));
  }

  /** Puts an item of this list into another one, or at another place of this one. */
  private give(item: T, list: BsSortable<T>, to: number): void {
    if (list === this) return this.move(item, to);
    const all = untracked(this.bsSortable);
    if (!all.includes(item)) return;
    const hasFocus = this.document.activeElement === this.handleOf(item);
    if (this.grabbed() === item) {
      // First, as the handle that has the focus goes away.
      this.grabbed.set(null);
      list.grabbed.set(item);
      list.from = this.from;
    }
    this.bsSortable.set(all.filter((other) => other !== item));
    const others = untracked(list.bsSortable);
    list.bsSortable.set([...others.slice(0, to), item, ...others.slice(to)]);
    if (hasFocus) list.focusLater(item);
  }

  private move(item: T, to: number): void {
    const all = untracked(this.bsSortable);
    if (!all.includes(item) || all.indexOf(item) === to) return;
    const others = all.filter((other) => other !== item);
    const hasFocus = this.document.activeElement === this.handleOf(item);
    this.bsSortable.set([...others.slice(0, to), item, ...others.slice(to)]);
    if (hasFocus) this.focusLater(item);
  }

  private handleOf(item: T): HTMLElement | undefined {
    return this.items().find((one) => one.bsSortableItem() === item)?.handle;
  }

  private focusLater(item: T): void {
    this.isMoving = true;
    afterNextRender(
      {
        write: () => {
          this.handleOf(item)?.focus();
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
    if (this.group() !== undefined) return this.pressLinked(down, moving);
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
    let to = from;
    let position = positionOf(down);

    const place = () => {
      const pulled = (position - positionOf(down) + scroll.by()) * sign;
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
    const scroll = ɵedgeScroll(this.element, place, isAcross);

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
        scroll.follow(position);
      },
      onEnd: (isDone) => {
        scroll.stop();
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
        if (isDone) this.finish(item, { list: this, index: from });
      },
    });
  }

  /** The item leaves its list, so that one that scrolls does not cut it off, and a gap goes along. */
  private pressLinked(down: PointerEvent, { bsSortableItem, element }: BsSortableItem<T>): void {
    const item = bsSortableItem();
    const from = { list: this as BsSortable<T>, index: this.bsSortable().indexOf(item) };
    const lists = this.linked();
    const isAcross = this.orientation() === 'horizontal';
    const start = element.getBoundingClientRect();
    const style = element.style.cssText;
    const gap = element.cloneNode(false) as HTMLElement;
    gap.removeAttribute('id');
    gap.classList.add('bs-sortable-gap');
    gap.ariaHidden = 'true';
    let pointer = down;
    let over = from.list;
    let to = from.index;
    let shift = [0, 0];

    const place = () => {
      const { clientX: x, clientY: y } = pointer;
      // Fixed is not always to the window: something around it can be transformed.
      const now = element.getBoundingClientRect();
      shift = [
        shift[0] + start.left + x - down.clientX - now.left,
        shift[1] + start.top + y - down.clientY - now.top,
      ];
      element.style.transform = `translate(${shift[0]}px, ${shift[1]}px)`;

      const next = nearest(lists, over, x, y);
      if (next !== over) {
        over.over.set(null);
        along.stop();
        along = ɵedgeScroll(next.element, place, isAcross);
        over = next;
      }
      const isOpen = over.accepts(item, this);
      over.over.set(isOpen ? 'open' : 'refused');
      // Over a list that refuses it, the gap is where the item came from.
      const target = isOpen ? over : this;
      to = isOpen ? over.placeOf(element) : from.index;
      const others = target.items().filter((one) => one.element !== element);
      const before = others[to]?.element ?? others.at(-1)?.element.nextSibling ?? null;
      const parent = others[0]?.element.parentNode ?? target.element;
      if (before !== gap && (gap.nextSibling !== before || gap.parentNode !== parent)) {
        parent.insertBefore(gap, before);
      }
    };
    let along = ɵedgeScroll(this.element, place, isAcross);
    const across = ɵedgeScroll(this.element, place, !isAcross);

    this.stopDrag = ɵtrackDrag(down, {
      onMove: (event) => {
        if (this.dragged() === null) {
          for (const list of lists) list.drop();
          this.dragged.set(item);
          element.before(gap);
          element.classList.add('bs-sortable-active');
          Object.assign(element.style, {
            position: 'fixed',
            inset: '0 auto auto 0',
            margin: '0',
            boxSizing: 'border-box',
            // Above what sticks to the top of a page.
            zIndex: '1090',
            width: `${start.width}px`,
            height: `${start.height}px`,
          });
        }
        pointer = event;
        place();
        along.follow(isAcross ? event.clientX : event.clientY);
        across.follow(isAcross ? event.clientY : event.clientX);
      },
      onEnd: (isDone) => {
        along.stop();
        across.stop();
        const isOpen = over.over() === 'open';
        over.over.set(null);
        const putBack = () => {
          gap.remove();
          element.style.cssText = style;
        };
        // The list has gone away with the item in someone's hand.
        if (this.destroyRef.destroyed) return putBack();
        const isTaken = isDone && isOpen;
        const target = isTaken ? over : this;
        if (isTaken) this.give(item, over, to);
        this.dragged.set(null);
        target.tell(isTaken ? this.labels.dropped : this.labels.cancelled, item);
        // With the new order, or it would jump back for a moment.
        afterNextRender({ write: putBack }, { injector: this.injector });
        if (isTaken) target.finish(item, from);
      },
    });
  }

  /** The place in this list, for an element that is held over it. */
  private placeOf(element: HTMLElement): number {
    const isAcross = this.orientation() === 'horizontal';
    const sign = isAcross && this.isRtl() ? -1 : 1;
    const middleOf = (one: HTMLElement) => {
      const { left, right, top, bottom } = one.getBoundingClientRect();
      return ((isAcross ? left + right : top + bottom) / 2) * sign;
    };
    const middle = middleOf(element);
    return this.items().filter((one) => one.element !== element && middleOf(one.element) < middle)
      .length;
  }
}

/** The list that the pointer is over, also when it is short and the pointer is below it. */
function nearest<T>(
  lists: BsSortable<T>[],
  now: BsSortable<T>,
  x: number,
  y: number,
): BsSortable<T> {
  let best = now;
  let least = Infinity;
  for (const list of lists) {
    const { left, right, top, bottom } = list.rect();
    const isAcross = list.orientation() === 'horizontal';
    if (isAcross ? y < top || y > bottom : x < left || x > right) continue;
    const away = isAcross ? Math.max(left - x, x - right, 0) : Math.max(top - y, y - bottom, 0);
    if (away < least) [best, least] = [list, away];
  }
  return best;
}
