import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  afterRenderEffect,
  ApplicationRef,
  booleanAttribute,
  Component,
  computed,
  contentChild,
  contentChildren,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  isDevMode,
  linkedSignal,
  model,
  numberAttribute,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import {
  ɵinjectLocale,
  ɵBsInnerField,
  BsAppearance,
  injectBsAppearance,
  ɵinjectBsConfig,
  ɵsaveBlob,
  ɵtrackDrag,
  ɵwriteCsv,
} from '@whiteink/ngxb';
import { BsContextMenu, BsContextMenuItem } from '@whiteink/ngxb/context-menu';
import { ɵinjectDateText } from '@whiteink/ngxb/datepicker';
import { BsGrid, BsGridCell, BsGridCellWidget, BsGridRow } from '@whiteink/ngxb/grid';
import {
  BsMenu,
  BsMenuCheck,
  BsMenuRadio,
  BsMenuRadioGroup,
  BsMenuToggle,
} from '@whiteink/ngxb/menu';
import { BsPagination } from '@whiteink/ngxb/pagination';
import { BsSearchInput } from '@whiteink/ngxb/search-input';
import {
  BsColumn,
  BsGridEmpty,
  BsGridError,
  BsGridFilterRef,
  BsGridLoading,
  BsGridToolbar,
  BsGroupHeader,
  BsRowDetail,
} from './column';
import { GridEditor } from './grid-editor';
import { GridField } from './grid-field';
import { GridFilter } from './grid-filter';
import { BsGridDensity, DEFAULT_LABELS } from './labels';
import {
  aggregate,
  BsGridQueryState,
  BsGridSort,
  BsGridViewState,
  filterRows,
  isEmptyFilter,
  QueryColumn,
  sortRows,
  textOf,
} from './query';

/** A cell that may stay in view, by its place in the row. */
@Directive({
  selector: '[bsStick]',
  host: {
    '[style.inset-inline-start]': 'grid.insets().start[bsStick()]',
    '[style.inset-inline-end]': 'grid.insets().end[bsStick()]',
  },
})
export class GridStick {
  readonly bsStick = input.required<number>();
  protected readonly grid = inject<BsDataGrid>(BsDataGrid);
}

/** A table that sorts, filters and pages its rows, and in which the arrow keys move. */
@Component({
  selector: 'bs-data-grid',
  exportAs: 'bsDataGrid',
  imports: [
    ɵBsInnerField,
    BsContextMenu,
    BsGrid,
    BsGridCell,
    BsGridCellWidget,
    BsGridRow,
    BsMenu,
    BsMenuCheck,
    BsMenuRadio,
    BsMenuRadioGroup,
    BsMenuToggle,
    BsPagination,
    BsSearchInput,
    GridEditor,
    GridField,
    GridFilter,
    GridStick,
    NgTemplateOutlet,
  ],
  templateUrl: './data-grid.html',
  styleUrl: './data-grid.css',
  host: {
    // They are for the table inside.
    '[attr.aria-label]': 'null',
    '[attr.aria-labelledby]': 'null',
  },
})
export class BsDataGrid<T = unknown> {
  readonly data = input.required<readonly T[]>();
  /** What a row is known by when it moves or is loaded again. Default is the row itself. */
  readonly rowId = input<(row: T) => unknown>(itself);
  /** `server`: the app loads each page itself, and the grid only tells which. */
  readonly mode = input<'client' | 'server'>('client');
  /** How many rows a server has on all pages. */
  readonly total = input<number>();
  readonly loading = input(false, { transform: booleanAttribute });
  /** Whatever went wrong. The rows give way to a text and a button to try again. */
  readonly error = input<unknown>();
  /** Whether a box chooses each row. */
  readonly selectable = input<false | 'single' | 'multiple'>(false);
  readonly enableSorting = input(true, { transform: booleanAttribute });
  readonly enableHeaderFilters = input(true, { transform: booleanAttribute });
  /** Whether Shift adds a column to those that sort. */
  readonly multiSort = input(true, { transform: booleanAttribute });
  /** Whether it shows one page at a time, with the pages below. */
  readonly paginate = input(true, { transform: booleanAttribute });
  readonly pageSizeOptions = input<readonly number[]>([10, 25, 50, 100]);
  /** A field for the number of a page. */
  readonly goToPage = input(false, { transform: booleanAttribute });
  /** A field that looks in all columns. */
  readonly showSearch = input(false, { transform: booleanAttribute });
  /** A menu that shows and hides columns. */
  readonly showColumns = input(false, { transform: booleanAttribute });
  /** A menu for `density`. */
  readonly showDensity = input(false, { transform: booleanAttribute });
  /** A button that saves the rows as a CSV file. */
  readonly showExport = input(false, { transform: booleanAttribute });
  /** Whether the head stays in view. Give the grid a `height` or `max-height`, too. */
  readonly stickyHeader = input(false, { transform: booleanAttribute });
  /**
   * Whether someone can change the widths: with the pointer, or in the menu of a head, which opens
   * with a right click, a long press or Shift and F10.
   */
  readonly resizable = input(false, { transform: booleanAttribute });
  /** Whether someone can move the columns, in the menu of a head. */
  readonly reorderable = input(false, { transform: booleanAttribute });
  /**
   * Draws only the lines of the page that are near the view, for thousands of them. All get the same
   * height, `--ngxb-data-grid-row-height`, and are cut to one line of text. Without `bsRowDetail`.
   */
  readonly virtualRows = input(false, { transform: booleanAttribute });
  /** What stands under the columns, by field. It counts more than their `aggregate`. */
  readonly totals = input<Readonly<Record<string, unknown>>>();
  /** How long to wait after a letter or digit, in milliseconds. */
  readonly filterDebounce = input(300, { transform: numberAttribute });
  /** Such as `'de-DE'`. */
  readonly locale = input<string>();
  readonly appearance = input<BsAppearance>();
  readonly tableClass = input<string>();
  /** For the `thead`. */
  readonly headerClass = input<string>();
  /** For the `tfoot`. */
  readonly footerClass = input<string>();
  readonly toolbarClass = input<string>();
  /** For all rows, or a function that gives the classes of one. */
  readonly rowClass = input<string | ((row: T) => string)>();
  readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });
  readonly ariaLabelledby = input<string | null>(null, { alias: 'aria-labelledby' });

  /** From 1. */
  readonly page = model(1);
  readonly pageSize = model(10);
  /** The first one counts most. */
  readonly sort = model<readonly BsGridSort[]>([]);
  /** The filter of each field that has one. */
  readonly filters = model<Readonly<Record<string, unknown>>>({});
  readonly globalSearch = model('');
  /** The field whose values make groups, with the totals of each. Not in server mode. */
  readonly groupBy = model<string | null>(null);

  /** The ids of the chosen rows, also of those on other pages. */
  readonly selection = model<readonly unknown[]>([]);
  /** The ids of the rows whose details are open. */
  readonly expanded = model<readonly unknown[]>([]);
  readonly density = model<BsGridDensity>('comfortable');
  /**
   * Sort, filters, page size, density, and which columns there are, how wide and in which order.
   * Keep it, and set it again to bring everything back. What it leaves out stays as it is.
   */
  readonly view = model<Partial<BsGridViewState>>();

  /** Something about the rows to show has changed. Once for all that changes together.
   * From a server, it also asks for the first rows.
   */
  readonly queryChange = output<BsGridQueryState>();
  /** Someone has written another value into a cell that is `editable`. */
  readonly cellEdit = output<BsCellEdit<T>>();
  /** Someone wants to load again after an error. */
  readonly retry = output();

  protected readonly densities = ['compact', 'comfortable', 'spacious'] as const;
  protected readonly uid = `bs-data-grid-${++lastId}-`;
  protected readonly columns = contentChildren<BsColumn<T>>(BsColumn);
  protected readonly toolbar = contentChild(BsGridToolbar);
  protected readonly emptySlot = contentChild(BsGridEmpty);
  protected readonly loadingSlot = contentChild(BsGridLoading);
  protected readonly errorSlot = contentChild(BsGridError);
  protected readonly groupSlot = contentChild<BsGroupHeader<T>>(BsGroupHeader);
  private readonly detailSlot = contentChild<BsRowDetail<T>>(BsRowDetail);
  protected readonly detail = computed(() => (this.virtualRows() ? undefined : this.detailSlot()));
  private readonly table = viewChild.required<ElementRef<HTMLTableElement>>('table');

  protected readonly config = ɵinjectBsConfig().grid ?? {};
  protected readonly look = injectBsAppearance(this.appearance, 'grid');
  protected readonly labels = { ...DEFAULT_LABELS, ...this.config.labels };
  private readonly appLocale = ɵinjectLocale();
  private readonly document = inject(DOCUMENT);
  private readonly dates = ɵinjectDateText();
  protected readonly currentLocale = computed(
    () => this.locale() ?? this.config.locale ?? this.appLocale,
  );
  private readonly format = computed(() => new Intl.NumberFormat(this.currentLocale()));

  /** The fields as someone has put them. */
  private readonly order = signal<readonly string[]>([]);
  protected readonly ordered = computed(() => {
    const order = this.order();
    const known = order.flatMap((field) => this.columns().filter((one) => one.field() === field));
    return [...known, ...this.columns().filter((column) => !order.includes(column.field()))];
  });
  /** With those that are not there: they may come later, or again. */
  private readonly fields = computed(() => {
    const order = this.order();
    const others = this.columns().map((column) => column.field());
    return [...order, ...others.filter((field) => !order.includes(field))];
  });
  /** What a view says of columns that are not there. */
  private readonly absent = signal<Pick<BsGridViewState, 'hidden' | 'widths'>>({
    hidden: [],
    widths: {},
  });
  protected readonly shown = computed(() => this.ordered().filter((column) => !column.hidden()));
  protected readonly hasFilters = computed(
    () => this.enableHeaderFilters() && this.shown().some((column) => column.filterable()),
  );
  protected readonly orders = computed(() => {
    const entries = this.sort().map(({ field, direction }, index) => [
      field,
      { place: index + 1, name: direction === 'asc' ? 'ascending' : 'descending' } as const,
    ]);
    return Object.fromEntries(entries) as Partial<Record<string, SortOrder>>;
  });

  private readonly queryColumns = computed(() =>
    this.columns().map((column): QueryColumn<T> => ({
      field: column.field(),
      type: column.type(),
      read: (row) => column.read(row),
      options: column.filterOptions(),
      text: (row) => (column.hidden() ? '' : this.text(column, row)),
      compare: column.compare(),
    })),
  );
  private readonly tools = computed(() => ({
    locale: this.currentLocale(),
    toDay: this.dates.toDay,
  }));
  private readonly isServer = computed(() => this.mode() === 'server');
  private readonly filtered = computed(() => {
    if (this.isServer()) return this.data();
    const query = { filters: this.filters(), globalSearch: this.globalSearch() };
    return filterRows(this.data(), this.queryColumns(), query, this.tools());
  });
  /** All rows that pass the filters, in order. */
  private readonly sorted = computed(() => {
    if (this.isServer()) return this.data();
    const field = this.groupColumn()?.field();
    // The groups are in the order of their column, and what else is sorted is so inside them.
    const own = this.sort().find((one) => one.field === field);
    const others = this.sort().filter((one) => one !== own);
    const sort = field ? [own ?? { field, direction: 'asc' as const }, ...others] : this.sort();
    return sortRows(this.filtered(), this.queryColumns(), sort, this.tools());
  });
  private readonly groupColumn = computed(() =>
    this.isServer() ? undefined : this.columns().find((one) => one.field() === this.groupBy()),
  );
  private readonly groups = computed(() => {
    const column = this.groupColumn();
    if (!column) return null;
    const byText = new Map<string, T[]>();
    for (const row of this.sorted()) {
      const text = this.text(column, row);
      const rows = byText.get(text);
      if (rows) rows.push(row);
      else byText.set(text, [row]);
    }
    return [...byText].map(([key, rows]): RowGroup<T> => ({
      key,
      rows,
      header: column.header(),
      value: column.read(rows[0]),
      text: key || this.labels.noGroup,
      sums: this.sumsOf(rows),
    }));
  });
  /** The keys of the groups that someone has closed. */
  protected readonly closed = linkedSignal<string | null, ReadonlySet<string>>({
    source: this.groupBy,
    computation: () => new Set(),
  });
  protected readonly hasClosed = computed(
    () => !!this.groups()?.some(({ key }) => this.closed().has(key)),
  );
  /** What the pages count: rows, and the heads of closed groups. */
  private readonly lines = computed(() =>
    this.groups()?.flatMap((group): { group: RowGroup<T>; row?: T }[] =>
      this.closed().has(group.key) ? [{ group }] : group.rows.map((row) => ({ group, row })),
    ),
  );
  protected readonly count = computed(
    () => (this.isServer() ? this.total() : undefined) ?? (this.lines() ?? this.sorted()).length,
  );
  /** The page may be one that is no longer there. */
  protected readonly currentPage = computed(() => {
    // Before the first rows come, a server's number of pages is not known.
    if (this.isServer() && (this.loading() || !this.total())) return Math.max(1, this.page());
    const last = Math.max(1, Math.ceil(this.count() / this.pageSize()));
    return Math.min(Math.max(1, this.page()), last);
  });
  private onPage<L>(lines: readonly L[]): readonly L[] {
    if (!this.paginate() || this.isServer()) return lines;
    const end = this.currentPage() * this.pageSize();
    return lines.slice(end - this.pageSize(), end);
  }

  /** What stands on this page: a part for each group, or one for all rows. */
  protected readonly sections = computed(() => {
    const lines = this.lines();
    if (!lines) return [{ group: null, start: 0, rows: this.onPage(this.sorted()) }];
    const sections: { group: RowGroup<T>; start: number; rows: T[] }[] = [];
    this.onPage(lines).forEach((line, start) => {
      if (sections.at(-1)?.group !== line.group) {
        sections.push({ group: line.group, start, rows: [] });
      }
      if ('row' in line) sections.at(-1)!.rows.push(line.row!);
    });
    return sections;
  });
  protected readonly rows = computed(() => this.sections().flatMap(({ rows }) => rows));

  /** How many lines this page has: rows and heads of groups. */
  protected readonly lineCount = computed(() =>
    this.sections().reduce((sum, { group, rows }) => sum + rows.length + (group ? 1 : 0), 0),
  );
  /** The lines near the view, before anything is measured. */
  private readonly near = signal({ from: 0, to: FIRST_LINES });
  private readonly isPrinting = signal(false);
  /** The line that had the focus last. It stays, so that Tab comes back to it. */
  private readonly focused = signal<LinePlace | null>(null);
  /** Lines that are drawn wherever the view is: for the arrow keys also those beside the focus. */
  private readonly kept = computed(() => {
    const focused = this.focused();
    const line = focused ? this.lineOf(focused) : -1;
    const edited = this.editors().map(({ id }) => this.lineOf({ id }));
    return new Set([
      0,
      this.lineCount() - 1,
      ...edited,
      ...(line < 0 ? [] : [line - 1, line, line + 1]),
    ]);
  });

  /** The sections with the lines to draw, and how many are left out before each. */
  protected readonly drawn = computed(() => {
    const isAll = !this.virtualRows() || this.isPrinting();
    const { from, to } = this.near();
    const kept = isAll ? null : this.kept();
    let line = -1;
    let last = -1;
    const next = () => {
      line++;
      if (kept && (line < from || line >= to) && !kept.has(line)) return null;
      const gap = line - last - 1;
      last = line;
      return { line, gap };
    };
    const sections = this.sections().map(({ group, start, rows }) => ({
      group,
      head: group && next(),
      rows: rows.flatMap((row, index) => {
        const place = next();
        return place ? [{ ...place, row, index: start + index }] : [];
      }),
    }));
    return kept ? sections.filter(({ head, rows }) => head || rows.length) : sections;
  });

  protected readonly headRows = computed(() => (this.hasFilters() ? 2 : 1));
  protected readonly rowCount = computed(() =>
    this.virtualRows() ? this.headRows() + this.lineCount() + (this.hasTotals() ? 1 : 0) : null,
  );
  /** Which row of the table a line is, from 1. Only needed while not all are there. */
  protected numberInTable(line: number): number | undefined {
    return this.virtualRows() ? this.headRows() + line + 1 : undefined;
  }
  /** Columns that share the room must not vanish on a phone. */
  protected readonly leastWidth = computed(() => {
    if (!this.virtualRows()) return null;
    const widths = this.shown().map((column) => {
      // As wide as a filter wants to be.
      const least = this.hasFilters() && column.filterable() ? LEAST_WIDTH + 32 : LEAST_WIDTH;
      return this.widthOf(column) ?? `${Math.max(column.minWidth(), least)}px`;
    });
    return `calc(${[...this.before().map(() => '2.25rem'), ...widths].join(' + ')})`;
  });

  /** What stands in place of the rows. */
  protected readonly state = computed(() => {
    const isFilled = this.rows().length || this.hasClosed();
    if (this.loading()) return isFilled ? null : 'loading';
    if (this.error() != null) return 'error';
    return isFilled ? null : 'empty';
  });
  protected readonly skeletons = computed(() =>
    this.state() === 'loading' && !this.loadingSlot()
      ? Array.from({ length: this.pageSize() })
      : [],
  );
  /** How many cells a row has. */
  protected readonly width = computed(
    () => this.shown().length + (this.selectable() ? 1 : 0) + (this.detail() ? 1 : 0),
  );
  protected readonly chosen = computed(() => new Set(this.selection()));
  protected readonly open = computed(() => new Set(this.expanded()));
  protected readonly chosenHere = computed(
    () => this.rows().filter((row) => this.chosen().has(this.rowId()(row))).length,
  );
  protected readonly retryNow = () => {
    this.retry.emit();
    // The button goes away, and the keyboard would start from the top of the page.
    this.table().nativeElement.querySelector<HTMLElement>('[tabindex="0"]')?.focus();
  };

  /** What stands under each column. */
  protected readonly sums = computed<Readonly<Record<string, unknown>>>(() => {
    const given = this.totals() ?? {};
    if (this.isServer()) return given;
    return { ...this.sumsOf(this.filtered()), ...given };
  });

  private sumsOf(rows: readonly T[]): Readonly<Record<string, unknown>> {
    const { toDay } = this.tools();
    const own = this.shown().flatMap((column) => {
      const kind = column.aggregate();
      if (!kind) return [];
      const read = (row: T) => column.read(row);
      return [[column.field(), aggregate(kind, { type: column.type(), read }, rows, toDay)]];
    });
    return Object.fromEntries(own);
  }
  /** The head of a group goes up to the first column with a total. */
  protected readonly groupSpan = computed(() => {
    const first = this.shown().findIndex((column, index) => index && column.aggregate());
    return first < 0 ? this.width() : this.extra() + first;
  });
  protected readonly hasTotals = computed(
    () => this.state() === null && this.shown().some((column) => this.hasTotal(column)),
  );
  /** The cells before those of the columns. */
  protected readonly before = computed(() => Array.from({ length: this.extra() }));

  /** The widths of all columns while someone drags. */
  private readonly dragged = signal<Readonly<Record<string, string>> | null>(null);
  /** Otherwise the browser would give what one column loses to the others. */
  protected readonly isExact = computed(
    () =>
      this.resizable() && this.shown().every((column) => /px$/.test(this.widthOf(column) ?? '')),
  );
  protected readonly hasMenu = computed(() => this.resizable() || this.reorderable());

  private readonly viewNow = computed<BsGridViewState>(() => {
    const columns = this.ordered();
    const { hidden, widths } = this.absent();
    return {
      sort: this.sort(),
      filters: this.filters(),
      pageSize: this.pageSize(),
      density: this.density(),
      groupBy: this.groupBy(),
      hidden: [...hiddenOf(columns), ...hidden],
      widths: { ...widthsOf(columns), ...widths },
      order: this.fields(),
    };
  });

  /** How many cells stand before those of the columns. */
  protected readonly extra = computed(() => this.width() - this.shown().length);
  /** The side of each cell of a row. What stands before a sticky column stays, too. */
  private readonly sides = computed(() => {
    const sides = this.shown().map((column) => column.sticky());
    const first = sides.includes('start') ? 'start' : null;
    return [...Array.from({ length: this.extra() }, () => first), ...sides];
  });
  protected readonly sizes = signal<{
    head: number;
    foot?: number;
    cells: readonly number[];
    view?: number;
  }>({
    head: 0,
    cells: [],
  });
  /**
   * How far from its side each sticky cell stays, which is where the ones before it end.
   * @internal
   */
  readonly insets = computed(() => {
    const { cells } = this.sizes();
    const sides = this.sides();
    const sum = { start: 0, end: 0 };
    const place = (side: 'start' | 'end') => (index: number) => {
      if (sides[index] !== side) return null;
      const inset = `${sum[side]}px`;
      sum[side] += cells[index] ?? 0;
      return inset;
    };
    const indices = [...sides.keys()];
    const start = indices.map(place('start'));
    const end = indices.reverse().map(place('end')).reverse();
    return { start, end, sum };
  });

  private readonly query = computed<BsGridQueryState>(
    () => ({
      page: this.currentPage(),
      pageSize: this.pageSize(),
      sort: [...this.sort()],
      filters: this.filters(),
      ...(this.globalSearch() && { globalSearch: this.globalSearch() }),
    }),
    { equal: (a, b) => JSON.stringify(a) === JSON.stringify(b) },
  );

  /** In Firefox, the click that comes from a key does not say that Shift is down. */
  protected hasShift = false;

  private readonly injector = inject(Injector);
  private readonly app = inject(ApplicationRef);
  private stopDrag = () => {};

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stopDrag());
    // First, so that what follows does not take it for something that someone does.
    effect(() => {
      const view = this.view();
      if (view) untracked(() => this.restore(view));
    });
    let columnsBefore: readonly BsColumn<T>[] = [];
    effect(() => {
      const columns = this.columns();
      untracked(() => this.keepAbsent(columnsBefore, columns));
      columnsBefore = columns;
    });
    effect(() => {
      const state = this.viewNow();
      untracked(() => {
        if (!isSame(state, this.view())) this.view.set(state);
      });
    });
    let before: unknown[] | undefined;
    effect(() => {
      const now = [this.sort(), this.filters(), this.globalSearch(), this.pageSize()];
      const [others, page] = [[...now, this.groupBy()], this.page()];
      const isOther = before && others.some((value, index) => value !== before![index]);
      // Not when the app sets the page, too: it brings back what someone saw before.
      const isReset = isOther && page === before!.at(-1);
      if (isReset) this.page.set(1);
      before = [...others, isReset ? 1 : page];
    });
    let isFirst = true;
    effect(() => {
      const query = this.query();
      untracked(() => {
        if (!isFirst || this.isServer()) this.queryChange.emit(query);
      });
      isFirst = false;
    });
    effect(() => {
      const ids = new Set(this.rows().map(this.rowId()));
      const data = new Set(this.data());
      untracked(() => {
        if (this.editors().some(({ id }) => !ids.has(id))) {
          this.editors.update((all) => all.filter(({ id }) => ids.has(id)));
        }
        // A new object for the row says what the app has.
        if (this.written().some(({ row }) => !data.has(row))) {
          this.written.update((all) => all.filter(({ row }) => data.has(row)));
        }
      });
    });
    let known = new Set<unknown>();
    effect(() => {
      const ids = new Set(this.data().map(this.rowId()));
      const isServer = this.isServer();
      untracked(() => {
        // Only those that were there: the others may still come.
        const left = this.selection().filter((id) => ids.has(id) || !known.has(id));
        if (!isServer && left.length < this.selection().length) this.selection.set(left);
      });
      known = ids;
    });
    afterRenderEffect((onCleanup) => {
      const hasFoot = this.hasTotals();
      if (!this.stickyHeader() && !this.detail() && !this.sides().some(Boolean)) return;
      if (typeof ResizeObserver === 'undefined') return;
      const table = this.table().nativeElement;
      const [head, scroller] = [table.tHead!, table.parentElement!];
      const cells = [...head.rows[0].cells];
      const widthOf = (element: Element) => element.getBoundingClientRect().width;
      const measure = () =>
        this.sizes.set({
          head: head.offsetHeight,
          foot: hasFoot ? table.tFoot?.offsetHeight : 0,
          cells: cells.map(widthOf),
          view: scroller.clientWidth,
        });
      // The observer tells a frame later, and what gets focus until then would stay under the head.
      measure();
      const observer = new ResizeObserver(measure);
      for (const element of [head, scroller, ...cells]) observer.observe(element);
      onCleanup(() => observer.disconnect());
    });
    afterRenderEffect((onCleanup) => {
      if (!this.virtualRows() || typeof ResizeObserver === 'undefined') return;
      const view = this.document.defaultView!;
      const follow = () => this.follow();
      // Whatever scrolls: the grid, the page, or something between them.
      this.document.addEventListener('scroll', follow, { capture: true, passive: true });
      view.addEventListener('resize', follow);
      const print = (isPrinting: boolean) => () => {
        this.isPrinting.set(isPrinting);
        // The browser does not wait.
        this.app.tick();
      };
      const [start, end] = [print(true), print(false)];
      view.addEventListener('beforeprint', start);
      view.addEventListener('afterprint', end);
      const observer = new ResizeObserver(follow);
      observer.observe(this.table().nativeElement.parentElement!);
      onCleanup(() => {
        this.document.removeEventListener('scroll', follow, { capture: true });
        view.removeEventListener('resize', follow);
        view.removeEventListener('beforeprint', start);
        view.removeEventListener('afterprint', end);
        observer.disconnect();
      });
    });
    afterRenderEffect(() => {
      if (!this.virtualRows()) return;
      this.lineCount();
      this.density();
      untracked(() => this.follow());
    });
    if (isDevMode()) {
      effect(() => {
        if (this.virtualRows() && this.detailSlot()) {
          console.warn(
            'bs-data-grid: `bsRowDetail` does nothing with `virtualRows`, whose lines all have the ' +
              'same height.',
          );
        }
        if (this.isServer() && this.selectable() && this.rowId() === itself) {
          console.warn(
            'bs-data-grid: set `rowId`. The rows of a server are new objects each time, and what ' +
              'is chosen would be lost.',
          );
        }
        if (this.isServer() && this.groupBy()) {
          console.warn('bs-data-grid: `groupBy` needs all rows, and does nothing in server mode.');
        }
        if (this.rowId() === itself && this.columns().some((column) => column.editable())) {
          console.warn(
            'bs-data-grid: set `rowId`. An edit makes a new object of the row, and the focus would ' +
              'be lost.',
          );
        }
      });
    }
  }

  /**
   * The visible columns with their heads, as RFC 4180. `all` are the rows of all pages, in order,
   * or, from a server, those that are loaded.
   */
  toCsv({ rows = 'all' }: Pick<BsCsvOptions, 'rows'> = {}): string {
    const columns = this.shown();
    const from = rows === 'page' ? this.rows() : this.sorted();
    const wanted =
      rows === 'selected' ? from.filter((row) => this.chosen().has(this.rowId()(row))) : from;
    return ɵwriteCsv([
      columns.map((column) => column.header() || column.field()),
      ...wanted.map((row) => columns.map((column) => this.exported(column, row))),
    ]);
  }

  /** Saves what `toCsv()` writes as a file. */
  exportCsv({ filename = 'export.csv', ...options }: BsCsvOptions = {}): void {
    // Excel needs the mark at the start to see that it is UTF-8.
    const blob = new Blob(['\uFEFF', this.toCsv(options)], { type: 'text/csv;charset=utf-8' });
    ɵsaveBlob(this.document, blob, filename);
  }

  private exported(column: BsColumn<T>, row: T): unknown {
    const value = column.read(row);
    // The day as someone sees it, and not what it is in London at that moment.
    const isDay = column.type() === 'date' && typeof value !== 'string';
    return column.exportValue()?.(row) ?? (isDay ? this.dates.toIso(value) : value);
  }

  protected classOfRow(row: T): string {
    const classes = this.rowClass() ?? this.config.rowClass ?? '';
    return typeof classes === 'function' ? classes(row) : classes;
  }

  protected hasTotal(column: BsColumn<T>): boolean {
    return this.sums()[column.field()] != null;
  }

  protected sumText(column: BsColumn<T>, sum: unknown): string {
    return typeof sum === 'number' ? this.write(sum) : this.textOf(column, sum);
  }

  protected widthOf(column: BsColumn<T>): string | undefined {
    return this.dragged()?.[column.field()] ?? column.width();
  }

  private restore(view: Partial<BsGridViewState>): void {
    const now = this.viewNow();
    const { sort, pageSize, density, hidden, widths, order, groupBy } = view;
    const filters = view.filters && this.withDates(view.filters);
    if (sort && !isSame(sort, now.sort)) this.sort.set(sort);
    if (filters && !isSame(filters, now.filters)) this.filters.set(filters);
    if (pageSize) this.pageSize.set(pageSize);
    if (density) this.density.set(density);
    if (groupBy !== undefined) this.groupBy.set(groupBy);
    if (order && !isSame(order, now.order)) this.order.set(order);
    const columns = this.columns();
    for (const column of columns) {
      if (hidden) column.hidden.set(hidden.includes(column.field()));
      if (widths) column.width.set(widths[column.field()]);
    }
    const isAbsent = (field: string) => !columns.some((column) => column.field() === field);
    this.absent.update((absent) => ({
      hidden: hidden?.filter(isAbsent) ?? absent.hidden,
      widths: widths
        ? Object.fromEntries(Object.entries(widths).filter(([field]) => isAbsent(field)))
        : absent.widths,
    }));
  }

  /** A column that comes gets what the view says of it, and that of one that goes is kept. */
  private keepAbsent(before: readonly BsColumn<T>[], columns: readonly BsColumn<T>[]): void {
    const [gone, come] = [
      before.filter((column) => !columns.includes(column)),
      columns.filter((column) => !before.includes(column)),
    ];
    if (!gone.length && !come.length) return;
    const hidden = new Set([...this.absent().hidden, ...hiddenOf(gone)]);
    const widths = { ...this.absent().widths, ...widthsOf(gone) };
    for (const column of come) {
      const field = column.field();
      if (hidden.delete(field)) column.hidden.set(true);
      if (widths[field]) column.width.set(widths[field]);
      delete widths[field];
    }
    this.absent.set({ hidden: [...hidden], widths });
  }

  /** JSON makes a text of each `Date`, which the adapter for them does not read. */
  private withDates(filters: Readonly<Record<string, unknown>>): Readonly<Record<string, unknown>> {
    const read = (value: unknown) => {
      if (typeof value !== 'string' || this.dates.toDay(value) !== null) return value;
      const date = new Date(value);
      return isNaN(date.getTime()) ? value : date;
    };
    const entries = this.columns().flatMap((column) => {
      const range = filters[column.field()] as { start: unknown; end: unknown } | undefined;
      if (column.type() !== 'date' || !range || typeof range !== 'object') return [];
      return [[column.field(), { ...range, start: read(range.start), end: read(range.end) }]];
    });
    return { ...filters, ...Object.fromEntries(entries) };
  }

  private headOf(column: BsColumn<T>): HTMLTableCellElement {
    const index = this.extra() + this.shown().indexOf(column);
    return this.table().nativeElement.tHead!.rows[0].cells[index];
  }

  /** The widths of all columns as they are on screen, with another one for this. */
  private widthsWith(
    column: BsColumn<T>,
    change: (width: number) => number,
  ): Record<string, string> {
    const entries = this.shown().map((one) => {
      const width = this.headOf(one).offsetWidth;
      const wanted = one === column ? Math.max(one.minWidth(), change(width)) : width;
      return [one.field(), `${Math.round(wanted)}px`];
    });
    return Object.fromEntries(entries);
  }

  private setWidths(widths: Readonly<Record<string, string>>): void {
    for (const column of this.shown()) column.width.set(widths[column.field()]);
  }

  protected startResize(column: BsColumn<T>, down: PointerEvent): void {
    // Not for the cell, which would take focus, nor for the menu after a long press.
    down.stopPropagation();
    if (down.button) return;
    const isRtl = getComputedStyle(this.table().nativeElement).direction === 'rtl';
    const width = this.headOf(column).offsetWidth;
    this.stopDrag = ɵtrackDrag(down, {
      onMove: ({ clientX }) => {
        const way = (clientX - down.clientX) * (isRtl ? -1 : 1);
        this.dragged.update((before) => {
          if (!before) return this.widthsWith(column, () => width + way);
          const wanted = Math.round(Math.max(column.minWidth(), width + way));
          return { ...before, [column.field()]: `${wanted}px` };
        });
      },
      onEnd: (isDone) => {
        const widths = this.dragged();
        if (isDone && widths) this.setWidths(widths);
        this.dragged.set(null);
      },
    });
  }

  /** As wide as the widest of its cells on this page. */
  protected fit(column: BsColumn<T>): void {
    const table = this.table().nativeElement;
    const { cellIndex } = this.headOf(column);
    const cells = [...table.rows].flatMap((row) => {
      const cell = row.cells[cellIndex];
      return cell && row.cells.length === this.width() ? [cell] : [];
    });
    const styled = [table, ...cells];
    const before = styled.map(({ style }) => style.cssText);
    table.style.width = '1px';
    for (const { style } of cells) {
      style.minWidth = '0';
      style.maxWidth = 'none';
      style.width = '1px';
    }
    // One more, since parts of a pixel would cut the last letter.
    const wanted = Math.ceil(this.headOf(column).getBoundingClientRect().width) + 1;
    styled.forEach(({ style }, index) => (style.cssText = before[index]));
    this.setWidths(this.widthsWith(column, () => wanted));
  }

  /** The menu of a head. */
  protected readonly menuOf = (column: BsColumn<T>): BsContextMenuItem<BsColumn<T>>[] => {
    const { labels } = this;
    const shown = this.shown();
    const index = shown.indexOf(column);
    const isFixed = !column.resizable();
    const change = (step: number) => () =>
      this.setWidths(this.widthsWith(column, (width) => width + step));
    const items: BsContextMenuItem<BsColumn<T>>[] = [];
    if (this.reorderable()) {
      items.push(
        { label: labels.moveStart, disabled: !index, action: () => this.move(column, -1) },
        {
          label: labels.moveEnd,
          disabled: index === shown.length - 1,
          action: () => this.move(column, 1),
        },
      );
    }
    if (this.resizable()) {
      if (items.length) items.push({ type: 'divider' });
      items.push(
        { label: labels.wider, disabled: isFixed, action: change(STEP) },
        { label: labels.narrower, disabled: isFixed, action: change(-STEP) },
        { label: labels.fit, disabled: isFixed, action: () => this.fit(column) },
      );
    }
    // Only when there is a way to bring it back.
    if (this.showColumns()) {
      items.push(
        { type: 'divider' },
        {
          label: labels.hide,
          disabled: shown.length === 1,
          action: () => column.hidden.set(true),
        },
      );
    }
    return items;
  };

  /** To the other side of the next column that is there. */
  private move(column: BsColumn<T>, step: 1 | -1): void {
    const shown = this.shown();
    const next = shown[shown.indexOf(column) + step].field();
    const order = [...this.fields()];
    order.splice(order.indexOf(column.field()), 1);
    order.splice(order.indexOf(next) + (step > 0 ? 1 : 0), 0, column.field());
    this.order.set(order);
    // An element that moves loses focus.
    const focus = () => {
      const head = this.headOf(column);
      (head.querySelector<HTMLElement>('[bsGridCellWidget]') ?? head).focus();
    };
    afterNextRender(focus, { injector: this.injector });
  }

  protected write(value: number): string {
    return this.format().format(value);
  }

  protected text(column: BsColumn<T>, row: T): string {
    return this.textOf(column, column.read(row));
  }

  protected textOf(column: BsColumn<T>, value: unknown): string {
    const type = column.type();
    if (type === 'date') return this.dates.write(value);
    if (type === 'boolean') return value ? this.labels.yes : this.labels.no;
    const options = column.filterOptions();
    if (typeof value === 'number' && !options.length) return this.write(value);
    return textOf({ read: () => value, options }, null);
  }

  protected toggleGroup(key: string): void {
    this.closed.update((all) => {
      const next = new Set(all);
      if (!next.delete(key)) next.add(key);
      return next;
    });
    // Its head may be on an earlier page, now that its rows take no room.
    const place = this.lines()!.findIndex(({ group }) => group.key === key);
    if (this.paginate()) this.page.set(Math.floor(place / this.pageSize()) + 1);
    this.focusLine({ key }, (head) => head?.querySelector<HTMLElement>('.fold'));
  }

  /** Draws the line first, if it is not there. */
  private focusLine(
    place: LinePlace,
    find: (row: HTMLTableRowElement | undefined) => HTMLElement | null | undefined,
  ): void {
    this.focused.set(place);
    const focus = () => {
      const line = `${this.lineOf(place)}`;
      const target = find(
        rowsOf(this.table().nativeElement, '*').find((one) => one.dataset['line'] === line),
      );
      target?.focus();
      if (target instanceof HTMLInputElement) target.select();
      if (this.virtualRows()) this.follow();
    };
    afterNextRender(focus, { injector: this.injector });
  }

  /** The place of a line on this page, from 0, or -1. */
  private lineOf(place: LinePlace): number {
    let line = 0;
    for (const { group, rows } of this.sections()) {
      if (group && 'key' in place && group.key === place.key) return line;
      if (group) line++;
      const index = 'id' in place ? rows.findIndex((row) => this.rowId()(row) === place.id) : -1;
      if (index >= 0) return line + index;
      line += rows.length;
    }
    return -1;
  }

  private lineAt(line: number): LinePlace | null {
    let first = 0;
    for (const { group, rows } of this.sections()) {
      if (group && line === first) return { key: group.key };
      if (group) first++;
      if (line < first + rows.length) return { id: this.rowId()(rows[line - first]) };
      first += rows.length;
    }
    return null;
  }

  /** Draws other lines when those that are there come to an end. */
  private follow(): void {
    const table = this.table().nativeElement;
    const total = this.lineCount();
    const body = table.tBodies[0].getBoundingClientRect();
    const box = table.parentElement!.getBoundingClientRect();
    const [top, bottom] = [Math.max(box.top, 0), Math.min(box.bottom, innerHeight)];
    // Not in view, or all of it hidden.
    if (!total || !body.height || bottom <= top) return;
    // The lines that are left out take their room, so this is right for all.
    const height = body.height / total;
    const lineFrom = (y: number) => Math.min(Math.max(0, (y - body.top) / height), total);
    const [first, end] = [Math.floor(lineFrom(top)), Math.ceil(lineFrom(bottom))];
    const { from, to } = this.near();
    const isEnough =
      (from === 0 || first - from >= SPARE / 2) && (to >= total || to - end >= SPARE / 2);
    if (!isEnough) this.near.set({ from: Math.max(0, first - SPARE), to: end + SPARE });
  }

  /** Closes all groups, which leaves their heads with the totals. */
  collapseAll(): void {
    this.closed.set(new Set(this.groups()?.map(({ key }) => key)));
  }

  expandAll(): void {
    this.closed.set(new Set());
  }

  /** Which cells have a field now. More than one can: none closes by itself. */
  private readonly editors = signal<readonly CellPlace[]>([]);
  /** What someone has written, and `data` does not have yet. */
  private readonly written = signal<readonly WrittenCell<T>[]>([]);

  protected isEdited(column: BsColumn<T>, row: T): boolean {
    const editors = this.editors();
    return !!editors.length && editors.some(this.isAt(column, row));
  }

  private isAt(column: BsColumn<T>, row: T) {
    const id = this.rowId()(row);
    return (place: CellPlace) => place.id === id && place.field === column.field();
  }

  protected valueOf(column: BsColumn<T>, row: T): unknown {
    const field = column.field();
    const own = this.written().find((one) => one.row === row && one.field === field);
    return own ? own.value : column.read(row);
  }

  protected isEmpty(column: BsColumn<T>, row: T): boolean {
    const value = this.valueOf(column, row);
    return value == null || value === '' || (Array.isArray(value) && !value.length);
  }

  protected openEditor(column: BsColumn<T>, row: T): void {
    this.editors.update((all) => [...all, { id: this.rowId()(row), field: column.field() }]);
    this.focusCell(column, row);
  }

  protected closeEditor(column: BsColumn<T>, row: T): void {
    const isIt = this.isAt(column, row);
    this.editors.update((all) => all.filter((one) => !isIt(one)));
    this.focusCell(column, row);
  }

  /** With Escape, and not when the focus only goes elsewhere. */
  protected onLeave(event: unknown, column: BsColumn<T>, row: T): void {
    if (event instanceof KeyboardEvent) this.closeEditor(column, row);
  }

  protected commit(column: BsColumn<T>, row: T, value: unknown): void {
    const field = column.field();
    const previous = this.valueOf(column, row);
    if (!isSame(value ?? '', previous ?? '')) {
      const own: WrittenCell<T> = { row, field, value };
      const others = this.written().filter((one) => one.row !== row || one.field !== field);
      this.written.set([...others, own]);
      const revert = () => this.written.update((all) => all.filter((one) => one !== own));
      this.cellEdit.emit({ row, field, value, previous, revert });
    }
    this.closeEditor(column, row);
  }

  /** The editor or the button of a cell, also when its row has moved. */
  private focusCell(column: BsColumn<T>, row: T): void {
    const id = this.rowId()(row);
    const before = this.rows().indexOf(row);
    this.focusLine({ id }, (line) => {
      const table = this.table().nativeElement;
      const rows = rowsOf(table);
      const cell = (line ?? rows[Math.min(before, rows.length - 1)])?.cells[
        this.extra() + this.shown().indexOf(column)
      ];
      return (
        // Before the buttons that take a choice away.
        cell?.querySelector<HTMLElement>('bs-grid-editor [role=combobox]') ??
        cell?.querySelector<HTMLElement>('bs-grid-editor :is(input, button, select, textarea)') ??
        cell?.querySelector<HTMLElement>('[bsGridCellWidget]') ??
        cell ??
        table.querySelector<HTMLElement>('[tabindex="0"]')
      );
    });
  }

  protected toggleSort(column: BsColumn<T>, event: MouseEvent): void {
    const isMore = this.multiSort() && (event.shiftKey || this.hasShift);
    this.hasShift = false;
    const field = column.field();
    const old = this.sort();
    const before = old.find((one) => one.field === field)?.direction;
    const next = { undefined: 'asc', asc: 'desc', desc: null }[`${before}`] as
      BsGridSort['direction'] | null;
    const mine: BsGridSort[] = next ? [{ field, direction: next }] : [];
    if (!isMore) return this.sort.set(mine);
    this.sort.set(
      before ? old.flatMap((one) => (one.field === field ? mine : [one])) : [...old, ...mine],
    );
  }

  /** Which one it is on all pages. */
  protected numberOf(index: number): string {
    const before = this.paginate() ? (this.currentPage() - 1) * this.pageSize() : 0;
    return this.write(before + index + 1);
  }

  protected toggleRow(row: T): void {
    const id = this.rowId()(row);
    const others = this.selectable() === 'single' ? [] : this.selection();
    this.selection.set(
      this.chosen().has(id) ? others.filter((one) => one !== id) : [...others, id],
    );
  }

  protected togglePage(): void {
    const ids = this.rows().map(this.rowId());
    const isAll = this.chosenHere() === ids.length;
    const others = this.selection();
    this.selection.set(
      isAll
        ? others.filter((id) => !ids.includes(id))
        : [...others, ...ids.filter((id) => !this.chosen().has(id))],
    );
  }

  protected toggleDetail(row: T): void {
    const id = this.rowId()(row);
    const ids = this.expanded();
    this.expanded.set(this.open().has(id) ? ids.filter((one) => one !== id) : [...ids, id]);
  }

  protected setFilter(field: string, filter: unknown): void {
    const { [field]: _, ...others } = this.filters();
    this.filters.set(isEmptyFilter(filter) ? others : { ...others, [field]: filter });
  }

  protected filterRef(field: string): BsGridFilterRef {
    let ref = this.refs.get(field);
    if (!ref) {
      ref = {
        value: computed(() => this.filters()[field]),
        set: (value) => this.setFilter(field, value),
      };
      this.refs.set(field, ref);
    }
    return ref;
  }
  private readonly refs = new Map<string, BsGridFilterRef>();

  /** `:focus-visible` does not tell in Firefox: there it stays off for the keys after a click. */
  protected readonly isPointer = signal(false);

  /** Browsers leave a cell with focus half hidden under the columns that stay in view. */
  protected uncover({ target }: Event): void {
    const line = (target as Element).closest<HTMLElement>('[data-line]');
    // Not that of a grid in the details of a row.
    if (line?.closest('table') === this.table().nativeElement) {
      this.focused.set(this.lineAt(Number(line.dataset['line'])));
    }
    // A button must not move away while it is pressed.
    const isPointer = this.isPointer();
    this.isPointer.set(false);
    if (isPointer) return;
    const cell = (target as Element).closest<HTMLElement>('td, th')!;
    const { start, end, sum } = this.insets();
    let index = 0;
    // A head of a group takes the place of several.
    for (const one of (cell.parentElement as HTMLTableRowElement).cells) {
      if (one === cell) break;
      index += one.colSpan;
    }
    if (start[index] || end[index] || !(sum.start || sum.end)) return;
    const scroller = cell.closest('table')!.parentElement!;
    const [box, view] = [cell.getBoundingClientRect(), scroller.getBoundingClientRect()];
    const isRtl = getComputedStyle(scroller).direction === 'rtl';
    const left = box.left - view.left - (isRtl ? sum.end : sum.start);
    const right = box.right - view.right + (isRtl ? sum.start : sum.end);
    if (left < 0) scroller.scrollBy(left, 0);
    else if (right > 0) scroller.scrollBy(Math.min(left, right), 0);
  }

  /** Page Up and Page Down. Aria follows the focus. */
  protected moveBy(step: number, event: Event): void {
    const target = event.target as HTMLElement;
    const cell = target.closest<HTMLTableCellElement>('td, th');
    // Not from a field inside a cell, which may need the key itself.
    if (!cell || (target !== cell && target.closest('[bsGridCellWidget]') !== target)) return;
    const row = cell.parentElement as HTMLTableRowElement;
    if (this.virtualRows()) {
      event.preventDefault();
      return this.moveByLines(step, row, cell.cellIndex);
    }
    const rows = rowsOf(cell.closest('table')!);
    if (!rows.length) return;
    // Details, totals and heads count as the row before them.
    const from = rows.filter((one) => one.rowIndex <= row.rowIndex).length - 1;
    const index = Math.min(Math.max(0, from + step), rows.length - 1);
    const { cells } = rows[index];
    const next = cells[Math.min(cell.cellIndex, cells.length - 1)];
    event.preventDefault();
    (next.querySelector<HTMLElement>('[bsGridCellWidget]') ?? next).focus();
  }

  /** The same when the row to go to may not be drawn. */
  private moveByLines(
    step: number,
    { dataset, parentElement }: HTMLTableRowElement,
    index: number,
  ) {
    const last = this.lineCount() - 1;
    const isHead = parentElement!.tagName === 'THEAD';
    const from = Number(dataset['line'] ?? (isHead ? -1 : last));
    let line = Math.min(Math.max(0, from + step), last);
    let place = this.lineAt(line);
    // Heads of groups have other cells. A row comes after each that is open.
    if (place && 'key' in place) place = this.lineAt(++line) ?? place;
    if (!place) return;
    this.focusLine(place, (row) => {
      const cell = row?.cells[Math.min(index, row.cells.length - 1)];
      return cell?.querySelector<HTMLElement>('[bsGridCellWidget]') ?? cell;
    });
  }
}

/** What someone has written into a cell. */
export interface BsCellEdit<T = unknown> {
  row: T;
  field: string;
  /** Put it into `data`: until the row is a new object there, only the cell shows it. */
  value: unknown;
  previous: unknown;
  /** Shows what was there before, such as when a server says no. */
  revert: () => void;
}

export interface BsCsvOptions {
  /** Default is `all`. */
  rows?: 'all' | 'page' | 'selected';
  /** Default is `export.csv`. */
  filename?: string;
}

let lastId = 0;

/** What a server draws of `virtualRows`, and a browser at first. */
const FIRST_LINES = 30;
/** How many lines are drawn before and after those in view. */
const SPARE = 10;
/** How narrow columns without a `width` get with `virtualRows`, in pixels. */
const LEAST_WIDTH = 96;
/** How much wider or narrower the menu makes a column, in pixels. */
const STEP = 32;

const isSame = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Not those of a grid in the details of a row. */
const rowsOf = (table: HTMLTableElement, kind = '[data-row]') =>
  [...table.tBodies[0].rows].filter((row) => row.matches(kind));

const hiddenOf = <T>(columns: readonly BsColumn<T>[]) =>
  columns.filter((column) => column.hidden()).map((column) => column.field());

const widthsOf = <T>(columns: readonly BsColumn<T>[]): Record<string, string> =>
  Object.fromEntries(
    columns.flatMap((column) => {
      const width = column.width();
      return width ? [[column.field(), width]] : [];
    }),
  );

/** The row is known by itself. */
const itself = (row: unknown) => row;

interface RowGroup<T> {
  /** The text of the value, by which rows belong together. */
  key: string;
  header: string;
  value: unknown;
  text: string;
  rows: readonly T[];
  sums: Readonly<Record<string, unknown>>;
}

/** A row by its id, or the head of a group by its key. */
type LinePlace = { id: unknown } | { key: string };

interface CellPlace {
  id: unknown;
  field: string;
}

interface WrittenCell<T> {
  row: T;
  field: string;
  value: unknown;
}

interface SortOrder {
  place: number;
  name: 'ascending' | 'descending';
}
