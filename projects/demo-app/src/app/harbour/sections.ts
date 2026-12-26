import type { Type } from '@angular/core';

export interface HarbourSection {
  id: string;
  title: string;
  description: string;
  /** The entry points that the page uses. Each is marked in its template with `data-part`. */
  parts: string[];
  load: () => Promise<Type<unknown>>;
}

/** The pages of the harbour. Also read by scripts/pages.mjs and scripts/check-server.mjs. */
export const SECTIONS: HarbourSection[] = [
  {
    id: 'harbour',
    title: 'Quay today',
    description: 'The ships at the quay, and how much water they have. Move the time and look.',
    parts: [
      'range',
      'sparkline',
      'countdown',
      'progress',
      'sortable',
      'avatar',
      'button',
      'toast',
      'alert',
      'drawer',
    ],
    load: () => import('./quay/quay').then((module) => module.Quay),
  },
  {
    id: 'harbour/berths',
    title: 'Berth plan',
    description: 'Which ship is where and when. Pull one, or change it in the fields beside it.',
    parts: ['splitter', 'timeline', 'context-menu', 'select', 'datepicker', 'time-input', 'toast'],
    load: () => import('./berths/berths').then((module) => module.Berths),
  },
  {
    id: 'harbour/manifest',
    title: 'Manifest',
    description: 'All cargo in one table, with a look of its own and rows that stand out.',
    parts: ['table', 'select', 'copy-button', 'button', 'empty-state', 'toast'],
    load: () => import('./manifest/manifest').then((module) => module.Manifest),
  },
  {
    id: 'harbour/declare',
    title: 'Declare arrival',
    description: 'A ship says that it comes, in three steps, with papers and a code.',
    parts: [
      'stepper',
      'mask',
      'combobox',
      'datepicker',
      'time-input',
      'money-input',
      'file-upload',
      'otp-input',
      'toast',
    ],
    load: () => import('./declare/declare').then((module) => module.Declare),
  },
];
