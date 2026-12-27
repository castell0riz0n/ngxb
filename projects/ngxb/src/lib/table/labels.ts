import type { BsAppearance } from '@whiteink/ngxb';
import type { BsGridNumberOperator } from './query';

/** How much room the rows have. */
export type BsGridDensity = 'compact' | 'comfortable' | 'spacious';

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
  columns: string;
  density: string;
  densities: Record<BsGridDensity, string>;
  export: string;
  loading: string;
  error: string;
  retry: string;
  /** The box in the head. */
  selectPage: string;
  /** The box and the button of a row, whose number is written as in the grid. */
  selectRow: (row: string) => string;
  details: (row: string) => string;
  /** For screen readers, what pressing a cell does. */
  edit: string;
  /** The name of a cell to edit that has no value. */
  emptyCell: (header: string) => string;
  save: string;
  cancel: string;
  /** The head of a group, whose number of rows is written as in the grid. */
  group: (header: string, value: string, count: string) => string;
  /** The group of the rows that have no value. */
  noGroup: string;
  /** The head of the row with the totals. */
  total: string;
  /** The name of the menu of a column. */
  columnMenu: (header: string) => string;
  moveStart: string;
  moveEnd: string;
  narrower: string;
  wider: string;
  fit: string;
  hide: string;
}

export interface BsGridConfig {
  /** Such as `'de-DE'`. Default is the `locale` of the app. */
  locale?: string;
  labels?: Partial<BsGridLabels>;
  /** Default `'default'`. */
  appearance?: BsAppearance;
  tableClass?: string;
  headerClass?: string;
  footerClass?: string;
  toolbarClass?: string;
  rowClass?: string;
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
  columns: 'Columns',
  density: 'Density',
  densities: { compact: 'Compact', comfortable: 'Comfortable', spacious: 'Spacious' },
  export: 'Export',
  loading: 'Loading',
  error: 'The rows could not be loaded.',
  retry: 'Try again',
  selectPage: 'Select all rows of this page',
  selectRow: (row) => `Select row ${row}`,
  details: (row) => `Details of row ${row}`,
  edit: 'Edit',
  emptyCell: (header) => `${header}, empty`,
  save: 'Save',
  cancel: 'Cancel',
  group: (header, value, count) => `${header}: ${value} (${count})`,
  noGroup: 'None',
  total: 'Total',
  columnMenu: (header) => `Column ${header}`,
  moveStart: 'Move towards the start',
  moveEnd: 'Move towards the end',
  narrower: 'Narrower',
  wider: 'Wider',
  fit: 'As wide as its text',
  hide: 'Hide this column',
};
