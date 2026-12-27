import {
  afterRenderEffect,
  booleanAttribute,
  computed,
  Directive,
  ElementRef,
  forwardRef,
  inject,
  input,
  linkedSignal,
  model,
  numberAttribute,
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
import {
  ɵinjectLocale,
  ɵalignWithParent,
  ɵinjectBsConfig,
  ɵonFormReset,
  ɵvalidateOnChange,
} from '@whiteink/ngxb';
import { BsHourCycle, LAST_MINUTE, TimeText, toMinutes, toValue } from './time-text';

export type { BsHourCycle } from './time-text';

export interface BsTimeInputLabels {
  /** The button that opens the list. */
  choose: string;
}

export interface BsTimeInputConfig {
  /** Such as `'de-DE'`. Default is the `locale` of the app. */
  locale?: string;
  /** Default is what the language uses. */
  hourCycle?: BsHourCycle;
  /** In minutes. Default 15. */
  step?: number;
  /** Classes for the list that opens, and for each time in it. */
  panelClass?: string;
  itemClass?: string;
  labels?: Partial<BsTimeInputLabels>;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    timeInput?: BsTimeInputConfig;
  }
}

/** @internal */
export const ɵminutesAttribute = (value: unknown): number | undefined => {
  const minutes = numberAttribute(value, 0);
  return minutes >= 1 ? Math.floor(minutes) : undefined;
};

/** @internal */
export function ɵvalidateTime(
  value: string | null | undefined,
  min: string | undefined,
  max: string | undefined,
  invalidText: string | null,
): ValidationErrors | null {
  if (invalidText !== null) return { bsTimeInvalid: { text: invalidText } };
  const time = toMinutes(value);
  if (time === null) return null;
  if (time < (toMinutes(min) ?? 0)) return { bsTimeMin: { min, actual: value } };
  if (time > (toMinutes(max) ?? LAST_MINUTE)) return { bsTimeMax: { max, actual: value } };
  return null;
}

/** A field for a time of the day, typed as people do. Its value is a text such as `'09:30'`. */
@Directive({
  selector: 'input[bsTimeInput]',
  exportAs: 'bsTimeInput',
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => BsTimeInput), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => BsTimeInput), multi: true },
  ],
  host: {
    class: 'font-tabular-nums',
    // `9:30 AM` in a page from right to left, and Persian in one from left to right.
    dir: 'auto',
    autocomplete: 'off',
    '[disabled]': 'isDisabled()',
    '[readOnly]': 'readonly()',
    '(input)': 'onInput()',
    '(keydown)': 'onKeydown($event)',
    '(blur)': 'onBlur()',
  },
})
export class BsTimeInput implements ControlValueAccessor, Validator {
  /** Such as `'21:30'`, or null for an empty field and for a text that is no time. */
  readonly value = model<string | null>(null);
  /** An earlier time is an error. */
  readonly minTime = input<string>();
  /** A later time is an error. */
  readonly maxTime = input<string>();
  /** How many minutes an arrow key goes on. Any minute can be typed. */
  readonly step = input(undefined, { transform: ɵminutesAttribute });
  /** Such as `'de-DE'`. */
  readonly locale = input<string>();
  readonly hourCycle = input<BsHourCycle>();
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });

  private readonly config = ɵinjectBsConfig().timeInput ?? {};
  private readonly appLocale = ɵinjectLocale();
  private readonly input = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;

  private readonly format = computed(
    () =>
      new TimeText(
        this.locale() ?? this.config.locale ?? this.appLocale,
        this.hourCycle() ?? this.config.hourCycle,
      ),
  );
  /** @internal */
  readonly minutesOfStep = computed(() => this.step() ?? this.config.step ?? 15);
  private readonly range = computed(
    () => [toMinutes(this.minTime()) ?? 0, toMinutes(this.maxTime()) ?? LAST_MINUTE] as const,
  );

  /** What someone has typed, until they leave the field or the app sets another value. */
  private readonly typed = linkedSignal<
    string | null,
    { text: string; value: string | null } | null
  >({
    source: this.value,
    computation: (value, previous) => (previous?.value?.value === value ? previous.value : null),
  });
  private readonly text = computed(() => {
    const minutes = toMinutes(this.value());
    return this.typed()?.text ?? (minutes === null ? '' : this.write(minutes));
  });
  /** What was typed, if that is no time. */
  readonly invalidText = computed(() => {
    const typed = this.typed();
    return typed?.value === null && typed.text.trim() ? typed.text : null;
  });

  private readonly disabledByForm = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.disabledByForm());
  private readonly steps = signal('');
  /** The text after an arrow key, for screen readers: they only read out what someone types. */
  readonly stepText = this.steps.asReadonly();

  private onChange: (value: string | null) => void = () => {};
  private onTouched: () => void = () => {};
  private onValidatorChange: () => void = () => {};

  constructor() {
    ɵalignWithParent(this.input);
    afterRenderEffect(() => {
      const text = this.text();
      if (this.input.value !== text) this.input.value = text;
    });
    ɵvalidateOnChange(
      // For the form, a wrong text and none are the same value.
      () => [this.minTime(), this.maxTime(), this.invalidText()],
      () => this.onValidatorChange(),
    );
    ɵonFormReset(() => {
      this.typed.set(null);
      this.input.value = this.text();
    });
  }

  /** The text for a time.
   * @internal
   */
  write(minutes: number): string {
    return this.format().write(minutes);
  }

  writeValue(value: string | null): void {
    this.typed.set(null);
    this.value.set(value ?? null);
    // Also when the value stays the same: resetting a form must remove what was typed.
    this.input.value = untracked(this.text);
  }

  registerOnChange(fn: (value: string | null) => void): void {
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

  validate({ value }: AbstractControl<string | null>): ValidationErrors | null {
    return untracked(() =>
      ɵvalidateTime(value, this.minTime(), this.maxTime(), this.invalidText()),
    );
  }

  /** Goes on to the next time in steps, or back. An empty field starts at the time that it is. */
  stepBy(steps: number): void {
    untracked(() => {
      if (this.isDisabled() || this.readonly()) return;
      const [first, last] = this.range();
      const step = this.minutesOfStep();
      const now = toMinutes(this.value());
      const from = now ?? new Date().getHours() * 60 + new Date().getMinutes();
      const place = (from - first) / step;
      // From 9:20, one up is 9:30 and not 9:35.
      const next =
        now === null ? Math.floor(place) : (steps > 0 ? Math.floor : Math.ceil)(place) + steps;
      const time = Math.min(last, Math.max(first, first + next * step));
      this.enter(this.write(time), toValue(time));
      this.steps.set(this.text());
    });
  }

  protected onInput(): void {
    const text = this.input.value;
    const time = this.format().read(text);
    this.enter(text, time === null ? null : toValue(time));
  }

  protected onKeydown(event: KeyboardEvent): void {
    const steps = { ArrowUp: 1, ArrowDown: -1 }[event.key];
    const hasModifier = event.ctrlKey || event.altKey || event.metaKey || event.shiftKey;
    if (!steps || hasModifier || event.isComposing) return;
    event.preventDefault();
    this.stepBy(steps);
  }

  protected onBlur(): void {
    // Something wrong stays, so that it can be put right.
    if (this.invalidText() === null) this.typed.set(null);
    this.onTouched();
  }

  private enter(text: string, value: string | null): void {
    // First the text, since those who hear of the value may ask what is wrong.
    this.typed.set({ text, value });
    this.value.set(value);
    this.onChange(value);
  }
}
