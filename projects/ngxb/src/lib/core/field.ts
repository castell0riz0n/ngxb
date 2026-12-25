import { booleanAttribute, computed, Directive, input, model, signal } from '@angular/core';
import type { ControlValueAccessor } from '@angular/forms';

let lastId = 0;

/** A component that draws its own `<input>`: what it passes on, and how it talks to a form. */
@Directive({
  host: {
    // They are for the input inside.
    '[attr.aria-label]': 'null',
    '[attr.aria-labelledby]': 'null',
    '[attr.aria-describedby]': 'null',
  },
})
export abstract class ɵFieldBase<V> implements ControlValueAccessor {
  abstract readonly value: ReturnType<typeof model<V>>;
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Draws the red border. A form binds `invalid` itself, before anyone has touched the field. */
  readonly showInvalid = input(false, { transform: booleanAttribute });
  readonly size = input<'sm' | 'lg'>();
  readonly placeholder = input('');
  /** For the `for` of a label. */
  readonly inputId = input(`bs-field-${++lastId}`);
  readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });
  readonly ariaLabelledby = input<string | null>(null, { alias: 'aria-labelledby' });
  readonly ariaDescribedby = input<string | null>(null, { alias: 'aria-describedby' });

  private readonly disabledByForm = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.disabledByForm());
  private onChange: (value: V) => void = () => {};
  protected onTouched: () => void = () => {};

  writeValue(value: V): void {
    this.value.set(value);
  }

  registerOnChange(fn: (value: V) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabledByForm.set(isDisabled);
  }

  /** Beside the input, but still in the field. */
  protected onClick({ target, currentTarget }: Event, control: HTMLElement): void {
    if (target === currentTarget) control.focus();
  }

  protected write(value: V): void {
    this.value.set(value);
    this.onChange(value);
  }
}
