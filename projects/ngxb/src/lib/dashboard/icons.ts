import { ɵTOOL_ICONS } from '@whiteink/ngxb';

const dot = (x: number, y: number) => `M${x - 0.4} ${y}a.4.4 0 1 0 .8 0 .4.4 0 1 0-.8 0`;

/** In a box of 16. Those that point somewhere are mirrored from right to left. */
export const ICONS = {
  undo: ɵTOOL_ICONS['undo'],
  redo: ɵTOOL_ICONS['redo'],
  maximize: ɵTOOL_ICONS['fullscreen'],
  restore: ɵTOOL_ICONS['fullscreenExit'],
  add: 'M8 3v10M3 8h10',
  reset: 'M3 3v3.5h3.5M3.2 6.3A5.2 5.2 0 1 1 3 9.5',
  grip: [3.5, 8, 12.5].map((y) => dot(6, y) + dot(10, y)).join(''),
  more: [3, 8, 13].map((y) => dot(8, y)).join(''),
  settings:
    'M2 4.5h6M12 4.5h2M2 11.5h2M8 11.5h6M8 4.5a2 2 0 1 0 4 0 2 2 0 1 0-4 0M4 11.5a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  lock: 'M4 7.5h8v6H4zM5.5 7.5V5a2.5 2.5 0 0 1 5 0v2.5',
  up: 'M8 13V3M4 7l4-4 4 4',
  down: 'M8 3v10M4 9l4 4 4-4',
  start: 'M13 8H3M7 4 3 8l4 4',
  end: 'M3 8h10M9 4l4 4-4 4',
  wider: 'M2 3v10M5 8h9M11 5l3 3-3 3',
  narrower: 'M2 3v10M14 8H5M8 5 5 8l3 3',
  taller: 'M3 2h10M8 5v9M5 11l3 3 3-3',
  shorter: 'M3 2h10M8 14V5M5 8l3-3 3 3',
} as const;
