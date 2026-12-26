import {
  booleanAttribute,
  Component,
  computed,
  Directive,
  forwardRef,
  input,
  InputSignalWithTransform,
  model,
  numberAttribute,
  untracked,
} from '@angular/core';
import {
  AbstractControl,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  ValidationErrors,
  Validator,
} from '@angular/forms';
import { ɵFieldBase, ɵinjectBsConfig, ɵvalidateOnChange } from '@whiteink/ngxb';
import type { BsNumerals } from './number-format';
import {
  BsNumberInput,
  BsNumberStep,
  ɵlowestOf,
  ɵNUMBER_LABELS,
  ɵoptionalNumber,
  ɵvalidateRange,
} from './number-input';

/** What the field for a number and the one for money have in common. */
@Directive()
export abstract class ɵNumberFieldBase<V> extends ɵFieldBase<V> implements Validator {
  readonly value = model<V>(null as V);
  /** Below it, the number is an error. Only the steps stop there. */
  readonly min = input(undefined, { transform: ɵoptionalNumber });
  /** Above it, the number is an error. Only the steps stop there. */
  readonly max = input(undefined, { transform: ɵoptionalNumber });
  readonly step = input(1, { transform: numberAttribute });
  /** The most digits after the point. */
  readonly decimals = input(undefined, { transform: ɵoptionalNumber });
  readonly allowDecimal = input(true, { transform: booleanAttribute });
  abstract readonly allowNegative: InputSignalWithTransform<boolean, unknown>;
  /** Such as `'de-DE'`. */
  readonly locale = input<string>();
  readonly numerals = input<BsNumerals>();
  /** Buttons for more and less. */
  readonly showSteppers = input(false, { transform: booleanAttribute });
  /** A button that empties the field. */
  readonly clearable = input(false, { transform: booleanAttribute });

  private readonly lowest = computed(() => ɵlowestOf(this.min(), this.allowNegative()));
  private onValidatorChange: () => void = () => {};

  constructor() {
    super();
    ɵvalidateOnChange(
      () => [this.lowest(), this.max()],
      () => this.onValidatorChange(),
    );
  }

  registerOnValidatorChange(fn: () => void): void {
    this.onValidatorChange = fn;
  }

  validate({ value }: AbstractControl<V>): ValidationErrors | null {
    return untracked(() => ɵvalidateRange(this.amountOf(value), this.lowest(), this.max()));
  }

  protected abstract amountOf(value: V): number | null;
}

/** A field for a number, with buttons to change and to empty it. */
@Component({
  selector: 'bs-number-input',
  exportAs: 'bsNumberField',
  imports: [BsNumberInput, BsNumberStep],
  templateUrl: './number-field.html',
  styles: `
    :host {
      display: block;
      /* Holds the hidden text, which would stick out of an app's scrolling part. */
      position: relative;
    }
    .disabled {
      color: var(--bs-control-disabled-color);
      background-color: var(--bs-control-disabled-bg);
      border-color: var(--bs-control-disabled-border-color);
    }
  `,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => BsNumberField), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => BsNumberField), multi: true },
  ],
})
export class BsNumberField extends ɵNumberFieldBase<number | null> {
  /** Fills the digits after the point with zeros. */
  readonly fixedDecimals = input(false, { transform: booleanAttribute });
  readonly allowNegative = input(true, { transform: booleanAttribute });

  protected readonly labels = { ...ɵNUMBER_LABELS, ...ɵinjectBsConfig().numberInput?.labels };

  protected amountOf(value: number | null): number | null {
    return value;
  }
}
