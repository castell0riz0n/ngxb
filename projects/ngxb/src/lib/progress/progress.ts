import {
  booleanAttribute,
  Component,
  Directive,
  inject,
  input,
  numberAttribute,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { BsProgressBase } from './value';

export type BsProgressLabel = 'none' | 'inside' | 'end' | 'top';

/** Holds several `bs-progress`, one after the other. Each is as wide as its value. */
@Directive({ selector: 'bs-progress-stacked', host: { class: 'progress-stacked' } })
export class BsProgressStacked {}

/** A bar that tells how much of something is done. */
@Component({
  selector: 'bs-progress',
  imports: [NgTemplateOutlet],
  template: `
    <ng-template #bar>
      <div
        class="progress-bar"
        [class]="variant() ? 'theme-' + variant() : ''"
        [class.progress-bar-striped]="striped() || part() === null"
        [class.progress-bar-animated]="animated() || part() === null"
        [style.width.%]="isStacked ? null : (part() ?? 1) * 100"
      >
        @if (label() === 'inside') {
          <bdi>{{ text() }}</bdi>
        }
      </div>
    </ng-template>
    @if (isStacked) {
      <ng-container [ngTemplateOutlet]="bar" />
    } @else {
      @if (label() === 'end' || label() === 'top') {
        <span class="label"
          ><bdi>{{ text() }}</bdi></span
        >
      }
      <div class="progress"><ng-container [ngTemplateOutlet]="bar" /></div>
    }
  `,
  host: {
    '[class.in-stack]': 'isStacked',
    '[class.has-top]': 'label() === "top"',
    '[style.width.%]': 'isStacked ? (part() ?? 1) * 100 : null',
  },
  styles: `
    :host {
      display: flex;
      flex-direction: row-reverse;
      gap: 0.5rem;
      align-items: center;
    }
    :host(.has-top) {
      flex-direction: column;
      gap: 0.25rem;
      align-items: stretch;
    }
    :host(.in-stack) {
      align-items: stretch;
      transition: var(--bs-progress-bar-transition);
    }
    .progress,
    :host(.in-stack) .progress-bar {
      flex: 1;
    }
    .label {
      /* Wide enough for 100%, so that the bar keeps its length. */
      min-inline-size: 5ch;
      font-size: var(--bs-font-size-sm);
      font-variant-numeric: tabular-nums;
      text-align: end;
    }
    :host(.has-top) .progress {
      flex: none;
    }
    @media (prefers-reduced-motion: reduce) {
      :host(.in-stack) {
        transition: none;
      }
    }
  `,
})
export class BsProgress extends BsProgressBase {
  /** The value when all is done. */
  readonly max = input(100, {
    transform: (value: unknown) => Math.max(numberAttribute(value, 100), 0),
  });
  /** A color of Bootstrap, such as `success`. */
  readonly variant = input<string>();
  readonly striped = input(false, { transform: booleanAttribute });
  /** Lets the stripes move. */
  readonly animated = input(false, { transform: booleanAttribute });
  /** Where the number stands. Inside, a short bar cuts it off. */
  readonly label = input<BsProgressLabel>('none');
  /** Writes the number, also for screen readers. Default is a percentage. */
  readonly formatter = input<(value: number, max: number) => string>();

  protected readonly limit = this.max;
  protected readonly isStacked = !!inject(BsProgressStacked, { optional: true });

  protected override write(value: number): string {
    return this.formatter()?.(value, this.max()) ?? super.write(value);
  }
}
