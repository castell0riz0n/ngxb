import { ɵnormalize } from '@whiteink/ngxb';

export type BsFilterType = 'text' | 'number' | 'date' | 'boolean' | 'select' | 'multiselect';

export type BsFilterOperator =
  | 'contains'
  | 'notContains'
  | 'startsWith'
  | 'endsWith'
  | 'eq'
  | 'ne'
  | 'lt'
  | 'lte'
  | 'gt'
  | 'gte'
  | 'between'
  | 'in'
  | 'notIn'
  | 'empty'
  | 'notEmpty';

export interface BsFilterOption {
  value: unknown;
  label: string;
}

/** Something that people can filter by. */
export interface BsFilterField {
  /** What stands in the rules, such as the name of a property. */
  name: string;
  /** What people read. */
  label: string;
  /** A `select` has one of its options, a `multiselect` has a list of them. */
  type: BsFilterType;
  options?: readonly BsFilterOption[];
  /** Which ways to compare it has, the first one for a new rule. Default are all of its type. */
  operators?: readonly BsFilterOperator[];
}

export interface BsFilterRule {
  field: string;
  op: BsFilterOperator;
  /** Two of them for `between`, a list for `in` and `notIn`, and none for `empty` and `notEmpty`. */
  value?: unknown;
}

/** Rules that all have to fit, or one of them. It is plain, so it can be kept as JSON. */
export interface BsFilterGroup {
  logic: 'and' | 'or';
  rules: readonly (BsFilterGroup | BsFilterRule)[];
}

const ORDER = ['eq', 'ne', 'lt', 'lte', 'gt', 'gte', 'between'] as const;

export const OPERATORS: Record<BsFilterType, readonly BsFilterOperator[]> = {
  text: ['contains', 'notContains', 'startsWith', 'endsWith', 'eq', 'ne', 'empty', 'notEmpty'],
  number: [...ORDER, 'empty', 'notEmpty'],
  date: [...ORDER, 'empty', 'notEmpty'],
  boolean: ['eq', 'empty', 'notEmpty'],
  select: ['eq', 'ne', 'in', 'notIn', 'empty', 'notEmpty'],
  multiselect: ['in', 'notIn', 'empty', 'notEmpty'],
};

/** What a server sends may have `rules: null` in a rule, or lack them in the outer group. */
export const isGroup = (
  rule: BsFilterGroup | BsFilterRule | null | undefined,
): rule is BsFilterGroup => Array.isArray((rule as BsFilterGroup | null | undefined)?.rules);

export const hasNoValue = (op: BsFilterOperator) => op === 'empty' || op === 'notEmpty';

export const isBlank = (value: unknown): boolean =>
  value == null ||
  (typeof value === 'string' && !value.trim()) ||
  (Array.isArray(value) && !value.length);

export function isCompleteRule({ op, value }: BsFilterRule): boolean {
  if (hasNoValue(op)) return true;
  if (op !== 'between') return !isBlank(value);
  return Array.isArray(value) && value.length === 2 && !value.some(isBlank);
}

/** Whether every rule has what it needs to compare. */
export function bsFilterIsComplete(group: BsFilterGroup): boolean {
  if (!isGroup(group)) return true;
  return group.rules.every((rule) =>
    isGroup(rule) ? bsFilterIsComplete(rule) : isCompleteRule(rule),
  );
}

export interface BsFilterPredicateOptions<T> {
  /** Reads a field of a row. Default is the property of that name. */
  read?: (row: T, field: string) => unknown;
  /**
   * A number for a day, the later the higher, or `null` for no day. Default is for a `Date` and for
   * texts that begin with `YYYY-MM-DD`.
   */
  toDay?: (value: unknown) => number | null;
}

/**
 * Makes a function that tells whether a row fits. Rules that are not complete, or whose field is not
 * there, do not count, and without any rule every row fits. Texts are alike whatever their case and
 * accents.
 */
export function bsFilterPredicate<T>(
  group: BsFilterGroup,
  fields: readonly BsFilterField[],
  options: BsFilterPredicateOptions<T> = {},
): (row: T) => boolean {
  const { read = (row, field) => (row as Record<string, unknown>)[field], toDay = dayOf } = options;
  const types = new Map(fields.map(({ name, type }) => [name, type]));

  const testOf = (rule: BsFilterRule) => {
    const type = types.get(rule.field);
    if (!type || !OPERATORS[type].includes(rule.op) || !isCompleteRule(rule)) return null;
    const test = testValue(type, rule.op, rule.value, toDay);
    return test && ((row: T) => test(read(row, rule.field)));
  };
  const testAll = ({ logic, rules }: BsFilterGroup): ((row: T) => boolean) | null => {
    const tests = rules
      .map((rule) => (isGroup(rule) ? testAll(rule) : testOf(rule)))
      .filter((test) => test !== null);
    if (!tests.length) return null;
    return logic === 'or'
      ? (row) => tests.some((test) => test(row))
      : (row) => tests.every((test) => test(row));
  };
  return (isGroup(group) && testAll(group)) || (() => true);
}

type Test = (value: unknown) => boolean;

/** Those that fit whatever does not fit the other one, also where there is no value. */
const OPPOSITE: Partial<Record<BsFilterOperator, BsFilterOperator>> = {
  ne: 'eq',
  notIn: 'in',
  notContains: 'contains',
  notEmpty: 'empty',
};

function testValue(
  type: BsFilterType,
  op: BsFilterOperator,
  wanted: unknown,
  toDay: (value: unknown) => number | null,
): Test | null {
  const opposite = OPPOSITE[op];
  if (opposite) {
    const test = testValue(type, opposite, wanted, toDay);
    return test && ((value) => !test(value));
  }
  if (op === 'empty') return isBlank;
  if (type === 'boolean') return (value) => !!value === wanted;
  if (type === 'select' || type === 'multiselect') {
    const all = new Set([wanted].flat());
    return (value) => [value].flat().some((one) => all.has(one));
  }
  if (type === 'text') {
    const text = textOf(wanted);
    if (op === 'startsWith') return (value) => textOf(value).startsWith(text);
    if (op === 'endsWith') return (value) => textOf(value).endsWith(text);
    if (op === 'eq') return (value) => textOf(value) === text;
    return (value) => textOf(value).includes(text);
  }
  const place = type === 'date' ? toDay : (value: unknown) => (isBlank(value) ? null : +value!);
  const ends = [wanted].flat().map(place);
  if (ends.some((end) => end === null || Number.isNaN(end))) return null;
  const [first, last = first] = ends as number[];
  return (value) => {
    const at = place(value);
    if (at === null) return false;
    if (op === 'lt') return at < first;
    if (op === 'lte') return at <= first;
    if (op === 'gt') return at > first;
    if (op === 'gte') return at >= first;
    return at >= Math.min(first, last) && at <= Math.max(first, last);
  };
}

const textOf = (value: unknown) => ɵnormalize(String(value ?? '').trim());

function dayOf(value: unknown): number | null {
  if (value instanceof Date) {
    const day = value.getFullYear() * 10_000 + value.getMonth() * 100 + value.getDate();
    return Number.isNaN(day) ? null : day;
  }
  const [, year, month, day] = /^(\d{4})-(\d\d)-(\d\d)/.exec(String(value ?? '')) ?? [];
  return year ? +year * 10_000 + (+month - 1) * 100 + +day : null;
}

/** The whole filter, with something else in place of the group that the path leads to. */
export function changeGroup(
  root: BsFilterGroup,
  [index, ...rest]: readonly number[],
  change: (group: BsFilterGroup) => BsFilterGroup,
): BsFilterGroup {
  if (index === undefined) return change(root);
  return {
    ...root,
    rules: root.rules.map((rule, i) =>
      i === index && isGroup(rule) ? changeGroup(rule, rest, change) : rule,
    ),
  };
}

/** The rule with another way to compare. It keeps of its value what still makes sense. */
export function withOperator(
  rule: BsFilterRule,
  op: BsFilterOperator,
  type: BsFilterType,
): BsFilterRule {
  const { field, value } = rule;
  if (hasNoValue(op)) return { field, op };
  const values = [value].flat().filter((one) => !isBlank(one));
  if (op === 'between') return { field, op, value: [values[0] ?? null, values[1] ?? null] };
  if (op === 'in' || op === 'notIn') return { field, op, value: values };
  return { field, op, value: values[0] ?? (type === 'text' ? '' : null) };
}
