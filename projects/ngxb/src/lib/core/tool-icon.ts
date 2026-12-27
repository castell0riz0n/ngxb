import { Component, input } from '@angular/core';

const SIGN = 'M7.5 9V2.5M10 9V2.5M11.5 2.5H6.75a2 2 0 0 0 0 4h.75M3 12.5h10';
const FRAME = 'M2 3h12v10H2z';
const LINES = 'M7 4h7M7 8h7M7 12h7';

/** In a box of 16. Both editors have these. */
export const ɵTOOL_ICONS: Record<string, string> = {
  undo: 'M6 3 3 6l3 3M3 6h6.5a3.5 3.5 0 0 1 0 7H6',
  redo: 'm10 3 3 3-3 3M13 6H6.5a3.5 3.5 0 0 0 0 7H10',
  heading: 'M4 3v10M12 3v10M4 8h8',
  bold: 'M5 3h3.5a2.5 2.5 0 0 1 0 5H5zM5 8h4.25a2.5 2.5 0 0 1 0 5H5zM5.8 3v10',
  italic: 'M7 3h5M4 13h5M9.5 3l-3 10',
  strike:
    'M2.5 8h11M11.5 5C11 3.7 9.8 3 8 3 6 3 4.5 4 4.5 5.5 4.5 6.6 5.2 7.4 6.5 8M4.3 10.8C4.7 12.2 6 13 8 13c2.2 0 3.7-1 3.7-2.7 0-.9-.3-1.7-1-2.3',
  code: 'm5.5 4-4 4 4 4M10.5 4l4 4-4 4',
  codeBlock: `${FRAME}M6.5 6l-2 2 2 2M9.5 6l2 2-2 2`,
  quote: 'M3 3v10M6.5 5H13M6.5 8H13M6.5 11h4',
  bulletList: `${LINES}M2.5 4a.5.5 0 1 0 1 0 .5.5 0 1 0-1 0M2.5 8a.5.5 0 1 0 1 0 .5.5 0 1 0-1 0M2.5 12a.5.5 0 1 0 1 0 .5.5 0 1 0-1 0`,
  orderedList: `${LINES}M2.2 3.2 3.5 2.5V6M2 10.7c.3-1 2.1-.9 2.1.2 0 .9-2.1 1.4-2.1 2.6h2.2`,
  taskList: `${LINES}M1.8 4l1 1 1.9-2.2M1.8 8l1 1 1.9-2.2M1.8 12l1 1 1.9-2.2`,
  link: 'm6.5 9.5 3-3M7.5 4.5l1.3-1.3a2.8 2.8 0 0 1 4 4L11.5 8.5M8.5 11.5l-1.3 1.3a2.8 2.8 0 0 1-4-4L4.5 7.5',
  image: `${FRAME}M2 11l3.5-3.5 3 3 2-2L14 12M10.5 5.5a.75.75 0 1 0 1.5 0 .75.75 0 1 0-1.5 0`,
  table: `${FRAME}M2 6.3h12M2 9.7h12M6 3v10M10 3v10`,
  rule: 'M2 8h12',
  dirLtr: `${SIGN}m-2-2 2 2-2 2`,
  dirRtl: `${SIGN}M5 10.5l-2 2 2 2`,
  dirAuto: `${SIGN}m-2-2 2 2-2 2M5 10.5l-2 2 2 2`,
  write: 'M11 2.5 13.5 5l-8 8H3v-2.5z',
  preview:
    'M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8zM6 8a2 2 0 1 0 4 0 2 2 0 1 0-4 0',
  split: `${FRAME}M8 3v10`,
  fullscreen: 'M2.5 6V2.5H6M10 2.5h3.5V6M13.5 10v3.5H10M6 13.5H2.5V10',
  fullscreenExit: 'M6 2.5V6H2.5M13.5 6H10V2.5M10 13.5V10h3.5M2.5 10H6v3.5',
};

/** The drawing on a button of an editor, or classes of an icon font in its place. */
@Component({
  selector: 'bs-tool-icon',
  template: `
    @if (font(); as classes) {
      <i [class]="classes"></i>
    } @else {
      <svg viewBox="0 0 16 16"><path [attr.d]="path()" /></svg>
    }
  `,
  host: { 'aria-hidden': 'true' },
  styles: `
    :host {
      display: inline-flex;
    }
    svg {
      inline-size: 1.125em;
      block-size: 1.125em;
      fill: none;
      stroke: currentcolor;
      stroke-width: 1.25;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
  `,
})
export class ɵBsToolIcon {
  readonly path = input.required<string>();
  readonly font = input<string>();
}
