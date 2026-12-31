import type { BsFilterOperator } from './filter';

export interface BsFilterBuilderLabels {
  /** The names of the two radio buttons of a group. */
  and: string;
  or: string;
  /** What screen readers hear of a rule and of a group in a group, from 1. */
  rule: (n: number) => string;
  group: (n: number) => string;
  field: string;
  operator: string;
  value: string;
  /** The two values of `between`. */
  from: string;
  to: string;
  yes: string;
  no: string;
  operators: Record<BsFilterOperator, string>;
  /** In place of these, for days. */
  dateOperators: Partial<Record<BsFilterOperator, string>>;
  addRule: string;
  addGroup: string;
  removeRule: (n: number) => string;
  removeGroup: (n: number) => string;
  /** What screen readers hear after that. */
  removed: string;
}

export interface BsFilterBuilderConfig {
  labels?: Partial<BsFilterBuilderLabels>;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    filterBuilder?: BsFilterBuilderConfig;
  }
}

export const DEFAULT_LABELS: BsFilterBuilderLabels = {
  and: 'All of these',
  or: 'Any of these',
  rule: (n) => `Rule ${n}`,
  group: (n) => `Group ${n}`,
  field: 'Field',
  operator: 'Comparison',
  value: 'Value',
  from: 'From',
  to: 'To',
  yes: 'Yes',
  no: 'No',
  operators: {
    contains: 'contains',
    notContains: 'does not contain',
    startsWith: 'starts with',
    endsWith: 'ends with',
    eq: 'is',
    ne: 'is not',
    lt: 'is less than',
    lte: 'is at most',
    gt: 'is more than',
    gte: 'is at least',
    between: 'is between',
    in: 'is any of',
    notIn: 'is none of',
    empty: 'is empty',
    notEmpty: 'is not empty',
  },
  dateOperators: {
    lt: 'is before',
    lte: 'is on or before',
    gt: 'is after',
    gte: 'is on or after',
  },
  addRule: 'Add a rule',
  addGroup: 'Add a group',
  removeRule: (n) => `Remove rule ${n}`,
  removeGroup: (n) => `Remove group ${n}`,
  removed: 'Removed',
};
