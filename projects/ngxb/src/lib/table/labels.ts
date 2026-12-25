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
  loading: string;
  error: string;
  retry: string;
  /** The box in the head. */
  selectPage: string;
  /** The box and the button of a row, whose number is written as in the grid. */
  selectRow: (row: string) => string;
  details: (row: string) => string;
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
  loading: 'Loading',
  error: 'The rows could not be loaded.',
  retry: 'Try again',
  selectPage: 'Select all rows of this page',
  selectRow: (row) => `Select row ${row}`,
  details: (row) => `Details of row ${row}`,
};
