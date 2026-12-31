import {
  booleanAttribute,
  ChangeDetectorRef,
  computed,
  DestroyRef,
  Directive,
  DOCUMENT,
  effect,
  ElementRef,
  inject,
  input,
  model,
  signal,
  untracked,
} from '@angular/core';
import type { ControlValueAccessor } from '@angular/forms';
import { ɵjoinFrame } from './field-frame';

let lastId = 0;

/**
 * Draws the value again when the form around this element is reset: the browser empties its
 * controls after that event, whatever their value is. Call in an injection context.
 */
export function ɵonFormReset(redraw: () => void): void {
  const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  const document = inject(DOCUMENT);
  const onReset = ({ target }: Event) => {
    // Other things may have an event of this name.
    if (!(target instanceof HTMLFormElement)) return;
    if ([...target.elements].some((control) => element.contains(control))) setTimeout(redraw);
  };
  document.addEventListener('reset', onReset);
  inject(DestroyRef).onDestroy(() => document.removeEventListener('reset', onReset));
}

/**
 * For text that reads from left to right everywhere: it stands where the text around it would.
 * Not in `host`: Angular keeps one value for each property there, and browsers need two.
 */
export function ɵalignWithParent({ style }: HTMLElement): void {
  style.textAlign = '-webkit-match-parent';
  // A browser that does not know this one keeps the one before.
  style.textAlign = 'match-parent';
}

/** Has a form validate again when what `read` reads has changed. Call in an injection context. */
export function ɵvalidateOnChange(read: () => void, validate: () => void): void {
  const changeDetector = inject(ChangeDetectorRef);
  let isFirst = true;
  effect(() => {
    read();
    // The form has just validated the first value; doing it again would emit twice.
    if (!isFirst) {
      untracked(validate);
      // Its errors are not signals, so a template that shows them has to be told.
      changeDetector.markForCheck();
    }
    isFirst = false;
  });
}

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

  /** With what a `bs-form-field` around it says. */
  protected readonly frame = ɵjoinFrame(this);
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
