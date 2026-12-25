import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  Component,
  computed,
  contentChild,
  contentChildren,
  effect,
  ElementRef,
  inject,
  input,
  isDevMode,
  LOCALE_ID,
  model,
  numberAttribute,
  output,
  untracked,
  viewChild,
} from '@angular/core';
import { ɵinjectBsConfig } from '@whiteink/ngxb';
import { ɵinjectDateText } from '@whiteink/ngxb/datepicker';
import { BsGrid, BsGridCell, BsGridCellWidget, BsGridRow } from '@whiteink/ngxb/grid';
import { BsPagination } from '@whiteink/ngxb/pagination';
import { BsSearchInput } from '@whiteink/ngxb/search-input';
import {
  BsColumn,
  BsGridEmpty,
  BsGridError,
  BsGridFilterRef,
  BsGridLoading,
  BsGridToolbar,
  BsRowDetail,
} from './column';
import { GridField } from './grid-field';
import { GridFilter } from './grid-filter';
import { DEFAULT_LABELS } from './labels';
import {
  BsGridQueryState,
  BsGridSort,
  filterRows,
  isEmptyFilter,
  QueryColumn,
  sortRows,
  textOf,
} from './query';

/** A table that sorts, filters and pages its rows, and in which the arrow keys move. */
@Component({
  selector: 'bs-data-grid',
  exportAs: 'bsDataGrid',
  imports: [
    BsGrid,
    BsGridCell,
    BsGridCellWidget,
    BsGridRow,
    BsPagination,
    BsSearchInput,
    GridField,
    GridFilter,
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
  /** How long to wait after a letter or digit, in milliseconds. */
  readonly filterDebounce = input(300, { transform: numberAttribute });
  /** Such as `'de-DE'`. */
  readonly locale = input<string>();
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

  /** The ids of the chosen rows, also of those on other pages. */
  readonly selection = model<readonly unknown[]>([]);
  /** The ids of the rows whose details are open. */
  readonly expanded = model<readonly unknown[]>([]);

  /** Something about the rows to show has changed. Once for all that changes together.
   * From a server, it also asks for the first rows.
   */
  readonly queryChange = output<BsGridQueryState>();
  /** Someone wants to load again after an error. */
  readonly retry = output();

  protected readonly uid = `bs-data-grid-${++lastId}-`;
  protected readonly columns = contentChildren<BsColumn<T>>(BsColumn);
  protected readonly toolbar = contentChild(BsGridToolbar);
  protected readonly emptySlot = contentChild(BsGridEmpty);
  protected readonly loadingSlot = contentChild(BsGridLoading);
  protected readonly errorSlot = contentChild(BsGridError);
  protected readonly detail = contentChild<BsRowDetail<T>>(BsRowDetail);
  private readonly table = viewChild.required<ElementRef<HTMLTableElement>>('table');

  private readonly config = ɵinjectBsConfig().grid ?? {};
  protected readonly labels = { ...DEFAULT_LABELS, ...this.config.labels };
  private readonly appLocale = inject(LOCALE_ID);
  private readonly dates = ɵinjectDateText();
  protected readonly currentLocale = computed(
    () => this.locale() ?? this.config.locale ?? this.appLocale,
  );
  private readonly format = computed(() => new Intl.NumberFormat(this.currentLocale()));

  protected readonly shown = computed(() => this.columns().filter((column) => !column.hidden()));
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
  private readonly sorted = computed(() =>
    this.isServer()
      ? this.data()
      : sortRows(this.filtered(), this.queryColumns(), this.sort(), this.tools()),
  );
  protected readonly count = computed(
    () => (this.isServer() ? this.total() : undefined) ?? this.sorted().length,
  );
  /** The page may be one that is no longer there. */
  protected readonly currentPage = computed(() => {
    // Before the first rows come, a server's number of pages is not known.
    if (this.isServer() && (this.loading() || !this.total())) return Math.max(1, this.page());
    const last = Math.max(1, Math.ceil(this.count() / this.pageSize()));
    return Math.min(Math.max(1, this.page()), last);
  });
  protected readonly rows = computed(() => {
    if (!this.paginate() || this.isServer()) return this.sorted();
    const end = this.currentPage() * this.pageSize();
    return this.sorted().slice(end - this.pageSize(), end);
  });

  /** What stands in place of the rows. */
  protected readonly state = computed(() => {
    if (this.loading()) return this.rows().length ? null : 'loading';
    if (this.error() != null) return 'error';
    return this.rows().length ? null : 'empty';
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

  constructor() {
    let before: unknown[] | undefined;
    effect(() => {
      const now = [this.sort(), this.filters(), this.globalSearch(), this.pageSize(), this.page()];
      const isOther = now.slice(0, 4).some((value, index) => before && value !== before[index]);
      // Not when the app sets the page, too: it brings back what someone saw before.
      if (isOther && now[4] === before![4]) this.page.set((now[4] = 1));
      before = now;
    });
    let isFirst = true;
    effect(() => {
      const query = this.query();
      untracked(() => {
        if (!isFirst || this.isServer()) this.queryChange.emit(query);
      });
      isFirst = false;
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
    if (isDevMode()) {
      effect(() => {
        if (this.isServer() && this.selectable() && this.rowId() === itself) {
          console.warn(
            'bs-data-grid: set `rowId`. The rows of a server are new objects each time, and what ' +
              'is chosen would be lost.',
          );
        }
      });
    }
  }

  protected write(value: number): string {
    return this.format().format(value);
  }

  protected text(column: BsColumn<T>, row: T): string {
    const value = column.read(row);
    const type = column.type();
    if (type === 'date') return this.dates.write(value);
    if (type === 'boolean') return value ? this.labels.yes : this.labels.no;
    const options = column.filterOptions();
    if (typeof value === 'number' && !options.length) return this.write(value);
    return textOf({ read: () => value, options }, row);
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

  /** Page Up and Page Down. Aria follows the focus. */
  protected moveBy(step: number, event: Event): void {
    const target = event.target as HTMLElement;
    const cell = target.closest<HTMLTableCellElement>('td, th');
    // Not from a field inside a cell, which may need the key itself.
    if (!cell || (target !== cell && target.closest('[bsGridCellWidget]') !== target)) return;
    const rows = [...cell.closest('table')!.tBodies[0].rows].filter((row) =>
      row.matches('[data-row]'),
    );
    if (!rows.length) return;
    const row = cell.parentElement as HTMLTableRowElement;
    // Details belong to the row before them.
    const from = rows.indexOf(
      rows.includes(row) ? row : (row.previousElementSibling as typeof row),
    );
    const index = Math.min(Math.max(0, from + step), rows.length - 1);
    const { cells } = rows[index];
    const next = cells[Math.min(cell.cellIndex, cells.length - 1)];
    event.preventDefault();
    (next.querySelector<HTMLElement>('[bsGridCellWidget]') ?? next).focus();
  }
}

let lastId = 0;

/** The row is known by itself. */
const itself = (row: unknown) => row;

interface SortOrder {
  place: number;
  name: 'ascending' | 'descending';
}
