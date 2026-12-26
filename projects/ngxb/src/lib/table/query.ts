import { ɵnormalize } from '@whiteink/ngxb';

export type BsGridColumnType = 'text' | 'number' | 'select' | 'multiselect' | 'boolean' | 'date';

export interface BsGridSort {
  field: string;
  direction: 'asc' | 'desc';
}

/** What a server needs to know to send the rows of a page. */
export interface BsGridQueryState {
  /** From 1. */
  page: number;
  pageSize: number;
  /** The first one counts most. */
  sort: BsGridSort[];
  /** The filter of each field that has one. */
  filters: Record<string, unknown>;
  globalSearch?: string;
}

export type BsGridNumberOperator = 'eq' | 'ne' | 'lt' | 'lte' | 'gt' | 'gte' | 'between';

/** The filter of a column with numbers. */
export interface BsGridNumberFilter {
  op: BsGridNumberOperator;
  value: number;
  /** The other end of `between`. */
  to?: number;
}

export interface BsGridOption {
  value: unknown;
  label: string;
}

/** What stands under a column: a sum, or whatever a function makes of the rows. */
export type BsGridAggregate<T = unknown> =
  'sum' | 'avg' | 'min' | 'max' | 'count' | ((rows: readonly T[]) => unknown);

/** How someone has set up the grid. It can be kept as JSON. */
export interface BsGridViewState {
  /** The first one counts most. */
  sort: readonly BsGridSort[];
  filters: Readonly<Record<string, unknown>>;
  pageSize: number;
  density: 'compact' | 'comfortable' | 'spacious';
  /** The fields of the columns that are hidden. */
  hidden: readonly string[];
  /** The width of each field that has one, such as `'12rem'`. */
  widths: Readonly<Record<string, string>>;
  /** The field whose values make the groups. */
  groupBy: string | null;
  /** All fields, from the start. Those that it does not name come last. */
  order: readonly string[];
}

/** What the grid knows of a column when it looks for rows. */
export interface QueryColumn<T> {
  field: string;
  type: BsGridColumnType;
  read: (row: T) => unknown;
  options: readonly BsGridOption[];
  /** What someone reads in the cell, unless a template draws it, or nothing when it is hidden. */
  text: (row: T) => string;
  compare?: (a: never, b: never) => number;
}

export interface QueryTools {
  locale: string;
  /** The number of a day, whatever the app's dates are. */
  toDay: (value: unknown) => number | null;
}

/** Whether a filter does not filter anything. */
export function isEmptyFilter(filter: unknown): boolean {
  return filter == null || filter === '' || (Array.isArray(filter) && !filter.length);
}

/** The value as text, with labels in place of the values of options. */
export function textOf<T>(column: Pick<QueryColumn<T>, 'read' | 'options'>, row: T): string {
  const label = (value: unknown) =>
    column.options.find((option) => Object.is(option.value, value))?.label ?? String(value ?? '');
  const value = column.read(row);
  return Array.isArray(value) ? value.map(label).join(', ') : label(value);
}

/** The rows that pass every filter and hold the text in one of their columns. */
export function filterRows<T>(
  rows: readonly T[],
  columns: readonly QueryColumn<T>[],
  { filters, globalSearch }: Pick<BsGridQueryState, 'filters' | 'globalSearch'>,
  tools: QueryTools,
): readonly T[] {
  const tests = columns.flatMap((column) => {
    const filter = filters[column.field];
    if (isEmptyFilter(filter)) return [];
    const passes = passing(column, filter, tools);
    return (row: T) => passes(row);
  });
  const text = ɵnormalize(globalSearch?.trim() ?? '');
  if (text)
    tests.push((row) =>
      columns.some((column) => {
        const shown = column.text(row);
        // Few write 1700 as 1,700 when they look for it.
        const plain = shown && column.type === 'number' ? column.read(row) : '';
        return [shown, plain].some((one) => ɵnormalize(String(one ?? '')).includes(text));
      }),
    );
  return tests.length ? rows.filter((row) => tests.every((passes) => passes(row))) : rows;
}

function passing<T>(
  column: QueryColumn<T>,
  filter: unknown,
  { toDay }: QueryTools,
): (row: T) => boolean {
  const { type, read } = column;
  if (type === 'number') {
    const { op, value, to } = filter as BsGridNumberFilter;
    return (row) => {
      const number = read(row);
      return number != null && number !== '' && compares[op](Number(number), value, to ?? value);
    };
  }
  if (type === 'select') return (row) => Object.is(read(row), filter);
  if (type === 'boolean') return (row) => !!read(row) === filter;
  if (type === 'multiselect') {
    const wanted = new Set(filter as unknown[]);
    return (row) => [read(row)].flat().some((value) => wanted.has(value));
  }
  if (type === 'date') {
    const { start, end } = filter as { start: unknown; end: unknown };
    const [first, last] = [toDay(start) ?? -Infinity, toDay(end) ?? Infinity];
    return (row) => {
      const day = toDay(read(row));
      return day !== null && day >= first && day <= last;
    };
  }
  const text = ɵnormalize(String(filter).trim());
  return (row) => ɵnormalize(textOf(column, row)).includes(text);
}

const compares: Record<BsGridNumberOperator, (a: number, b: number, to: number) => boolean> = {
  eq: (a, b) => a === b,
  ne: (a, b) => a !== b,
  lt: (a, b) => a < b,
  lte: (a, b) => a <= b,
  gt: (a, b) => a > b,
  gte: (a, b) => a >= b,
  between: (a, b, to) => a >= Math.min(b, to) && a <= Math.max(b, to),
};

/** The rows in order. Those without a value come last in both directions. */
export function sortRows<T>(
  rows: readonly T[],
  columns: readonly QueryColumn<T>[],
  sort: readonly BsGridSort[],
  { locale, toDay }: QueryTools,
): readonly T[] {
  const collator = new Intl.Collator(locale, { numeric: true });
  const steps = sort.flatMap(({ field, direction }) => {
    const column = columns.find((one) => one.field === field);
    if (!column) return [];
    const { type, compare } = column;
    const read = (row: T) => {
      if (compare) return column.read(row);
      if (type === 'date') return toDay(column.read(row));
      return column.options.length ? textOf(column, row) : column.read(row);
    };
    const inOrder = (compare as ((a: unknown, b: unknown) => number) | undefined) ?? order;
    return { read, sign: direction === 'desc' ? -1 : 1, inOrder };
  });
  if (!steps.length) return rows;
  function order(a: unknown, b: unknown): number {
    if (typeof a === 'string' || typeof b === 'string') return collator.compare(`${a}`, `${b}`);
    return Number(a) - Number(b);
  }
  // Reads each value once, not once for every comparison.
  return rows
    .map((row) => ({ row, values: steps.map(({ read }) => read(row)) }))
    .sort((a, b) => {
      for (const [index, { sign, inOrder }] of steps.entries()) {
        const [one, other] = [a.values[index], b.values[index]];
        const isMissing = [one, other].map((value) => value == null || value === '');
        const result =
          isMissing[0] || isMissing[1]
            ? Number(isMissing[0]) - Number(isMissing[1])
            : sign * inOrder(one, other);
        if (result) return result;
      }
      return 0;
    })
    .map(({ row }) => row);
}

/** The total of a column. Without values there is none. */
export function aggregate<T>(
  kind: BsGridAggregate<T>,
  { type, read }: Pick<QueryColumn<T>, 'type' | 'read'>,
  rows: readonly T[],
  toDay: QueryTools['toDay'],
): unknown {
  if (typeof kind === 'function') return kind(rows);
  const values = rows.map(read).filter((value) => value != null && value !== '');
  if (kind === 'count') return values.length;
  if (!values.length) return null;
  const size = (value: unknown) => (type === 'date' ? toDay(value) : null) ?? Number(value);
  if (kind === 'min') return values.reduce((a, b) => (size(b) < size(a) ? b : a));
  if (kind === 'max') return values.reduce((a, b) => (size(b) > size(a) ? b : a));
  const sum = values.reduce<number>((all, value) => all + Number(value), 0);
  return kind === 'avg' ? sum / values.length : sum;
}
