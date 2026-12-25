import {
  afterRenderEffect,
  computed,
  Directive,
  ElementRef,
  forwardRef,
  HostAttributeToken,
  inject,
  input,
  model,
  untracked,
} from '@angular/core';
import {
  AbstractControl,
  ControlValueAccessor,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  ValidationErrors,
  Validator,
} from '@angular/forms';
import { ɵonFormReset, ɵvalidateOnChange } from '@whiteink/ngxb';
import { ɵMask } from './mask-format';

/**
 * Writes what someone types into a pattern, such as `0000 0000 0000 0000`. The value is only what
 * was typed, without the signs of the pattern.
 */
@Directive({
  selector: 'input[bsMask]',
  exportAs: 'bsMask',
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => BsMask), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => BsMask), multi: true },
  ],
  host: {
    class: 'font-tabular-nums',
    // Numbers of this kind read from left to right in every language.
    dir: 'ltr',
    // Chromium only knows the first one.
    style: 'text-align: -webkit-match-parent; text-align: match-parent',
    spellcheck: 'false',
    '[attr.inputmode]': 'inputMode()',
    '(input)': 'onInput($event)',
    '(compositionend)': 'onInput()',
    '(blur)': 'onTouched()',
  },
})
export class BsMask implements ControlValueAccessor, Validator {
  /** `0` is a digit, `A` a letter, `*` either. Anything else stands as it is, also after a `\`. */
  readonly pattern = input.required<string>({ alias: 'bsMask' });
  readonly value = model('');

  private readonly input = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
  private readonly ownInputMode = inject(new HostAttributeToken('inputmode'), { optional: true });
  private readonly mask = computed(() => new ɵMask(this.pattern()));
  protected readonly inputMode = computed(
    () => this.ownInputMode ?? (this.mask().isNumeric ? 'numeric' : null),
  );
  /** The value in its pattern. */
  readonly text = computed(() => this.mask().format(this.fitting()));
  readonly isComplete = computed(() => this.fitting().length === this.mask().length);
  private readonly fitting = computed(() => this.mask().fit(this.mask().read(this.value())));

  private isComposing = false;
  private onChange: (value: string) => void = () => {};
  protected onTouched: () => void = () => {};
  private onValidatorChange: () => void = () => {};

  constructor() {
    afterRenderEffect(() => {
      const text = this.text();
      if (this.input.value !== text && !this.isComposing) this.input.value = text;
    });
    ɵvalidateOnChange(this.mask, () => this.onValidatorChange());
    ɵonFormReset(() => (this.input.value = this.text()));
  }

  writeValue(value: string | null): void {
    this.value.set(value ?? '');
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  registerOnValidatorChange(fn: () => void): void {
    this.onValidatorChange = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.input.disabled = isDisabled;
  }

  /** An empty one is for `required`. */
  validate({ value }: AbstractControl<string | null>): ValidationErrors | null {
    const mask = untracked(this.mask);
    const { length } = mask.fit(mask.read(value ?? ''));
    return value && length < mask.length ? { bsMask: true } : null;
  }

  protected onInput(event?: Event): void {
    const { isComposing = false, inputType = '' } = (event ?? {}) as InputEvent;
    this.isComposing = isComposing;
    if (isComposing) return;
    const { input } = this;
    const mask = this.mask();
    const old = this.fitting();
    const oldText = this.text();
    const text = input.value;
    const caret = input.selectionStart ?? text.length;

    // What is new stands before the caret, and after what is the same as before.
    const end = Math.max(0, oldText.length - (text.length - caret));
    let start = 0;
    while (start < Math.min(end, caret) && text[start] === oldText[start]) start++;
    const added = text.slice(start, caret);
    let from = mask.count(old, start);
    let to = Math.max(from, mask.count(old, end));
    // Only a sign of the pattern was deleted, which would come back. Its neighbour was meant.
    if (!added && from === to && text !== oldText) {
      if (inputType.endsWith('Forward')) to++;
      else from = Math.max(0, from - 1);
    }
    const isTyped = inputType === 'insertText' || !event;
    const signs = isTyped ? mask.signs(added) : mask.read(added);
    const before = old.slice(0, from) + signs;
    const after = old.slice(to);
    let value = mask.fit(before + after);
    let place = mask.fit(before).length;
    // Typing into a full one must not push its end out.
    if (isTyped && signs && before.length + after.length > mask.length) {
      value = old;
      place = to;
    }

    this.value.set(value);
    input.value = mask.format(value);
    if (input.matches(':focus')) {
      const at = mask.place(value, place);
      input.setSelectionRange(at, at);
    }
    if (value !== old) this.onChange(value);
  }
}
