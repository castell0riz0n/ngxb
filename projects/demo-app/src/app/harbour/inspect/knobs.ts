/** A CSS variable of the library that can be tried on the page. */
export interface Knob {
  name: string;
  variable: string;
  /** Where it stands before anyone moves it: `#rrggbb`, or a number of `unit`. */
  start: string;
  /** Only for lengths. */
  range?: { min: number; max: number; step: number; unit: 'rem' | 'px' };
}

const rem = (min: number, max: number) => ({ min, max, step: 0.125, unit: 'rem' as const });

/** For each part, the element to set them on, and at most four that show what is possible. */
export const KNOBS: Record<string, { selector: string; knobs: Knob[] }> = {
  countdown: {
    selector: 'bs-countdown',
    knobs: [
      { name: 'Cards', variable: '--ngxb-countdown-card-bg', start: '#ffe066' },
      {
        name: 'Numbers',
        variable: '--ngxb-countdown-number-size',
        start: '1.75',
        range: rem(1, 3),
      },
      { name: 'Gap', variable: '--ngxb-countdown-gap', start: '0.5', range: rem(0, 2) },
      { name: 'Corners', variable: '--ngxb-countdown-card-radius', start: '0.5', range: rem(0, 2) },
    ],
  },
  sparkline: {
    selector: 'bs-sparkline',
    knobs: [
      { name: 'Colour', variable: '--ngxb-sparkline-color', start: '#0a45c9' },
      {
        name: 'Line',
        variable: '--ngxb-sparkline-width',
        start: '2',
        range: { min: 1, max: 8, step: 1, unit: 'px' },
      },
    ],
  },
  splitter: {
    selector: 'bs-splitter',
    knobs: [
      { name: 'Bar', variable: '--ngxb-splitter-color', start: '#0a45c9' },
      { name: 'Room', variable: '--ngxb-splitter-size', start: '0.75', range: rem(0.25, 3) },
    ],
  },
  table: {
    selector: 'bs-data-grid',
    knobs: [
      { name: 'Head', variable: '--ngxb-data-grid-header-bg', start: '#dbe6ff' },
      { name: 'Every second row', variable: '--ngxb-data-grid-row-stripe-bg', start: '#eef2f8' },
      { name: 'Row under the mouse', variable: '--ngxb-data-grid-row-hover-bg', start: '#fff3bf' },
      { name: 'Room', variable: '--ngxb-data-grid-cell-padding-x', start: '0.5', range: rem(0, 2) },
    ],
  },
  timeline: {
    selector: 'bs-timeline',
    knobs: [
      { name: 'Items', variable: '--ngxb-timeline-item-bg', start: '#ffe066' },
      { name: 'Lines', variable: '--ngxb-timeline-dependency-color', start: '#e08a1e' },
      { name: 'Hours', variable: '--ngxb-timeline-slot-size', start: '3', range: rem(1.5, 8) },
      { name: 'Rows', variable: '--ngxb-timeline-row-size', start: '2.5', range: rem(1.5, 5) },
    ],
  },
};
