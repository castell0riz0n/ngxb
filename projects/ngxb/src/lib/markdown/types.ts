import type { InputSignal, Type } from '@angular/core';
import type { SafeHtml } from '@angular/platform-browser';

export type BsMarkdownDir = 'auto' | 'ltr' | 'rtl';

/** `'escape'` shows HTML in a text as text. `'sanitize'` draws what Angular's sanitizer leaves. */
export type BsMarkdownHtml = 'escape' | 'sanitize';

export type BsMarkdownCallout = 'note' | 'tip' | 'important' | 'warning' | 'caution';

/** One line of a table of contents. */
export interface BsMarkdownHeading {
  id: string;
  level: 1 | 2 | 3 | 4 | 5 | 6;
  text: string;
}

/**
 * HTML that is drawn in the text. Angular sanitizes a `string`, which takes away styles and SVG.
 * For `SafeHtml`, from `DomSanitizer.bypassSecurityTrustHtml`, the app answers itself.
 */
export type BsMarkdownDrawn = string | SafeHtml;

/** Colours code. `null` leaves it plain. On a server, only what comes without a Promise counts. */
export type BsMarkdownHighlightFn = (
  code: string,
  lang: string,
) => BsMarkdownDrawn | null | Promise<BsMarkdownDrawn | null>;

/** Draws a formula, in a line or as a block of its own. */
export type BsMarkdownMathFn = (
  tex: string,
  isBlock: boolean,
) => BsMarkdownDrawn | Promise<BsMarkdownDrawn>;

/** A component of the app for one language of code, such as `mermaid`. */
export interface BsMarkdownBlock {
  readonly code: InputSignal<string>;
  readonly lang: InputSignal<string>;
}

export interface BsMarkdownLabels {
  copyCode: string;
  anchor: (heading: string) => string;
  zoom: (alt: string) => string;
  /** In the dialog with a picture. */
  close: string;
  task: (isDone: boolean) => string;
  callouts: Record<BsMarkdownCallout, string>;
}

export interface BsMarkdownConfig {
  highlight?: BsMarkdownHighlightFn;
  /** Without it, `$x$` is only text. */
  math?: BsMarkdownMathFn;
  /** By the language after the three backticks. */
  blocks?: Record<string, Type<BsMarkdownBlock>>;
  /** Where links to other sites open. */
  linkTarget?: '_blank';
  labels?: Partial<BsMarkdownLabels>;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    markdown?: BsMarkdownConfig;
  }
}
