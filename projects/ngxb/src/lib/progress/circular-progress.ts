import { booleanAttribute, Component, computed, input, numberAttribute } from '@angular/core';
import { BsProgressBase } from './value';

export type BsCircularProgressStatus = 'active' | 'success' | 'error' | 'muted';

/** A ring that fills. What stands in the tag takes the place of the number in its middle. */
@Component({
  selector: 'bs-circular-progress',
  template: `
    <svg
      [attr.viewBox]="'0 0 ' + size() + ' ' + size()"
      [class.turning]="isTurning()"
      aria-hidden="true"
    >
      <circle class="track" cx="50%" cy="50%" [attr.r]="radius()" />
      <circle
        class="arc"
        cx="50%"
        cy="50%"
        pathLength="100"
        [attr.r]="radius()"
        [style.stroke-dashoffset]="100 - filled() * 100"
        [style.visibility]="filled() ? null : 'hidden'"
      />
    </svg>
    <span class="middle">
      <ng-content>
        @if (signs[status()]; as sign) {
          <svg class="sign" viewBox="0 0 16 16" aria-hidden="true"><path [attr.d]="sign" /></svg>
        } @else if (showValue()) {
          {{ text() }}
        }
      </ng-content>
    </span>
  `,
  host: {
    '[class]': '"is-" + status()',
    '[style.--size.px]': 'size()',
    '[style.--stroke.px]': 'strokeWidth()',
  },
  styles: `
    :host {
      --color: var(--bs-primary-bg);
      position: relative;
      display: inline-grid;
      flex: none;
      place-items: center;
      inline-size: var(--size);
      block-size: var(--size);
      vertical-align: middle;
    }
    :host(.is-success) {
      --color: var(--bs-success-bg);
    }
    :host(.is-error) {
      --color: var(--bs-danger-bg);
    }
    :host(.is-muted) {
      --color: var(--bs-fg-3);
    }
    svg,
    .middle {
      grid-area: 1 / 1;
    }
    circle {
      fill: none;
      stroke-width: var(--stroke);
    }
    .track {
      stroke: var(--bs-bg-2);
    }
    .arc {
      stroke: var(--color);
      stroke-dasharray: 100;
      stroke-linecap: round;
      transform: rotate(-90deg);
      transform-origin: center;
      transition:
        stroke-dashoffset 0.3s ease,
        stroke 0.3s ease;
    }
    .turning {
      animation: turn 1s linear infinite;
    }
    @keyframes turn {
      to {
        transform: rotate(360deg);
      }
    }
    .middle {
      font-size: calc(var(--size) * 0.25);
      font-variant-numeric: tabular-nums;
      line-height: 1;
    }
    .sign {
      display: block;
      inline-size: calc(var(--size) * 0.45);
      fill: none;
      stroke: var(--color);
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
    @media (prefers-reduced-motion: reduce) {
      .arc {
        transition: none;
      }
      /* It still has to show that something happens. */
      .turning {
        animation: fade 2s ease-in-out infinite alternate;
      }
      @keyframes fade {
        to {
          opacity: 0.4;
        }
      }
    }
    @media (forced-colors: active) {
      .track {
        stroke: GrayText;
      }
      .arc {
        stroke: Highlight;
      }
      .sign {
        stroke: CanvasText;
      }
    }
  `,
})
export class BsCircularProgress extends BsProgressBase {
  /** In pixels. */
  readonly size = input(48, { transform: (value: unknown) => numberAttribute(value, 48) });
  readonly strokeWidth = input(4, { transform: (value: unknown) => numberAttribute(value, 4) });
  readonly status = input<BsCircularProgressStatus>('active');
  /** Whether the percentage stands in the middle. */
  readonly showValue = input(true, { transform: booleanAttribute });

  protected readonly limit = () => 100;
  protected readonly signs: Partial<Record<BsCircularProgressStatus, string>> = {
    success: 'M3.5 8.5l3 3 6-7',
    error: 'M8 3v6M8 12.5v.01',
  };
  protected readonly radius = computed(() => (this.size() - this.strokeWidth()) / 2);
  protected readonly isTurning = computed(() => this.part() === null && this.status() === 'active');
  protected readonly filled = computed(() => this.part() ?? (this.isTurning() ? 0.25 : 1));
}
