import {
  afterRenderEffect,
  booleanAttribute,
  computed,
  DestroyRef,
  Directive,
  DOCUMENT,
  ElementRef,
  forwardRef,
  inject,
  input,
  LOCALE_ID,
  model,
  numberAttribute,
  Signal,
  signal,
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
import { ɵdefaultLabel, ɵinjectBsConfig, ɵonFormReset, ɵvalidateOnChange } from '@whiteink/ngxb';
import { BsNumerals, ɵNumberFormat, ɵtoNumber } from './number-format';

export interface BsNumberInputLabels {
  /** The button for more. */
  increase: string;
  /** The button for less. */
  decrease: string;
  /** The button that empties the field. */
  clear: string;
}

export interface BsNumberInputConfig {
  /** Such as `'de-DE'`. Default is Angular's `LOCALE_ID`. */
  locale?: string;
  /** Which digits to write. Default is what the language uses. */
  numerals?: BsNumerals;
  labels?: Partial<BsNumberInputLabels>;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    numberInput?: BsNumberInputConfig;
  }
}

/** @internal */
export const ɵNUMBER_LABELS: BsNumberInputLabels = {
  increase: 'Increase',
  decrease: 'Decrease',
  clear: 'Clear',
};

export const ɵoptionalNumber = (value: unknown): number | undefined =>
  value == null || value === '' ? undefined : numberAttribute(value);

export interface ɵNumberDefaults {
  decimals: number;
  fixedDecimals: boolean;
  allowNegative: boolean;
}

const REPEAT_DELAY = 400;
const REPEAT_INTERVAL = 60;

/** The limit that `allowNegative` sets, too. */
export const ɵlowestOf = (min: number | undefined, isSigned: boolean): number | undefined =>
  isSigned ? min : Math.max(min ?? 0, 0);

/** The same errors as from Angular's own `min` and `max`. */
export function ɵvalidateRange(
  value: number | null | undefined,
  min: number | undefined,
  max: number | undefined,
): ValidationErrors | null {
  if (value == null) return null;
  if (min !== undefined && value < min) return { min: { min, actual: value } };
  if (max !== undefined && value > max) return { max: { max, actual: value } };
  return null;
}

/** A field for a number, written as a language does while someone types. Its value is a number. */
@Directive({
  selector: 'input[bsNumberInput]',
  exportAs: 'bsNumberInput',
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => BsNumberInput), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => BsNumberInput), multi: true },
  ],
  host: {
    class: 'font-tabular-nums',
    // A number reads from left to right in every language, but stands where its label does.
    dir: 'ltr',
    // Chromium only knows the first one.
    style: 'text-align: -webkit-match-parent; text-align: match-parent',
    autocomplete: 'off',
    '[attr.inputmode]': 'inputMode()',
    '[disabled]': 'isDisabled()',
    '[readOnly]': 'readonly()',
    '(beforeinput)': 'remember($event)',
    '(input)': 'onInput($event)',
    '(compositionend)': 'onInput()',
    '(keydown)': 'onKeydown($event)',
    '(focus)': 'isFocused.set(true)',
    '(blur)': 'onBlur()',
  },
})
export class BsNumberInput implements ControlValueAccessor, Validator {
  readonly value = model<number | null>(null);
  /** Below it, the number is an error. Only the steps stop there. */
  readonly min = input(undefined, { transform: ɵoptionalNumber });
  /** Above it, the number is an error. Only the steps stop there. */
  readonly max = input(undefined, { transform: ɵoptionalNumber });
  readonly step = input(1, { transform: numberAttribute });
  /** The most digits after the point. Default 3. */
  readonly decimals = input(undefined, { transform: ɵoptionalNumber });
  /** Fills them with zeros once someone leaves the field. */
  readonly fixedDecimals = input<boolean | undefined, unknown>(undefined, {
    transform: (value) => (value == null ? undefined : booleanAttribute(value)),
  });
  readonly allowNegative = input<boolean | undefined, unknown>(undefined, {
    transform: (value) => (value == null ? undefined : booleanAttribute(value)),
  });
  /** Such as `'de-DE'`. */
  readonly locale = input<string>();
  readonly numerals = input<BsNumerals>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });

  private readonly config = ɵinjectBsConfig().numberInput ?? {};
  private readonly appLocale = inject(LOCALE_ID);
  private readonly input = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;

  /** The language it writes in. */
  readonly currentLocale = computed(() => this.locale() ?? this.config.locale ?? this.appLocale);
  private readonly format = computed(
    () => new ɵNumberFormat(this.currentLocale(), this.numerals() ?? this.config.numerals),
  );
  /** What counts when an input is not set. */
  protected readonly defaults: Signal<ɵNumberDefaults> = signal({
    decimals: 3,
    fixedDecimals: false,
    allowNegative: true,
  });
  private readonly mostDecimals = computed(() => this.decimals() ?? this.defaults().decimals);
  private readonly isSigned = computed(() => this.allowNegative() ?? this.defaults().allowNegative);
  private readonly lowest = computed(() => ɵlowestOf(this.min(), this.isSigned()));
  /** Phones only have a minus on some of their keyboards. */
  protected readonly inputMode = computed(() =>
    (this.lowest() ?? -1) < 0 ? 'text' : this.mostDecimals() ? 'decimal' : 'numeric',
  );

  private readonly disabledByForm = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.disabledByForm());
  protected readonly isFocused = signal(false);
  private readonly canStep = computed(() => !this.isDisabled() && !this.readonly());
  readonly canIncrease = computed(
    () => this.canStep() && (this.value() ?? -Infinity) < (this.max() ?? Infinity),
  );
  readonly canDecrease = computed(
    () => this.canStep() && (this.value() ?? Infinity) > (this.lowest() ?? -Infinity),
  );
  private readonly steps = signal('');
  /** The text after the last step, for screen readers: they only read out what someone types. */
  readonly stepText = this.steps.asReadonly();

  /** What someone has typed so far, since they came into the field. */
  private readonly typed = signal<string | null>(null);
  /** What was there, and where the caret was, before a key changed it. */
  private before = { text: '', start: 0, end: 0 };
  private isComposing = false;
  private onChange: (value: number | null) => void = () => {};
  protected onTouched: () => void = () => {};
  private onValidatorChange: () => void = () => {};

  constructor() {
    afterRenderEffect(() => {
      const text = this.text();
      if (this.input.value !== text && !this.isComposing) this.input.value = text;
    });
    ɵvalidateOnChange(
      () => [this.lowest(), this.max()],
      () => this.onValidatorChange(),
    );
    ɵonFormReset(() => (this.input.value = this.text()));
  }

  private readonly text = computed(() => {
    const { fixedDecimals } = this.defaults();
    const own = this.typed();
    // Unless the app has set another value since.
    const typed = own !== null && ɵtoNumber(own) === this.value() ? own : null;
    const plain = typed ?? this.format().write(this.value(), this.mostDecimals());
    const isFixed =
      (this.fixedDecimals() ?? fixedDecimals) && !(typed !== null && this.isFocused());
    return this.format().format(plain, isFixed ? this.mostDecimals() : 0);
  });

  writeValue(value: number | null): void {
    this.typed.set(null);
    this.value.set(value ?? null);
    // Also when the value stays the same: resetting a form must remove what was typed.
    this.input.value = untracked(this.text);
  }

  registerOnChange(fn: (value: number | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  registerOnValidatorChange(fn: () => void): void {
    this.onValidatorChange = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabledByForm.set(isDisabled);
  }

  validate({ value }: AbstractControl<number | null>): ValidationErrors | null {
    return untracked(() => ɵvalidateRange(value, this.lowest(), this.max()));
  }

  /** Adds this many steps, but does not go past `min` and `max`. */
  stepBy(steps: number): void {
    untracked(() => {
      const isUp = steps > 0;
      if (!(isUp ? this.canIncrease() : this.canDecrease())) return;
      const [min, max] = [this.lowest() ?? -Infinity, this.max() ?? Infinity];
      const wish = (this.value() ?? 0) + steps * this.step();
      const next = Math.min(max, Math.max(min, wish));
      // 0.1 + 0.2 is not quite 0.3.
      this.enter(this.format().write(next, this.mostDecimals()));
      this.steps.set(this.text());
    });
  }

  /** Empties the field, as someone who deletes the number. */
  clear(): void {
    untracked(() => this.enter(''));
    this.input.focus();
  }

  protected remember({ isComposing }: InputEvent): void {
    if (isComposing) return;
    const { value, selectionStart, selectionEnd } = this.input;
    this.before = { text: value, start: selectionStart ?? 0, end: selectionEnd ?? 0 };
  }

  protected onInput(event?: Event): void {
    const { isComposing = false, inputType = '' } = (event ?? {}) as InputEvent;
    this.isComposing = isComposing;
    if (isComposing) return;
    // What was there before composing was not looked at.
    if (!event) {
      const text = this.text();
      this.before = { text, start: text.length, end: text.length };
    }
    const { input, before } = this;
    const format = this.format();
    const isPasted = /^insertFrom|^insertReplacement/.test(inputType);
    const old = format.parse(before.text) ?? '';
    let plain = format.parse(input.value, isPasted);
    // Counted from the end, because zeros in front may go.
    let after =
      format.count(input.value, input.value.length) -
      format.count(input.value, input.selectionStart ?? 0);

    // Only a group sign was deleted, which would come back. Its neighbour is what was meant.
    const isDeleted = inputType.startsWith('delete') && before.start === before.end;
    if (isDeleted && plain === old && input.value !== before.text) {
      const isForward = inputType.endsWith('Forward');
      const at = plain.length - after - (isForward ? 0 : 1);
      if (at >= 0) plain = format.parse(plain.slice(0, at) + plain.slice(at + 1)) ?? old;
      if (isForward) after--;
    }
    if (plain !== null && isPasted) plain = format.round(plain, this.mostDecimals());
    if (plain === null || !this.isAllowed(plain, old)) {
      input.value = before.text;
      input.setSelectionRange(before.start, before.end);
      return;
    }

    this.enter(plain);
    if (!input.matches(':focus')) return;
    const place = format.place(input.value, Math.max(0, plain.length - after));
    input.setSelectionRange(place, place);
  }

  /** What is too much already may still become less. */
  private isAllowed(plain: string, old: string): boolean {
    const decimals = (text: string) => (text.split('.')[1] ?? '').length;
    if (plain.startsWith('-') && !this.isSigned() && !old.startsWith('-')) return false;
    if (plain.includes('.') && !this.mostDecimals() && !old.includes('.')) return false;
    return decimals(plain) <= Math.max(this.mostDecimals(), decimals(old));
  }

  protected onKeydown(event: KeyboardEvent): void {
    const steps = { ArrowUp: 1, ArrowDown: -1 }[event.key];
    const hasModifier = event.ctrlKey || event.altKey || event.metaKey || event.shiftKey;
    if (!steps || hasModifier || event.isComposing) return;
    event.preventDefault();
    this.stepBy(steps);
  }

  protected onBlur(): void {
    this.isFocused.set(false);
    // From here on `12.` is 12, and a lone minus nothing.
    this.typed.set(null);
    this.onTouched();
  }

  private enter(plain: string): void {
    const value = ɵtoNumber(plain);
    const isNew = value !== this.value();
    this.typed.set(plain);
    this.value.set(value);
    // At once, because the next key may come before the next drawing.
    this.input.value = this.text();
    if (isNew) this.onChange(value);
  }
}

/** A button that adds steps to a number, again and again while it is held. */
@Directive({
  selector: 'button[bsNumberStep]',
  host: {
    type: 'button',
    // The arrow keys do the same in the field.
    tabindex: '-1',
    '[disabled]': '!isUsable()',
    '(pointerdown)': 'onPress($event)',
    '(mousedown)': '$event.preventDefault()',
    '(contextmenu)': 'onContextMenu($event)',
    '(click)': 'onClick($event)',
  },
})
export class BsNumberStep {
  /** How many steps, such as 1 or -1. */
  readonly steps = input.required({ alias: 'bsNumberStep', transform: numberAttribute });
  readonly for = input.required<BsNumberInput>();

  private readonly labels = { ...ɵNUMBER_LABELS, ...ɵinjectBsConfig().numberInput?.labels };
  private readonly document = inject(DOCUMENT);
  private timer: ReturnType<typeof setTimeout> | undefined;
  private isWaiting = false;
  protected readonly isUsable = computed(() =>
    this.steps() > 0 ? this.for().canIncrease() : this.for().canDecrease(),
  );

  constructor() {
    ɵdefaultLabel(() => (this.steps() > 0 ? this.labels.increase : this.labels.decrease));
    inject(DestroyRef).onDestroy(() => this.stop());
  }

  protected onPress(event: PointerEvent): void {
    if (event.button !== 0) return;
    this.stop();
    // A finger may be about to scroll. If not, a click follows, or it stays there.
    this.isWaiting = event.pointerType === 'touch';
    const repeat = () => {
      this.isWaiting = false;
      this.for().stepBy(this.steps());
      this.timer = setTimeout(repeat, REPEAT_INTERVAL);
    };
    if (!this.isWaiting) this.for().stepBy(this.steps());
    this.timer = setTimeout(repeat, REPEAT_DELAY);
    // A button that gets disabled at the end hears nothing more.
    this.document.addEventListener('pointerup', this.stop);
    this.document.addEventListener('pointercancel', this.stop);
  }

  /** From the keyboard or a screen reader. Any other click has been a press already. */
  protected onClick({ detail }: MouseEvent): void {
    if (detail === 0 || this.isWaiting) this.for().stepBy(this.steps());
  }

  /** Phones open one when something is held. */
  protected onContextMenu(event: Event): void {
    if (this.timer) event.preventDefault();
  }

  private readonly stop = () => {
    clearTimeout(this.timer);
    this.timer = undefined;
    this.document.removeEventListener('pointerup', this.stop);
    this.document.removeEventListener('pointercancel', this.stop);
  };
}
