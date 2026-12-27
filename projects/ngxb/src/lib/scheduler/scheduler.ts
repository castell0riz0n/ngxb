import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  Component,
  computed,
  contentChild,
  DestroyRef,
  Directive,
  DOCUMENT,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  model,
  numberAttribute,
  output,
  signal,
  TemplateRef,
  untracked,
  viewChild,
} from '@angular/core';
import {
  ɵinjectLocale,
  BsOverlayStackService,
  ɵinjectBsConfig,
  ɵinjectClock,
  ɵlockScroll,
  ɵtrackDrag,
} from '@whiteink/ngxb';
import {
  BsContextMenu,
  BsContextMenuContent,
  BsContextMenuPoint,
} from '@whiteink/ngxb/context-menu';
import {
  BsCalendarGregorian,
  BsCalendarInput,
  BsDateAdapter,
  BsDatepickerI18n,
  BsDateStruct,
  BsI18nContext,
  ɵbuildMonth,
  ɵformatNumber,
  ɵresolveCalendar,
  ɵwithNumerals,
} from '@whiteink/ngxb/datepicker';
import { BsPopover } from '@whiteink/ngxb/popover';
import { DEFAULT_LABELS } from './config';
import {
  Bar,
  DAY,
  dayOf,
  isBar,
  lastDayOf,
  layBars,
  layBlocks,
  minuteOf,
  snap,
  toDate,
  toStamp,
} from './layout';
import type {
  BsSchedulerChange,
  BsSchedulerClick,
  BsSchedulerColumn,
  BsSchedulerEvent,
  BsSchedulerExternalDrop,
  BsSchedulerExternalItem,
  BsSchedulerId,
  BsSchedulerPlaced,
  BsSchedulerRange,
  BsSchedulerResource,
  BsSchedulerSlot,
  BsSchedulerView,
} from './model';
import { ɵdropTargets } from './scheduler-item';

const THEMES = ['primary', 'accent', 'success', 'danger', 'warning', 'info', 'secondary'];
/** How near to its edge a drag scrolls the hours, and how far each time. */
const EDGE = 40;
const optionalNumber = (value: unknown) => (value == null ? undefined : numberAttribute(value));

/** Where something was moved to. */
interface Place {
  id: BsSchedulerId;
  start: number;
  end: number;
  resourceId?: BsSchedulerId;
}

/** An empty place, in minutes. */
interface Span {
  start: number;
  end: number;
  allDay: boolean;
  resourceId?: BsSchedulerId;
}

interface Cursor {
  jdn: number;
  minute: number;
  column: number;
}

export interface BsSchedulerEventContext<T> {
  $implicit: BsSchedulerEvent<T>;
  /** Such as `10:00 – 11:30`. Empty for whole days. */
  time: string;
  view: BsSchedulerView;
}

/** The contents of an event: `<ng-template [bsSchedulerEvent]="events()" let-event>`. */
@Directive({ selector: 'ng-template[bsSchedulerEvent]' })
export class BsSchedulerEventTemplate<T> {
  /** Only for the type. */
  readonly events = input<readonly BsSchedulerEvent<T>[] | ''>('', { alias: 'bsSchedulerEvent' });
  readonly template = inject<TemplateRef<BsSchedulerEventContext<T>>>(TemplateRef);

  static ngTemplateContextGuard<T>(
    _: BsSchedulerEventTemplate<T>,
    context: unknown,
  ): context is BsSchedulerEventContext<T> {
    return true;
  }
}

export interface BsSchedulerDayContext {
  $implicit: Date;
  /** Of the month before or after. */
  outside: boolean;
  today: boolean;
}

/** More in the day cells of a month, below the number. */
@Directive({ selector: 'ng-template[bsSchedulerDay]' })
export class BsSchedulerDayTemplate {
  readonly template = inject<TemplateRef<BsSchedulerDayContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _: BsSchedulerDayTemplate,
    context: unknown,
  ): context is BsSchedulerDayContext {
    return true;
  }
}

export interface BsSchedulerSlotContext {
  $implicit: BsSchedulerSlot;
}

/** The contents of the empty places of a week or a day, behind the events. */
@Directive({ selector: 'ng-template[bsSchedulerSlot]' })
export class BsSchedulerSlotTemplate {
  readonly template = inject<TemplateRef<BsSchedulerSlotContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _: BsSchedulerSlotTemplate,
    context: unknown,
  ): context is BsSchedulerSlotContext {
    return true;
  }
}

export interface BsSchedulerToolbarContext {
  $implicit: Pick<BsScheduler, 'move' | 'goToToday' | 'view' | 'fullscreen'>;
  title: string;
}

/** In place of the toolbar. */
@Directive({ selector: 'ng-template[bsSchedulerToolbar]' })
export class BsSchedulerToolbarTemplate {
  readonly template = inject<TemplateRef<BsSchedulerToolbarContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _: BsSchedulerToolbarTemplate,
    context: unknown,
  ): context is BsSchedulerToolbarContext {
    return true;
  }
}

let lastId = 0;

/** Events in a month, a week or a day, in any of the four calendars. */
@Component({
  selector: 'bs-scheduler',
  exportAs: 'bsScheduler',
  imports: [BsContextMenu, BsPopover, NgTemplateOutlet],
  templateUrl: './scheduler.html',
  styleUrl: './scheduler.css',
  host: { role: 'group', '[class.fullscreen]': 'fullscreen()' },
})
export class BsScheduler<T = unknown, D = unknown> {
  readonly events = input<readonly BsSchedulerEvent<T>[]>([]);
  readonly view = model<BsSchedulerView>('month');
  /** A day in what is shown, as `BsDateAdapter` stores it. Default: today. */
  readonly date = model<D | null>(null);
  readonly views = input<readonly BsSchedulerView[]>(['month', 'week', 'day']);
  /** The columns of the day view. Events of no column are not in it. */
  readonly resources = input<readonly BsSchedulerResource[]>([]);

  readonly calendar = input<BsCalendarInput>();
  readonly locale = input<string>();
  /** 1 = Monday … 7 = Sunday. */
  readonly firstDayOfWeek = input(undefined, { transform: optionalNumber });
  /** Shows a small second number for each day. */
  readonly secondaryCalendar = input<BsCalendarInput>();
  readonly secondaryLocale = input<string>();

  /** Whether events can be moved and resized. */
  readonly editable = input(true, { transform: booleanAttribute });
  /** Whether a drag over empty places chooses them. */
  readonly selectable = input(true, { transform: booleanAttribute });
  /** The length of an empty place. */
  readonly slotMinutes = input(30, { transform: numberAttribute });
  /** The steps in which events move. */
  readonly snapMinutes = input(15, { transform: numberAttribute });
  readonly startHour = input(0, { transform: numberAttribute });
  readonly endHour = input(24, { transform: numberAttribute });
  /** The first hour in sight. */
  readonly scrollHour = input(8, { transform: numberAttribute });
  /** The rows of events in a day of the month. The others are behind a button. */
  readonly maxEvents = input(3, { transform: numberAttribute });

  /** Whether it covers the window. */
  readonly fullscreen = model(false);
  readonly showFullscreen = input(false, { transform: booleanAttribute });

  /** Classes for events, or a function that says them for each. */
  readonly itemClass = input<string | ((event: BsSchedulerEvent<T>) => string)>();
  /** A menu after a right click or a long press on an event. */
  readonly eventMenu = input<BsContextMenuContent<BsSchedulerEvent<T>> | null>();
  /** The same for empty places. */
  readonly slotMenu = input<BsContextMenuContent<BsSchedulerSlot> | null>();

  readonly eventClick = output<BsSchedulerClick<T>>();
  readonly eventDoubleClick = output<BsSchedulerClick<T>>();
  readonly slotClick = output<BsSchedulerSlot>();
  readonly slotDoubleClick = output<BsSchedulerSlot>();
  /** Several places, by a drag or with Shift and the arrow keys. */
  readonly rangeSelect = output<BsSchedulerSlot>();
  readonly eventDrop = output<BsSchedulerChange<T>>();
  readonly eventResize = output<BsSchedulerChange<T>>();
  /** A `[bsSchedulerItem]` was let go here. */
  readonly externalDrop = output<BsSchedulerExternalDrop>();
  /** What is shown, at first and whenever that changes. */
  readonly rangeChange = output<BsSchedulerRange>();

  private readonly config = ɵinjectBsConfig();
  private readonly dates = this.config.datepicker ?? {};
  protected readonly labels = { ...DEFAULT_LABELS, ...this.config.scheduler?.labels };
  private readonly adapter = inject<BsDateAdapter<D>>(BsDateAdapter);
  private readonly i18n = inject(BsDatepickerI18n);
  private readonly appLocale = ɵinjectLocale();
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly stack = inject(BsOverlayStackService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly scroller = viewChild<ElementRef<HTMLElement>>('scroller');
  private readonly eventDirective =
    contentChild<BsSchedulerEventTemplate<T>>(BsSchedulerEventTemplate);
  private readonly dayDirective = contentChild(BsSchedulerDayTemplate);
  private readonly slotDirective = contentChild(BsSchedulerSlotTemplate);
  private readonly toolbarDirective = contentChild(BsSchedulerToolbarTemplate);
  protected readonly eventContent = computed(() => this.eventDirective()?.template);
  protected readonly dayContent = computed(() => this.dayDirective()?.template);
  protected readonly slotContent = computed(() => this.slotDirective()?.template);
  protected readonly uid = `bs-scheduler-${++lastId}-`;
  protected readonly toolbar = computed(() => this.toolbarDirective()?.template);

  protected readonly steps = [
    { by: -1, label: this.labels.previous, path: 'm10 3-5 5 5 5' },
    { by: 1, label: this.labels.next, path: 'm6 3 5 5-5 5' },
  ];

  private readonly ctx = computed<BsI18nContext>(() => ({
    calendar: ɵresolveCalendar(
      this.calendar() ?? this.dates.calendar ?? (BsCalendarGregorian as BsCalendarInput),
    ),
    locale: ɵwithNumerals(
      this.locale() ?? this.dates.locale ?? this.appLocale,
      this.dates.numerals,
    ),
  }));
  private readonly second = computed<BsI18nContext | null>(() => {
    const calendar = this.secondaryCalendar() ?? this.dates.secondaryCalendar;
    if (!calendar) return null;
    const locale = this.secondaryLocale() ?? this.dates.secondaryLocale ?? 'en';
    return { calendar: ɵresolveCalendar(calendar), locale };
  });
  private readonly clock = computed(
    () =>
      new Intl.DateTimeFormat(this.ctx().locale, {
        hour: 'numeric',
        minute: '2-digit',
        timeZone: 'UTC',
      }),
  );
  private readonly weekStart = computed(
    () =>
      this.firstDayOfWeek() ?? this.dates.firstDayOfWeek ?? this.ctx().calendar.getFirstDayOfWeek(),
  );

  private readonly time = ɵinjectClock();
  protected readonly today = computed(() => dayOf(toStamp(this.time.today())));
  private readonly shownDay = computed(() => this.adapter.fromModel(this.date()) ?? this.today());
  private readonly shownDate = computed(() => this.ctx().calendar.fromJulianDay(this.shownDay()));

  private readonly monthGrid = computed(() => {
    const { year, month } = this.shownDate();
    return ɵbuildMonth(this.ctx().calendar, year, month, this.weekStart());
  });
  protected readonly weekdays = computed(() => {
    const width = (name: 'short' | 'long', weekday: number) =>
      this.i18n.getWeekdayLabel(weekday, name, this.ctx());
    return this.monthGrid().weekdays.map((weekday) => ({
      short: width('short', weekday),
      long: width('long', weekday),
    }));
  });
  private readonly shownColumns = computed<BsSchedulerColumn[]>(() => {
    const jdn = this.shownDay();
    if (this.view() === 'week') {
      const first = jdn - (((jdn % 7) + 8 - this.weekStart()) % 7);
      return Array.from({ length: 7 }, (_, i) => ({ jdn: first + i }));
    }
    const resources = this.resources();
    return resources.length ? resources.map(({ id }) => ({ jdn, resourceId: id })) : [{ jdn }];
  });
  protected readonly columns = computed(() =>
    this.shownColumns().map((column) => {
      const resource = this.resources().find(({ id }) => id === column.resourceId);
      const day = this.ctx().calendar.fromJulianDay(column.jdn);
      const width = this.view() === 'week' ? 'short' : 'long';
      const name = this.i18n.getWeekdayLabel((column.jdn % 7) + 1, width, this.ctx());
      return {
        ...column,
        name: resource && this.view() === 'day' ? resource.title : name,
        label: this.writeDay(column.jdn),
        heading: this.writeDates(column.jdn),
        text: this.i18n.getDayNumerals(day, this.ctx()),
        secondary: this.writeSecond(column.jdn),
      };
    }),
  );

  /** What is on the screen, as Julian Day Numbers. The end is the day after. */
  private readonly range = computed(
    () => {
      const days = this.view() === 'month' ? this.monthGrid().weeks.flat() : this.shownColumns();
      return { from: days[0].jdn, to: days[days.length - 1].jdn + 1, view: this.view() };
    },
    { equal: (a, b) => a.from === b.from && a.to === b.to && a.view === b.view },
  );

  protected readonly title = computed(() => {
    const ctx = this.ctx();
    if (this.view() === 'day') return this.writeDay(this.shownDay());
    const { from, to } = this.range();
    const [first, last] =
      this.view() === 'month'
        ? [this.shownDate(), this.shownDate()]
        : [ctx.calendar.fromJulianDay(from), ctx.calendar.fromJulianDay(to - 1)];
    const year = (date: BsDateStruct) => this.i18n.getYearNumerals(date.year, ctx);
    if (first.month === last.month) {
      return `${this.i18n.getMonthFullName(first.month, first.year, ctx)} ${year(first)}`;
    }
    const month = (date: BsDateStruct) => this.i18n.getMonthShortName(date.month, date.year, ctx);
    const start = first.year === last.year ? month(first) : `${month(first)} ${year(first)}`;
    return `${start} – ${month(last)} ${year(last)}`;
  });

  /** Where events were moved to, until the app has done the same. */
  private readonly moved = linkedSignal<
    readonly BsSchedulerEvent<T>[],
    ReadonlyMap<BsSchedulerId, Place>
  >({ source: this.events, computation: () => new Map() });
  /** The event that is being dragged. */
  protected readonly draft = signal<Place | null>(null);
  private readonly placed = computed<BsSchedulerPlaced<T>[]>(() => {
    const [moved, draft] = [this.moved(), this.draft()];
    return this.events().map((event) => {
      const place = draft?.id === event.id ? draft : moved.get(event.id);
      if (place) return { ...place, event };
      let [start, end] = [toStamp(event.start), toStamp(event.end)];
      if (event.allDay) {
        start = dayOf(start) * DAY;
        end = Math.max(Math.ceil(end / DAY) * DAY, start + DAY);
      }
      return { event, start, end: Math.max(end, start + 1), resourceId: event.resourceId };
    });
  });

  protected readonly weeks = computed(() => {
    const { month } = this.shownDate();
    const max = this.maxEvents();
    return this.monthGrid().weeks.map((week) => {
      const bars = layBars(this.placed(), week);
      const rows = week.map((_, i) => bars.filter(({ from, to }) => from <= i && to >= i));
      // One row less where the button needs it.
      const isFull = rows.map((row) => row.some((bar) => bar.row >= max));
      const isShown = ({ row, from, to }: Bar<T>) =>
        row < max - 1 || (row < max && !isFull.slice(from, to + 1).includes(true));
      return {
        cells: week.map(({ jdn, date }, i) => ({
          jdn,
          date: toDate(jdn * DAY),
          isOutside: date.month !== month,
          text: this.i18n.getDayNumerals(date, this.ctx()),
          secondary: this.writeSecond(jdn),
          label: [this.writeDates(jdn), ...rows[i].map(({ item }) => item.event.title)].join(', '),
        })),
        bars: bars.filter(isShown).map((bar) => this.styleBar(bar)),
        more: week.flatMap(({ jdn }, i) => {
          const hidden = rows[i].filter((bar) => !isShown(bar)).length;
          if (!hidden) return [];
          const text = this.labels.more(ɵformatNumber(hidden, this.ctx().locale));
          const items = rows[i].map(({ item }) => item).sort((a, b) => a.start - b.start);
          return [{ jdn, text, items, area: `${max} / ${i + 1}`, label: this.writeDay(jdn) }];
        }),
      };
    });
  });

  protected readonly allDayBars = computed(() =>
    layBars(this.placed().filter(isBar), this.shownColumns()).map((bar) => this.styleBar(bar)),
  );
  protected readonly blocks = computed(() => {
    const items = this.placed().filter((item) => !isBar(item));
    const blocks = layBlocks(items, this.shownColumns(), this.first(), this.last());
    // Not by the day: an element that is dragged to another one has to stay the same.
    const seen = new Map<BsSchedulerId, number>();
    return blocks.map((block) => {
      const { id } = block.item.event;
      const part = seen.get(id) ?? 0;
      seen.set(id, part + 1);
      const { column, lane, lanes, top, bottom } = block;
      return {
        ...block,
        kind: 'block',
        key: `${id} ${part}`,
        style: this.styleBox(column + lane / lanes, 1 / lanes, top, bottom),
      };
    });
  });

  private readonly first = computed(() => this.startHour() * 60);
  private readonly last = computed(() => this.endHour() * 60);
  protected readonly slotCount = computed(() => (this.last() - this.first()) / this.slotMinutes());
  protected readonly slots = computed(() => {
    const size = this.slotMinutes();
    const part = 1 / this.slotCount();
    return this.shownColumns().flatMap(({ jdn, resourceId }, column) =>
      Array.from({ length: this.slotCount() }, (_, i) => {
        const start = jdn * DAY + this.first() + i * size;
        return {
          key: `${column} ${start}`,
          slot: toSlot({ start, end: start + size, allDay: false, resourceId }),
          style: this.styleBox(column, 1, i * part, (i + 1) * part),
        };
      }),
    );
  });
  protected readonly hours = computed(() => {
    const count = this.endHour() - this.startHour();
    return Array.from({ length: count - 1 }, (_, i) => ({
      top: ((i + 1) / count) * 100,
      text: this.writeTime(this.first() + (i + 1) * 60),
    }));
  });
  protected readonly nowStyle = computed(() => {
    const time = this.time.now();
    if (!time) return null;
    const now = toStamp(time);
    const columns = this.shownColumns();
    const index = columns.findIndex(({ jdn }) => jdn === dayOf(now));
    const at = (minuteOf(now) - this.first()) / (this.last() - this.first());
    if (index < 0 || at < 0 || at > 1) return null;
    // Across all resources of today.
    const count = columns.filter(({ jdn }) => jdn === dayOf(now)).length;
    return this.styleBox(index, count, at, at);
  });

  /** The empty places that are chosen. */
  private readonly chosen = linkedSignal<unknown, Span | null>({
    source: this.range,
    computation: () => null,
  });
  protected readonly chosenParts = computed(() => {
    const chosen = this.chosen();
    if (!chosen || chosen.allDay || this.view() === 'month') return [];
    const event = { id: '', title: '', start: new Date(0), end: new Date(0) };
    return layBlocks([{ event, ...chosen }], this.shownColumns(), this.first(), this.last()).map(
      ({ column, top, bottom }) => this.styleBox(column, 1, top, bottom),
    );
  });

  /** The place that the arrow keys move. */
  protected readonly cursor = linkedSignal<{ from: number; to: number }, Cursor>({
    source: this.range,
    computation: ({ from, to }, previous) =>
      untracked(() => {
        const old = previous?.value;
        if (old && old.jdn >= from && old.jdn < to) return old;
        const minute = old?.minute ?? Math.max(this.first(), this.scrollHour() * 60);
        const isShown = this.shownDay() >= from && this.shownDay() < to;
        return { jdn: isShown ? this.shownDay() : from, minute, column: 0 };
      }),
  });
  protected readonly cursorDay = computed(() => this.cursor().jdn);
  private readonly cursorColumn = computed(() => {
    const { jdn, column } = this.cursor();
    if (this.view() !== 'week') return Math.min(column, this.shownColumns().length - 1);
    return jdn - this.shownColumns()[0].jdn;
  });
  protected readonly cursorStyle = computed(() => {
    const at = (minute: number) => (minute - this.first()) / (this.last() - this.first());
    const { minute } = this.cursor();
    return this.styleBox(this.cursorColumn(), 1, at(minute), at(minute + this.slotMinutes()));
  });
  protected readonly cursorLabel = computed(() => {
    const column = this.columns()[this.cursorColumn()];
    const day = column.resourceId === undefined ? '' : `${column.name}, `;
    return `${day}${column.label}, ${this.writeTime(this.cursor().minute)}`;
  });
  /** Where a choice with the Shift key began. */
  private anchor: Span | null = null;

  protected readonly announcement = signal('');
  private stopDrag = () => {};

  constructor() {
    const destroyRef = inject(DestroyRef);
    ɵdropTargets.set(this.host, {
      preview: (point, item) => this.chosen.set(point && this.spanForItem(point, item)),
      receive: (point, item) => {
        const span = this.spanForItem(point, item);
        if (span) this.externalDrop.emit({ ...toSlot(span), item });
      },
    });
    destroyRef.onDestroy(() => this.stopDrag());
    effect(() => {
      const { from, to, view } = this.range();
      untracked(() =>
        this.rangeChange.emit({ start: toDate(from * DAY), end: toDate(to * DAY), view }),
      );
    });
    afterRenderEffect(() => {
      const scroller = this.scroller()?.nativeElement;
      if (!scroller) return;
      const part = (this.scrollHour() * 60 - this.first()) / (this.last() - this.first());
      const hours = scroller.querySelector('.hours')!;
      scroller.scrollTop = part * hours.clientHeight;
    });
    afterRenderEffect((onCleanup) => {
      if (!this.fullscreen()) return;
      const unlock = ɵlockScroll(this.document);
      const leave = untracked(() =>
        this.stack.add({ element: this.host, dismiss: () => this.fullscreen.set(false) }),
      );
      onCleanup(() => {
        unlock();
        leave();
      });
    });
  }

  /** Goes some months, weeks or days on, or back. */
  move(by: number): void {
    const view = this.view();
    const { calendar } = this.ctx();
    const next =
      view === 'month'
        ? calendar.toJulianDay(calendar.getNext(this.shownDate(), 'm', by))
        : this.shownDay() + by * (view === 'week' ? 7 : 1);
    this.show(next);
  }

  goToToday(): void {
    this.show(this.today());
  }

  protected openDay(jdn: number): void {
    this.show(jdn);
    this.view.set('day');
  }

  private show(jdn: number): void {
    this.date.set(this.adapter.toModel(jdn));
  }

  // ---- Texts ----

  /** The day in both calendars. */
  private writeDates(jdn: number): string {
    const second = this.second();
    return [this.writeDay(jdn), ...(second ? [this.writeDay(jdn, second)] : [])].join(', ');
  }

  private writeDay(jdn: number, ctx = this.ctx()): string {
    const date = ctx.calendar.fromJulianDay(jdn);
    return [
      this.i18n.getWeekdayLabel((jdn % 7) + 1, 'long', ctx),
      this.i18n.getDayNumerals(date, ctx),
      this.i18n.getMonthFullName(date.month, date.year, ctx),
      this.i18n.getYearNumerals(date.year, ctx),
    ].join(' ');
  }

  private writeSecond(jdn: number): string {
    const ctx = this.second();
    return ctx ? this.i18n.getDayNumerals(ctx.calendar.fromJulianDay(jdn), ctx) : '';
  }

  private writeTime(minute: number): string {
    return this.clock().format(minute * 60_000);
  }

  protected timeOf(item: BsSchedulerPlaced<T>): string {
    if (item.event.allDay) return '';
    const start = this.writeTime(minuteOf(item.start));
    if (this.view() === 'month') return start;
    return `${start} – ${this.writeTime(minuteOf(item.end))}`;
  }

  /** When it is, for screen readers. */
  private when({ event, start, end }: BsSchedulerPlaced<T>): string {
    const days = [this.writeDay(dayOf(start)), this.writeDay(lastDayOf(end))];
    const [from, to] = [minuteOf(start), minuteOf(end)].map((minute) => this.writeTime(minute));
    if (event.allDay) return days[0] === days[1] ? days[0] : days.join(' – ');
    return days[0] === days[1]
      ? `${days[0]}, ${from} – ${to}`
      : `${days[0]}, ${from} – ${days[1]}, ${to}`;
  }

  protected labelOf(item: BsSchedulerPlaced<T>): string {
    const { title, category } = item.event;
    return [title, category, this.when(item)].filter(Boolean).join(', ');
  }

  protected classOf(event: BsSchedulerEvent<T>): string {
    const own = this.itemClass() ?? this.config.scheduler?.itemClass ?? '';
    return typeof own === 'function' ? own(event) : own;
  }

  protected colorOf({ color = 'primary' }: BsSchedulerEvent<T>): string {
    return THEMES.includes(color) ? `var(--bs-${color}-bg)` : color;
  }

  // ---- Styles ----

  private styleBox(column: number, width: number, top: number, bottom: number): string {
    const count = this.shownColumns().length;
    return (
      `inset-inline-start: ${(column / count) * 100}%; inline-size: ${(width / count) * 100}%; ` +
      `inset-block-start: ${top * 100}%; block-size: ${(bottom - top) * 100}%`
    );
  }

  private styleBar(bar: Bar<T>) {
    const { item, row, from, to } = bar;
    const style = `grid-area: ${row + 1} / ${from + 1} / auto / ${to + 2}`;
    return { ...bar, key: item.event.id, style, kind: isBar(item) ? 'bar' : 'dot' };
  }

  protected isChosen(jdn: number, resourceId?: BsSchedulerId): boolean {
    const chosen = this.chosen();
    return (
      !!chosen?.allDay &&
      dayOf(chosen.start) <= jdn &&
      lastDayOf(chosen.end) >= jdn &&
      chosen.resourceId === resourceId
    );
  }

  // ---- Where the pointer is ----

  /** The day, or the column of hours, at a point or the nearest to it. */
  private cellAt({ clientX, clientY }: BsContextMenuPoint, isHours: boolean) {
    const selector = isHours ? '[data-hours]' : '[data-day]:not([data-hours])';
    let best: HTMLElement | null = null;
    let least = Infinity;
    for (const cell of this.host.querySelectorAll<HTMLElement>(selector)) {
      const { left, right, top, bottom } = cell.getBoundingClientRect();
      const x = Math.max(left - clientX, 0, clientX - right);
      const y = Math.max(top - clientY, 0, clientY - bottom);
      const distance = Math.hypot(x, y);
      if (distance < least) [best, least] = [cell, distance];
    }
    if (!best) return null;
    const { top, height } = best.getBoundingClientRect();
    const part = Math.max(0, Math.min((clientY - top) / height, 1));
    const jdn = Number(best.dataset['day']);
    const { resourceId } = this.shownColumns()[Number(best.dataset['column'] ?? 0)] ?? {};
    const minute = isHours ? this.first() + part * (this.last() - this.first()) : 0;
    return { jdn, resourceId, stamp: jdn * DAY + minute };
  }

  private spanAt(point: BsContextMenuPoint, isHours: boolean): Span | null {
    const cell = this.cellAt(point, isHours);
    if (!cell) return null;
    const { jdn, resourceId, stamp } = cell;
    if (!isHours) {
      return { start: jdn * DAY, end: (jdn + 1) * DAY, allDay: true, resourceId };
    }
    const size = this.slotMinutes();
    const first = jdn * DAY + this.first();
    const index = Math.min(Math.floor((stamp - first) / size), this.slotCount() - 1);
    const start = first + index * size;
    return { start, end: start + size, allDay: false, resourceId };
  }

  private isOverHours({ clientX, clientY, target }: BsContextMenuPoint): boolean {
    const element =
      target instanceof Element && target.closest('.view')
        ? target
        : this.document.elementFromPoint(clientX, clientY);
    return !!element?.closest('.hours');
  }

  private spanForItem(
    { clientX, clientY }: PointerEvent,
    { minutes = 60 }: BsSchedulerExternalItem,
  ): Span | null {
    const isHours = this.isOverHours({ clientX, clientY, target: null });
    const span = this.spanAt({ clientX, clientY, target: null }, isHours);
    return span && !span.allDay ? { ...span, end: span.start + minutes } : span;
  }

  /** For the menu of empty places. Not only for the mouse: the menu key sends a point, too. */
  protected readonly slotAtPoint = (point: BsContextMenuPoint): BsSchedulerSlot =>
    toSlot(this.spanAt(point, this.isOverHours(point))!);

  // ---- Empty places ----

  protected onSlotClick(event: MouseEvent, isDouble: boolean): void {
    if (!isEmpty(event)) return;
    const span = this.spanAt(event, this.isOverHours(event));
    if (!span) return;
    this.chosen.set(null);
    this.moveCursor(span);
    (isDouble ? this.slotDoubleClick : this.slotClick).emit(toSlot(span));
  }

  protected onSlotPress(down: PointerEvent): void {
    // A finger scrolls.
    if (down.button !== 0 || down.pointerType === 'touch' || !this.selectable()) return;
    if (!isEmpty(down)) return;
    const isHours = this.isOverHours(down);
    const from = this.spanAt(down, isHours);
    if (!from) return;
    this.stopDrag = ɵtrackDrag(down, {
      onMove: (event) => {
        if (isHours) this.scrollAtEdge(event);
        const to = this.spanAt(event, isHours);
        if (to) this.chosen.set(join(from, to));
      },
      onEnd: (isDone) => {
        const chosen = this.chosen();
        if (isDone && chosen) this.rangeSelect.emit(toSlot(chosen));
        else this.chosen.set(null);
      },
    });
  }

  private moveCursor({ start, resourceId }: Span): void {
    const column = this.shownColumns().findIndex((it) => it.resourceId === resourceId);
    const minute = this.view() === 'month' ? this.cursor().minute : minuteOf(start);
    this.cursor.set({ jdn: dayOf(start), minute, column: Math.max(0, column) });
  }

  private cursorSpan(): Span {
    const { jdn, minute } = this.cursor();
    if (this.view() === 'month') return { start: jdn * DAY, end: (jdn + 1) * DAY, allDay: true };
    const start = jdn * DAY + minute;
    const { resourceId } = this.shownColumns()[this.cursorColumn()];
    return { start, end: start + this.slotMinutes(), allDay: false, resourceId };
  }

  protected onSlotKey(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      const chosen = this.chosen();
      if (chosen) this.rangeSelect.emit(toSlot(chosen));
      else this.slotClick.emit(toSlot(this.cursorSpan()));
      return;
    }
    const isMonth = this.view() === 'month';
    const way = this.wayOf(event.key);
    let { jdn, minute, column } = this.cursor();
    if (way) {
      const [x, y] = way;
      if (isMonth) jdn += x + 7 * y;
      else {
        minute += y * this.slotMinutes();
        if (minute < this.first() || minute + this.slotMinutes() > this.last()) return;
        const { length } = this.shownColumns();
        if (this.resources().length && this.view() === 'day') {
          column = Math.max(0, Math.min(this.cursorColumn() + x, length - 1));
        } else jdn += x;
      }
    } else if (event.key === 'PageUp' || event.key === 'PageDown') {
      event.preventDefault();
      this.move(event.key === 'PageUp' ? -1 : 1);
      this.focusAfterwards(() => this.cursorElement());
      return;
    } else return;
    event.preventDefault();
    const before = this.cursorSpan();
    const { from, to } = this.range();
    if (jdn < from || jdn >= to) this.show(jdn);
    this.cursor.set({ jdn, minute, column });
    if (event.shiftKey && this.selectable()) {
      this.anchor ??= before;
      this.chosen.set(join(this.anchor, this.cursorSpan()));
    } else {
      this.anchor = null;
      this.chosen.set(null);
    }
    // The days of a month have names of their own, which are read when they get focus.
    if (!isMonth) this.announcement.set(this.cursorLabel());
    this.focusAfterwards(() => this.cursorElement());
  }

  private cursorElement(): HTMLElement | null {
    return this.host.querySelector('.cursor, .month .cell[tabindex="0"]');
  }

  // ---- Events ----

  protected canMove({ event }: BsSchedulerPlaced<T>): boolean {
    return this.editable() && event.editable !== false;
  }

  protected onEventClick(originalEvent: Event, { event }: BsSchedulerPlaced<T>): void {
    this.eventClick.emit({ event, originalEvent });
  }

  protected onEventDoubleClick(originalEvent: Event, { event }: BsSchedulerPlaced<T>): void {
    this.eventDoubleClick.emit({ event, originalEvent });
  }

  protected onEventPress(down: PointerEvent, item: BsSchedulerPlaced<T>): void {
    const element = down.currentTarget as HTMLElement;
    if (down.button !== 0 || !this.canMove(item) || element.matches('.listed')) return;
    // A finger scrolls, too. It drags what has focus after a tap.
    if (down.pointerType === 'touch' && this.document.activeElement !== element) return;
    const isResize = (down.target as Element).matches('[data-handle]');
    const isHours = this.view() !== 'month' && !isBar(item);
    const from = this.cellAt(down, isHours);
    if (!from) return;
    const { event, start, end, resourceId } = item;
    const step = this.snapMinutes();
    this.stopDrag = ɵtrackDrag(down, {
      onMove: (move) => {
        if (isHours) this.scrollAtEdge(move);
        const to = this.cellAt(move, isHours)!;
        const place: Place = { id: event.id, start, end, resourceId };
        if (isResize) {
          const smallest = isHours ? start + step : start + 1;
          const wish = isHours ? snap(to.stamp, step) : end + (to.jdn - lastDayOf(end)) * DAY;
          // Whole days stay whole.
          place.end = Math.max(wish, event.allDay ? start + DAY : smallest);
        } else {
          let next = isHours
            ? snap(start + to.stamp - from.stamp, step)
            : start + (to.jdn - from.jdn) * DAY;
          // It stays in the column that the pointer is in.
          if (isHours) next = Math.max(next, to.jdn * DAY);
          if (isHours) next = Math.min(next, (to.jdn + 1) * DAY - step);
          place.start = next;
          place.end = next + end - start;
          if (to.resourceId !== undefined) place.resourceId = to.resourceId;
        }
        this.draft.set(place);
      },
      onEnd: (isDone) => {
        const place = this.draft();
        this.draft.set(null);
        if (isDone && place) this.commit(item, place, isResize);
      },
    });
  }

  protected onEventKey(event: KeyboardEvent, item: BsSchedulerPlaced<T>): void {
    if (event.target !== event.currentTarget) return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      this.onEventClick(event, item);
      return;
    }
    const way = this.wayOf(event.key);
    if (!event.altKey || !way || !this.canMove(item)) return;
    // The browser would go back, or open its menu.
    event.preventDefault();
    const [x, y] = way;
    const isMonth = this.view() === 'month';
    const isHours = !isMonth && !isBar(item);
    const { start, end, resourceId } = item;
    const place: Place = { id: item.event.id, start, end, resourceId };
    const by = isHours ? y * this.snapMinutes() + x * DAY : (x + (isMonth ? 7 * y : 0)) * DAY;
    if (event.shiftKey) {
      if (isHours && x) return;
      place.end += by;
      if (place.end < start + (isHours ? this.snapMinutes() : item.event.allDay ? DAY : 1)) return;
    } else {
      const columns = this.shownColumns();
      const at = columns.findIndex((column) => column.resourceId === resourceId);
      if (x && resourceId !== undefined && columns[at]?.resourceId !== undefined) {
        place.resourceId = columns[at + x]?.resourceId ?? resourceId;
      } else {
        place.start += by;
        place.end += by;
      }
    }
    this.commit(item, place, event.shiftKey);
  }

  /** Shows it there, and tells the app. */
  private commit(item: BsSchedulerPlaced<T>, place: Place, isResize: boolean): void {
    const { event, start, end, resourceId } = item;
    const isSame = place.start === start && place.end === end && place.resourceId === resourceId;
    if (isSame) return;
    const events = this.events();
    const before = this.moved().get(event.id);
    const put = (to: Place | undefined) =>
      this.moved.update((moved) => {
        const next = new Map(moved);
        if (to) next.set(event.id, to);
        else next.delete(event.id);
        return next;
      });
    put(place);
    const isFocused = this.host.contains(this.document.activeElement);
    const day = dayOf(place.start);
    const { from, to } = this.range();
    if (lastDayOf(place.end) < from || day >= to) this.show(day);
    this.announcement.set(this.labels.moved(event.title, this.when({ event, ...place })));
    (isResize ? this.eventResize : this.eventDrop).emit({
      event,
      oldStart: toDate(start),
      oldEnd: toDate(end),
      newStart: toDate(place.start),
      newEnd: toDate(place.end),
      oldResourceId: resourceId,
      newResourceId: place.resourceId,
      revert: () => {
        if (this.events() === events && this.moved().get(event.id) === place) put(before);
      },
    });
    if (isFocused) {
      this.focusAfterwards(() =>
        [...this.host.querySelectorAll<HTMLElement>('[data-event]')].find(
          ({ dataset }) => dataset['event'] === String(event.id),
        ),
      );
    }
  }

  /** The columns and rows that an arrow key goes, the right way round in both directions. */
  private wayOf(key: string): readonly [number, number] | null {
    const isRtl = getComputedStyle(this.host).direction === 'rtl';
    if (key === 'ArrowUp') return [0, -1];
    if (key === 'ArrowDown') return [0, 1];
    if (key === 'ArrowLeft') return [isRtl ? 1 : -1, 0];
    if (key === 'ArrowRight') return [isRtl ? -1 : 1, 0];
    return null;
  }

  private focusAfterwards(find: () => HTMLElement | null | undefined): void {
    afterNextRender(
      () => {
        const element = find();
        if (element && element !== this.document.activeElement) element.focus();
        element?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      },
      { injector: this.injector },
    );
  }

  private scrollAtEdge({ clientY }: PointerEvent): void {
    const scroller = this.scroller()?.nativeElement;
    if (!scroller) return;
    const top = scroller.querySelector('.head')!.getBoundingClientRect().bottom;
    const { bottom } = scroller.getBoundingClientRect();
    if (clientY < top + EDGE) scroller.scrollTop -= EDGE / 4;
    else if (clientY > bottom - EDGE) scroller.scrollTop += EDGE / 4;
  }
}

/** Neither on an event nor on a button or in its popover. */
const isEmpty = ({ target }: Event) =>
  !(target as Element).closest('[data-event], button, .popover');

const toSlot = ({ start, end, allDay, resourceId }: Span): BsSchedulerSlot => ({
  start: toDate(start),
  end: toDate(end),
  allDay,
  ...(resourceId === undefined ? {} : { resourceId }),
});

const join = (a: Span, b: Span): Span => ({
  ...a,
  start: Math.min(a.start, b.start),
  end: Math.max(a.end, b.end),
});
