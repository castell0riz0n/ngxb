import type { BsGridNumberOperator } from './query';

export interface BsGridLabels {
  /** The field that looks in all columns. */
  search: string;
  /** The name of a filter for screen readers. */
  filter: (header: string) => string;
  clearFilter: string;
  /** How to compare numbers, for screen readers. */
  comparison: string;
  operators: Record<BsGridNumberOperator, string>;
  /** The two fields of `between`. */
  from: string;
  to: string;
  yes: string;
  no: string;
  /** There are no rows, or none that pass the filters. */
  empty: string;
}

export interface BsGridConfig {
  /** Such as `'de-DE'`. Default is Angular's `LOCALE_ID`. */
  locale?: string;
  labels?: Partial<BsGridLabels>;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    grid?: BsGridConfig;
  }
}

export const DEFAULT_LABELS: BsGridLabels = {
  search: 'Search',
  filter: (header) => `Filter ${header}`,
  clearFilter: 'Clear filter',
  comparison: 'Comparison',
  operators: {
    eq: '=',
    ne: '≠',
    lt: '<',
    lte: '≤',
    gt: '>',
    gte: '≥',
    between: '↔',
  },
  from: 'From',
  to: 'To',
  yes: 'Yes',
  no: 'No',
  empty: 'No items',
};
