import { Component, computed, input, numberAttribute } from '@angular/core';

export type BsSkeletonShape = 'text' | 'circle' | 'rect' | 'card';
export type BsSkeletonAnimation = 'glow' | 'wave' | 'none';

/** A number, or an attribute that is only digits, means pixels. */
const length = (value: string | number | undefined): string | undefined =>
  /^[\d.]+$/.test(`${value}`) ? `${value}px` : (value as string) || undefined;

const range = (count: number): number[] => Array.from({ length: count }, (_, index) => index);

const FORCED_COLORS = `
  @media (forced-colors: active) {
    .placeholder {
      background: GrayText;
      opacity: 1;
      forced-color-adjust: none;
    }
  }
  :host(.placeholder-wave:dir(rtl)),
  .placeholder-wave:dir(rtl) {
    animation-direction: reverse;
  }
`;

/** Stands where something is still loading. Set `aria-busy` on what it stands in. */
@Component({
  selector: 'bs-skeleton',
  template: `
    @if (shape() !== 'text') {
      <span class="placeholder shape"></span>
    }
    @if (shape() === 'text' || shape() === 'card') {
      @for (line of rows(); track line) {
        <span class="placeholder line"></span>
      }
    }
  `,
  host: {
    'aria-hidden': 'true',
    '[class]': '"is-" + shape() + (animation() === "none" ? "" : " placeholder-" + animation())',
    '[style.inline-size]': 'width()',
    '[style.--height]': 'height()',
  },
  styles: [
    `
      :host {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
        /* Its lines are empty, so without this it has no width in a row of a flex box. */
        inline-size: 100%;
      }
      :host(.is-circle) {
        flex: none;
        inline-size: 3rem;
        aspect-ratio: 1;
      }
      .shape {
        block-size: var(--height, 8rem);
      }
      :host(.is-circle) .shape {
        block-size: 100%;
        border-radius: 50%;
      }
      :host(.is-card) {
        padding-block-end: 1rem;
        border: var(--bs-border-width) solid var(--bs-border-color-translucent);
        border-radius: var(--bs-radius-7);
      }
      :host(.is-card) .shape {
        margin-block-end: 0.5rem;
        border-end-start-radius: 0;
        border-end-end-radius: 0;
      }
      :host(.is-card) .line {
        margin-inline: 1rem;
      }
      :host(.is-text) .line {
        block-size: var(--height);
      }
      /* The last of several, as in a paragraph. */
      .line:last-child:not(:first-child) {
        inline-size: 60%;
      }
    `,
    FORCED_COLORS,
  ],
})
export class BsSkeleton {
  readonly shape = input<BsSkeletonShape>('text');
  /** How many lines, in a text or a card. */
  readonly lines = input(undefined, {
    transform: (value: unknown) => (value == null ? undefined : numberAttribute(value, 1)),
  });
  /** Of the whole. A CSS length, or a number of pixels. */
  readonly width = input(undefined, { transform: length });
  /** Of the shape, the picture of a card, or each line of a text. A circle only has a width. */
  readonly height = input(undefined, { transform: length });
  readonly animation = input<BsSkeletonAnimation>('glow');

  protected readonly rows = computed(() =>
    range(this.lines() ?? (this.shape() === 'card' ? 3 : 1)),
  );
}

/** A row of a table that is still loading. */
@Component({
  selector: 'tr[bsSkeletonRow]',
  template: `
    @for (cell of cells(); track cell) {
      <td [class]="animation() === 'none' ? '' : 'placeholder-' + animation()">
        <span class="placeholder"></span>
      </td>
    }
  `,
  host: { 'aria-hidden': 'true' },
  styles: ['.placeholder { inline-size: 75%; }', FORCED_COLORS],
})
export class BsSkeletonRow {
  readonly columns = input(4, { transform: (value: unknown) => numberAttribute(value, 4) });
  readonly animation = input<BsSkeletonAnimation>('glow');

  protected readonly cells = computed(() => range(this.columns()));
}
