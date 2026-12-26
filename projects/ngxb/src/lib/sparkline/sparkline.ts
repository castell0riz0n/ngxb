import { Component, computed, input, numberAttribute } from '@angular/core';

const optionalNumber = (value: unknown) => (value == null ? undefined : numberAttribute(value));

/** The side of the drawing. The browser stretches it to the size of the element. */
const SIDE = 100;
/** How much of its place a bar fills. */
const BAR = 0.7;

/** How numbers went on, as a line or as bars, as small as a word. */
@Component({
  selector: 'bs-sparkline',
  template: `
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      @if (type() === 'bar') {
        @for (bar of bars(); track $index) {
          <rect
            [attr.x]="bar.x"
            [attr.y]="bar.y"
            [attr.width]="bar.width"
            [attr.height]="bar.height"
          />
        }
      } @else {
        <path class="line" [attr.d]="line()" />
        <path class="end" [attr.d]="end()" />
      }
    </svg>
  `,
  host: {
    '[attr.role]': "label() ? 'img' : null",
    '[attr.aria-label]': 'label() || null',
    '[attr.aria-hidden]': 'label() ? null : true',
  },
  styles: `
    :host {
      display: inline-block;
      inline-size: 6rem;
      block-size: 1.5em;
      vertical-align: middle;
      color: var(--ngxb-sparkline-color, var(--bs-theme-bg, var(--bs-primary-base)));
    }
    svg {
      display: block;
      inline-size: 100%;
      block-size: 100%;
      overflow: visible;
    }
    /* Time goes the way that people read. */
    svg:dir(rtl) {
      transform: scaleX(-1);
    }
    path {
      fill: none;
      stroke: currentcolor;
      stroke-width: var(--ngxb-sparkline-width, 2px);
      stroke-linecap: round;
      stroke-linejoin: round;
      vector-effect: non-scaling-stroke;
    }
    .end {
      stroke-width: calc(var(--ngxb-sparkline-width, 2px) * 3);
    }
    rect {
      fill: currentcolor;
    }
    @media (forced-colors: active) {
      :host {
        color: CanvasText;
      }
    }
  `,
})
export class BsSparkline {
  /** From the oldest to the newest. `null` leaves a gap. */
  readonly values = input.required<readonly (number | null)[]>();
  readonly type = input<'line' | 'bar'>('line');
  /** What stands at the bottom. Default: the least of them, and 0 for bars. */
  readonly min = input(undefined, { transform: optionalNumber });
  /** What stands at the top. Default: the most of them. */
  readonly max = input(undefined, { transform: optionalNumber });
  /**
   * What it says, such as `Visitors this week, from 12 to 40`. Without it, screen readers leave it
   * out: then the same has to stand beside it.
   */
  readonly label = input<string>(undefined, { alias: 'aria-label' });

  /** From 0 at the bottom to 1 at the top. */
  private readonly scale = computed(() => {
    const numbers = this.values().filter((value) => value !== null);
    const zero = this.type() === 'bar' ? [0] : [];
    const least = this.min() ?? Math.min(...numbers, ...zero);
    const most = this.max() ?? Math.max(...numbers, ...zero);
    // When all are the same, they stand in the middle.
    return (value: number) =>
      most > least ? Math.min(1, Math.max(0, (value - least) / (most - least))) : 0.5;
  });

  private readonly points = computed(() => {
    const values = this.values();
    const at = this.scale();
    return values.map(
      (value, index) =>
        value !== null && {
          x: short(values.length > 1 ? (index / (values.length - 1)) * SIDE : SIDE / 2),
          y: short((1 - at(value)) * SIDE),
        },
    );
  });
  protected readonly line = computed(() => {
    const points = this.points();
    return points
      .map((point, index) => {
        if (!point) return '';
        const isAlone = !points[index - 1] && !points[index + 1];
        // Without a length, only its round ends show.
        return `${points[index - 1] ? 'L' : 'M'}${point.x} ${point.y}${isAlone ? 'h0' : ''}`;
      })
      .join('');
  });
  /** A line without a length has only its round ends, which nothing stretches. */
  protected readonly end = computed(() => {
    const last = this.points().filter(Boolean).at(-1);
    return last ? `M${last.x} ${last.y}h0` : null;
  });

  protected readonly bars = computed(() => {
    const values = this.values();
    const at = this.scale();
    const place = SIDE / values.length;
    const zero = Math.min(1, Math.max(0, at(0)));
    return values.flatMap((value, index) => {
      if (value === null) return [];
      const [low, high] = [zero, at(value)].sort((a, b) => a - b);
      return {
        x: short((index + (1 - BAR) / 2) * place),
        y: short((1 - high) * SIDE),
        width: short(place * BAR),
        height: short((high - low) * SIDE),
      };
    });
  });
}

const short = (value: number) => Math.round(value * 100) / 100;
