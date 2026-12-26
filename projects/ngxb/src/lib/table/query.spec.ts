import {
  aggregate,
  BsGridColumnType,
  BsGridNumberFilter,
  BsGridOption,
  filterRows,
  isEmptyFilter,
  QueryColumn,
  sortRows,
} from './query';

interface Trip {
  id: number;
  to?: unknown;
}

const tools = {
  locale: 'en',
  toDay: (value: unknown) => (typeof value === 'string' ? Date.parse(value) / 864e5 : null),
};
const column = (type: BsGridColumnType, more: Partial<QueryColumn<Trip>> = {}) => ({
  field: 'to',
  type,
  read: (row: Trip) => row.to,
  options: [] as BsGridOption[],
  text: (row: Trip) => `${row.to ?? ''}`,
  ...more,
});
const rowsOf = (values: unknown[]): Trip[] => values.map((to, id) => ({ id, to }));
const ids = (rows: readonly Trip[]) => rows.map(({ id }) => id);
const passes = (type: BsGridColumnType, filter: unknown, values: unknown[], more = {}) =>
  ids(filterRows(rowsOf(values), [column(type, more)], { filters: { to: filter } }, tools));

describe('filterRows', () => {
  it('finds a text whatever its case, accents or digits', () => {
    expect(passes('text', ' éCO ', ['Eco', 'economy', 'x', null, undefined])).toEqual([0, 1]);
    expect(passes('text', 'كتاب ۲', ['کتاب 2', 'کتاب 3'])).toEqual([0]);
  });

  it.each<[BsGridNumberFilter, number[]]>([
    [{ op: 'eq', value: 2 }, [1, 5]],
    [{ op: 'ne', value: 2 }, [0, 2]],
    [{ op: 'lt', value: 2 }, [0]],
    [{ op: 'lte', value: 2 }, [0, 1, 5]],
    [{ op: 'gt', value: 2 }, [2]],
    [{ op: 'gte', value: 2 }, [1, 2, 5]],
    [{ op: 'between', value: 2, to: 3 }, [1, 2, 5]],
    [{ op: 'between', value: 3, to: 2 }, [1, 2, 5]],
  ])('compares numbers: %j', (filter, wanted) => {
    expect(passes('number', filter, [0, 2, 3, null, '', '2'])).toEqual(wanted);
  });

  it('finds one option, or one of several, also in a list', () => {
    expect(passes('select', 0, [0, '0', false, null])).toEqual([0]);
    expect(passes('multiselect', ['a', 'c'], ['a', 'b', ['b', 'c'], [], null])).toEqual([0, 2]);
  });

  it('finds what is not true as false', () => {
    expect(passes('boolean', true, [true, false, null])).toEqual([0]);
    expect(passes('boolean', false, [true, false, null])).toEqual([1, 2]);
  });

  it('finds the days of a range, with both ends', () => {
    const days = ['2026-12-24', '2026-12-25', '2026-12-27', '2026-12-28', null];
    const range = { start: '2026-12-25', end: '2026-12-27' };
    expect(passes('date', range, days)).toEqual([1, 2]);
    expect(passes('date', { ...range, end: null }, days)).toEqual([1, 2, 3]);
  });

  it('must pass every filter, and hold the text in any column', () => {
    const columns = [
      column('text'),
      column('select', {
        field: 'id',
        read: ({ id }) => id,
        text: ({ id }) => (id === 1 ? 'Bus' : ''),
      }),
    ];
    const rows = rowsOf(['Yazd', 'Yazd', 'Shiraz']);
    const find = (filters: Record<string, unknown>, globalSearch?: string) =>
      ids(filterRows(rows, columns, { filters, globalSearch }, tools));
    expect(find({ to: 'yazd', id: 1 })).toEqual([1]);
    expect(find({}, 'yazd')).toEqual([0, 1]);
    expect(find({}, 'bus')).toEqual([1]);
    expect(find({ unknown: 'x' }, ' ')).toEqual([0, 1, 2]);
  });

  it.each([null, undefined, '', []])('has nothing to filter with %j', (filter) => {
    expect(isEmptyFilter(filter)).toBe(true);
    expect(passes('text', filter, ['a', 'b'])).toEqual([0, 1]);
  });

  it.each([0, false, 'a', [0]])('filters with %j', (filter) =>
    expect(isEmptyFilter(filter)).toBe(false),
  );
});

describe('sortRows', () => {
  const sorted = (values: unknown[], direction: 'asc' | 'desc', more: Partial<QueryColumn<Trip>>) =>
    ids(sortRows(rowsOf(values), [column('text', more)], [{ field: 'to', direction }], tools));

  it.each<[string, unknown[], Partial<QueryColumn<Trip>>, number[], number[]]>([
    ['texts', ['b', 'É', 'a', 'f'], {}, [2, 0, 1, 3], [3, 1, 0, 2]],
    ['numbers in texts', ['Bus 10', 'Bus 9'], {}, [1, 0], [0, 1]],
    ['numbers', [10, 9, -1], {}, [2, 1, 0], [0, 1, 2]],
    ['what is missing last', [null, 2, undefined, 1, ''], {}, [3, 1, 0, 2, 4], [1, 3, 0, 2, 4]],
    ['dates', [new Date(9), new Date(8)], {}, [1, 0], [0, 1]],
    ['days', ['2026-12-25', null, '2026-02-03'], { type: 'date' }, [2, 0, 1], [0, 2, 1]],
    ['the same', ['a', 'a'], {}, [0, 1], [0, 1]],
    [
      'the labels of options',
      [1, 2],
      {
        options: [
          { value: 1, label: 'z' },
          { value: 2, label: 'a' },
        ],
      },
      [1, 0],
      [0, 1],
    ],
    [
      'as the app wants',
      ['aaa', 'b'],
      { compare: (a: string, b: string) => a.length - b.length },
      [1, 0],
      [0, 1],
    ],
  ])('sorts %s', (_, values, more, asc, desc) => {
    expect(sorted(values, 'asc', more)).toEqual(asc);
    expect(sorted(values, 'desc', more)).toEqual(desc);
  });

  it('sorts by a second column where the first is the same, and leaves the rows alone', () => {
    const rows = rowsOf(['b', 'a', 'b']);
    const columns = [column('text'), column('number', { field: 'id', read: ({ id }) => id })];
    const by = (...sort: [string, 'asc' | 'desc'][]) =>
      ids(
        sortRows(
          rows,
          columns,
          sort.map(([field, direction]) => ({ field, direction })),
          tools,
        ),
      );
    expect(by(['to', 'asc'], ['id', 'desc'])).toEqual([1, 2, 0]);
    expect(by(['unknown', 'asc'])).toEqual([0, 1, 2]);
    expect(ids(rows)).toEqual([0, 1, 2]);
  });
});

describe('totals', () => {
  const total = (kind: Parameters<typeof aggregate<Trip>>[0], values: unknown[], type = 'number') =>
    aggregate(kind, column(type as BsGridColumnType), rowsOf(values), tools.toDay);

  it('leave out what is empty', () => {
    expect(total('sum', [1, null, 2.5, undefined, ''])).toBe(3.5);
    expect(total('avg', [1, null, 2])).toBe(1.5);
    expect(total('count', [0, null, 2])).toBe(2);
    expect(total('min', [3, null, -1])).toBe(-1);
    expect(total('max', [3, null, -1])).toBe(3);
  });

  it('are none without values', () => {
    expect(['sum', 'avg', 'min', 'max'].map((kind) => total(kind as 'sum', [null]))).toEqual([
      null,
      null,
      null,
      null,
    ]);
    expect(total('count', [])).toBe(0);
  });

  it('compare days, and take a function', () => {
    expect(total('max', ['2026-12-01', null, '2026-12-24'], 'date')).toBe('2026-12-24');
    expect(total((rows) => rows.length * 2, [1, 1])).toBe(4);
  });
});
