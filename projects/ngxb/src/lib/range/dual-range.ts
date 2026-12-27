import {
  afterRenderEffect,
  booleanAttribute,
  Component,
  computed,
  ElementRef,
  forwardRef,
  input,
  model,
  numberAttribute,
  signal,
  viewChildren,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { ɵBsInnerField, ɵinjectBsConfig, ɵonFormReset } from '@whiteink/ngxb';
import { BsRange } from './range';

export interface BsRangeLabels {
  /** The thumb for the lower value. */
  from: string;
  /** The thumb for the upper value. */
  to: string;
}

export interface BsRangeConfig {
  labels?: Partial<BsRangeLabels>;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    range?: BsRangeConfig;
  }
}

/** Two values on one track, such as the lowest and the highest price. */
@Component({
  selector: 'bs-dual-range',
  exportAs: 'bsDualRange',
  imports: [ɵBsInnerField, BsRange],
  template: `
    <div class="form-range track" (click)="onTrack($event)"><div class="fill"></div></div>
    @for (label of [labels.from, labels.to]; track $index) {
      <div class="form-range" [class.on-top]="$index === 0 && isAtEnd()">
        <input
          bsInnerField
          #thumb
          type="range"
          bsRange
          [min]="min()"
          [max]="max()"
          [step]="step()"
          [value]="shown()[$index]"
          [disabled]="isDisabled()"
          [bubble]="bubble()"
          [formatter]="formatter()"
          [attr.list]="$index ? null : list()"
          [attr.aria-label]="label"
          (input)="onInput($index, thumb)"
          (blur)="onTouched()"
        />
      </div>
    }
  `,
  host: {
    role: 'group',
    '[class.disabled]': 'isDisabled()',
    '[style.--from]': 'place(shown()[0])',
    '[style.--to]': 'place(shown()[1])',
  },
  styles: `
    :host {
      display: grid;
    }
    .form-range {
      grid-area: 1 / 1;
      pointer-events: none;
      /* The part between the thumbs is drawn by .fill. */
      --bs-range-track-bg: transparent;
      --bs-range-track-fill-bg: transparent;
      --bs-range-track-disabled-bg: transparent;
      --bs-range-track-box-shadow: none;
    }
    /* Where both are at the end, only the lower one can still go somewhere. */
    .on-top {
      z-index: 1;
    }
    input::-webkit-slider-thumb {
      pointer-events: auto;
    }
    input::-moz-range-thumb {
      pointer-events: auto;
    }
    .track {
      block-size: calc(var(--bs-range-thumb-height) + var(--bs-focus-ring-width) * 2);
      padding-block: calc(
        (var(--bs-range-thumb-height) - var(--bs-range-track-height)) / 2 +
          var(--bs-focus-ring-width)
      );
      pointer-events: auto;
      cursor: pointer;
    }
    .track::before {
      position: absolute;
      inset-inline: 0;
      block-size: var(--bs-range-track-height);
      content: '';
      background-color: var(--bs-bg-3);
      border-radius: var(--bs-range-track-border-radius);
    }
    .fill {
      position: relative;
      block-size: var(--bs-range-track-height);
      margin-inline-start: calc(
        var(--bs-range-thumb-width) / 2 + var(--from) * (100% - var(--bs-range-thumb-width))
      );
      inline-size: calc((var(--to) - var(--from)) * (100% - var(--bs-range-thumb-width)));
      background-color: var(--bs-theme-bg, var(--bs-primary-base));
    }
    :host(.disabled) .track {
      pointer-events: none;
    }
    :host(.disabled) .fill {
      background-color: var(--bs-fg-3);
    }
    @media (forced-colors: active) {
      /* Bootstrap sets them once more, on the input. */
      input {
        --bs-range-track-bg: transparent;
        --bs-range-track-fill-bg: transparent;
        --bs-range-track-disabled-bg: transparent;
      }
      .fill {
        background-color: Highlight;
      }
      :host(.disabled) .fill {
        background-color: GrayText;
      }
    }
  `,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => BsDualRange), multi: true },
  ],
})
export class BsDualRange implements ControlValueAccessor {
  /** The lower and the upper value. `null` is from `min` to `max`. */
  readonly value = model<readonly [number, number] | null>(null);
  readonly min = input(0, { transform: numberAttribute });
  readonly max = input(100, { transform: numberAttribute });
  readonly step = input(1, { transform: numberAttribute });
  /** How far apart the values have to be. */
  readonly minGap = input(0, { transform: numberAttribute });
  /** Shows the values above the thumbs. */
  readonly bubble = input(false, { transform: booleanAttribute });
  /** Writes the values for the bubbles and for screen readers. */
  readonly formatter = input<(value: number) => string>();
  /** The `id` of a `<datalist>`, to draw a mark for each of its options. */
  readonly list = input<string | null>(null);
  readonly disabled = input(false, { transform: booleanAttribute });

  protected readonly labels = { from: 'From', to: 'To', ...ɵinjectBsConfig().range?.labels };
  protected readonly shown = computed(() => this.value() ?? [this.min(), this.max()]);
  protected readonly isAtEnd = computed(() => this.place(this.shown()[0]) > 0.5);
  private readonly thumbs = viewChildren<ElementRef<HTMLInputElement>>('thumb');
  private readonly ranges = viewChildren(BsRange);
  private readonly disabledByForm = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.disabledByForm());
  private onChange: (value: readonly [number, number]) => void = () => {};
  protected onTouched: () => void = () => {};

  constructor() {
    // The browser cuts a value to the limits, so with new ones it has to be written again.
    const write = () => {
      const [values] = [this.shown(), this.min(), this.max(), this.step()];
      this.ranges().forEach((range, index) => range.writeValue(values[index]));
    };
    afterRenderEffect(write);
    ɵonFormReset(write);
  }

  writeValue(value: readonly [number, number] | null): void {
    this.value.set(value);
  }

  registerOnChange(fn: (value: readonly [number, number]) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabledByForm.set(isDisabled);
  }

  /** From 0 to 1. */
  protected place(value: number): number {
    const [min, max] = [this.min(), this.max()];
    return max > min ? Math.min(1, Math.max(0, (value - min) / (max - min))) : 0;
  }

  protected onInput(index: number, thumb: HTMLInputElement): void {
    const values: [number, number] = [...this.shown()] as [number, number];
    // Where the other one stands, which may not be its value: a thumb only stands on a step.
    const other = this.thumbs()[1 - index].nativeElement.valueAsNumber;
    const wish = thumb.valueAsNumber;
    // Without what a division such as 2.1 / 0.3 is off by.
    const gap = Math.ceil(this.minGap() / this.step() - 1e-9) * this.step();
    thumb.valueAsNumber = index
      ? Math.max(wish, Math.min(other + gap, this.max()))
      : Math.min(wish, Math.max(other - gap, this.min()));
    // The browser has put it on a step.
    values[index] = thumb.valueAsNumber;
    if (values[index] === this.shown()[index]) return;
    this.value.set(values);
    this.onChange(values);
  }

  /** Moves the nearer thumb to where the track was pressed. */
  protected onTrack({ clientX }: MouseEvent): void {
    const inputs = this.thumbs().map(({ nativeElement }) => nativeElement);
    const { left, width, height } = inputs[0].getBoundingClientRect();
    // The middle of a thumb, which is about as wide as the input is high, goes from edge to edge.
    const start = (clientX - left - height / 2) / (width - height);
    const at = inputs[0].matches(':dir(rtl)') ? 1 - start : start;
    const [from, to] = this.shown().map((value) => Math.abs(this.place(value) - at));
    const index = from < to || (from === to && at < this.place(this.shown()[0])) ? 0 : 1;
    inputs[index].valueAsNumber = this.min() + at * (this.max() - this.min());
    inputs[index].focus();
    this.onInput(index, inputs[index]);
  }
}
