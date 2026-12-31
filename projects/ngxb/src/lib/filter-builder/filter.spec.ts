import {
  bsFilterIsComplete,
  BsFilterField,
  BsFilterGroup,
  BsFilterOperator,
  bsFilterPredicate,
} from './public-api';

const FIELDS: BsFilterField[] = [
  { name: 'name', label: 'Name', type: 'text' },
  { name: 'tons', label: 'Tons', type: 'number' },
  { name: 'day', label: 'Day', type: 'date' },
  { name: 'open', label: 'Open', type: 'boolean' },
  { name: 'port', label: 'Port', type: 'select' },
  { name: 'tags', label: 'Tags', type: 'multiselect' },
];

const ROWS = [
  { id: 1, name: 'Élan', tons: 5, day: '2026-01-05', open: true, port: 'a', tags: ['x', 'y'] },
  {
    id: 2,
    name: 'Fram',
    tons: 12,
    day: new Date(2026, 1, 1, 23),
    open: false,
    port: 'b',
    tags: [],
  },
  { id: 3, name: ' ', tons: null, day: null, port: null, tags: ['z'] },
];

const all = (...rules: BsFilterGroup['rules']): BsFilterGroup => ({ logic: 'and', rules });
const any = (...rules: BsFilterGroup['rules']): BsFilterGroup => ({ logic: 'or', rules });
const ids = (group: BsFilterGroup) =>
  ROWS.filter(bsFilterPredicate(group, FIELDS)).map(({ id }) => id);

describe('bsFilterPredicate', () => {
  it.each<[string, BsFilterOperator, unknown, number[]]>([
    ['name', 'contains', 'LA', [1]],
    ['name', 'notContains', 'la', [2, 3]],
    ['name', 'startsWith', 'el', [1]],
    ['name', 'endsWith', 'am ', [2]],
    ['name', 'eq', 'elan', [1]],
    ['name', 'ne', 'elan', [2, 3]],
    ['name', 'empty', undefined, [3]],
    ['name', 'notEmpty', undefined, [1, 2]],
    ['tons', 'eq', 5, [1]],
    ['tons', 'ne', 5, [2, 3]],
    ['tons', 'lt', 12, [1]],
    ['tons', 'lte', 12, [1, 2]],
    ['tons', 'gt', 5, [2]],
    ['tons', 'gte', 5, [1, 2]],
    ['tons', 'between', [12, 6], [2]],
    ['tons', 'empty', undefined, [3]],
    ['day', 'eq', '2026-02-01', [2]],
    ['day', 'lt', '2026-02-01', [1]],
    ['day', 'gte', new Date(2026, 0, 5), [1, 2]],
    ['day', 'between', ['2026-01-05', '2026-01-31'], [1]],
    ['open', 'eq', false, [2, 3]],
    ['open', 'empty', undefined, [3]],
    ['port', 'eq', 'a', [1]],
    ['port', 'ne', 'a', [2, 3]],
    ['port', 'in', ['a', 'b'], [1, 2]],
    ['port', 'notIn', ['a', 'b'], [3]],
    ['tags', 'in', ['y', 'z'], [1, 3]],
    ['tags', 'notIn', ['y', 'z'], [2]],
    ['tags', 'empty', undefined, [2]],
  ])('%s %s %o', (field, op, value, expected) => {
    expect(ids(all({ field, op, value }))).toEqual(expected);
  });

  it('puts rules and groups together', () => {
    const a = { field: 'tons', op: 'lt', value: 10 } as const;
    const b = { field: 'port', op: 'eq', value: 'b' } as const;
    const c = { field: 'name', op: 'contains', value: 'x' } as const;
    expect(ids(all(a, b))).toEqual([]);
    expect(ids(any(a, b))).toEqual([1, 2]);
    expect(ids(all(any(a, b), any(b, c)))).toEqual([2]);
  });

  it('leaves out what says nothing', () => {
    const a = { field: 'tons', op: 'lt', value: 10 } as const;
    expect(ids(all())).toEqual([1, 2, 3]);
    expect(ids(any(a, all(), { field: 'name', op: 'contains', value: '' }))).toEqual([1]);
    expect(ids(any(a, { field: 'gone', op: 'eq', value: 1 }))).toEqual([1]);
    expect(ids(any(a, { field: 'tons', op: 'contains', value: 1 }))).toEqual([1]);
    expect(ids(any(a, { field: 'day', op: 'eq', value: 'soon' }))).toEqual([1]);
  });

  it('reads rows and days in another way', () => {
    const passes = bsFilterPredicate<[string]>(
      all({ field: 'day', op: 'gt', value: 'mon' }),
      FIELDS,
      { read: ([day]) => day, toDay: (value) => ['mon', 'tue'].indexOf(value as string) },
    );
    expect(passes(['tue'])).toBe(true);
    expect(passes(['mon'])).toBe(false);
  });
});

it('tells whether a filter is complete', () => {
  const done = { field: 'tons', op: 'lt', value: 0 } as const;
  expect(bsFilterIsComplete(all())).toBe(true);
  expect(bsFilterIsComplete(all(done, any(done)))).toBe(true);
  expect(bsFilterIsComplete(all({ field: 'name', op: 'empty' }))).toBe(true);
  expect(bsFilterIsComplete(all({ field: 'open', op: 'eq', value: false }))).toBe(true);
  for (const [op, value] of [
    ['lt', null],
    ['contains', '  '],
    ['in', []],
    ['between', [1, null]],
    ['between', 1],
  ] as const) {
    expect(bsFilterIsComplete(all(done, any({ field: 'tons', op, value })))).toBe(false);
  }
});

it('reads what a server may make of it', () => {
  // One class for rules and for groups there.
  const rule = { field: 'tons', op: 'lt', value: 0, logic: null, rules: null };
  const filter = { logic: 'and', rules: [rule] } as unknown as BsFilterGroup;
  expect(bsFilterIsComplete(filter)).toBe(true);
  expect(bsFilterPredicate(filter, FIELDS)({ tons: -1 })).toBe(true);
  expect(bsFilterPredicate(filter, FIELDS)({ tons: 1 })).toBe(false);
  for (const nothing of [{}, { logic: 'and', rules: null }, null] as unknown as BsFilterGroup[]) {
    expect(bsFilterIsComplete(nothing)).toBe(true);
    expect(bsFilterPredicate(nothing, FIELDS)({})).toBe(true);
  }
});
