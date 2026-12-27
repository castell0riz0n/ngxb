import type { BsMarkdownLabels } from './types';

export const LABELS: BsMarkdownLabels = {
  copyCode: 'Copy the code',
  anchor: (heading) => `Link to ${heading}`,
  zoom: (alt) => (alt ? `Show ${alt} larger` : 'Show the picture larger'),
  close: 'Close',
  task: (isDone) => (isDone ? 'Done' : 'To do'),
  callouts: {
    note: 'Note',
    tip: 'Tip',
    important: 'Important',
    warning: 'Warning',
    caution: 'Caution',
  },
};
