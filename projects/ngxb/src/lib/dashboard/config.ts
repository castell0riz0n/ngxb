import { ɵinjectBsConfig } from '@whiteink/ngxb';

/** All texts of a dashboard. Columns and rows count from 1. */
export interface BsDashboardLabels {
  customize: string;
  done: string;
  add: string;
  undo: string;
  redo: string;
  reset: string;
  /** What is asked before all is as it was at first. */
  resetTitle: string;
  resetMessage: string;
  saving: string;
  saved: string;
  saveFailed: string;
  retry: string;
  loadFailed: string;
  /** The names of a widget's buttons. */
  move: (title: string) => string;
  actions: (title: string) => string;
  maximize: (title: string) => string;
  restore: (title: string) => string;
  settings: (title: string) => string;
  /** How to use the button that moves a widget, read after its name. */
  instructions: string;
  /** The menu of a widget, and the buttons that move it without dragging. */
  moveOrResize: string;
  openSettings: string;
  collapse: string;
  expand: string;
  remove: string;
  up: string;
  down: string;
  start: string;
  end: string;
  wider: string;
  narrower: string;
  taller: string;
  shorter: string;
  close: string;
  /** What can be added. */
  picker: string;
  pickerEmpty: string;
  /** Read out after something has happened. */
  moved: (title: string, column: number, row: number) => string;
  resized: (title: string, cols: number, rows: number) => string;
  ordered: (title: string, place: number, total: number) => string;
  blocked: (title: string) => string;
  cancelled: (title: string) => string;
  added: (title: string) => string;
  removed: (title: string) => string;
}

export interface BsDashboardConfig {
  labels?: Partial<BsDashboardLabels>;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    dashboard?: BsDashboardConfig;
  }
}

const DEFAULT_LABELS: BsDashboardLabels = {
  customize: 'Customize',
  done: 'Done',
  add: 'Add widget',
  undo: 'Undo',
  redo: 'Redo',
  reset: 'Reset',
  resetTitle: 'Reset the dashboard?',
  resetMessage: 'All widgets go back to where they were at first, with their first settings.',
  saving: 'Saving…',
  saved: 'Saved',
  saveFailed: 'Not saved.',
  retry: 'Try again',
  loadFailed: 'Your own layout could not be loaded. This is the usual one.',
  move: (title) => `Move ${title}`,
  actions: (title) => `Actions for ${title}`,
  maximize: (title) => `Maximize ${title}`,
  restore: (title) => `Restore ${title}`,
  settings: (title) => `Settings of ${title}`,
  instructions: 'The arrow keys move it, and with Shift they change its size.',
  moveOrResize: 'Move or resize',
  openSettings: 'Settings',
  collapse: 'Collapse',
  expand: 'Expand',
  remove: 'Remove',
  up: 'Up',
  down: 'Down',
  start: 'Towards the start',
  end: 'Towards the end',
  wider: 'Wider',
  narrower: 'Narrower',
  taller: 'Taller',
  shorter: 'Shorter',
  close: 'Close',
  picker: 'Add a widget',
  pickerEmpty: 'All widgets are on the dashboard.',
  moved: (title, column, row) => `${title}: column ${column}, row ${row}.`,
  resized: (title, cols, rows) => `${title}: ${cols} columns wide, ${rows} rows tall.`,
  ordered: (title, place, total) => `${title}: place ${place} of ${total}.`,
  blocked: (title) => `${title} cannot go further.`,
  cancelled: (title) => `${title} is back where it was.`,
  added: (title) => `${title} is on the dashboard.`,
  removed: (title) => `${title} is gone from the dashboard.`,
};

/** Call in an injection context. */
export const injectLabels = (): BsDashboardLabels => ({
  ...DEFAULT_LABELS,
  ...ɵinjectBsConfig().dashboard?.labels,
});
