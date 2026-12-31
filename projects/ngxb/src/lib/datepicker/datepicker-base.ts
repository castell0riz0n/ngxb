import {
  booleanAttribute,
  ChangeDetectorRef,
  computed,
  Directive,
  effect,
  forwardRef,
  inject,
  input,
  isDevMode,
  linkedSignal,
  model,
  numberAttribute,
  Provider,
  signal,
  TemplateRef,
  Type,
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
import { ɵinjectLocale, ɵwithNumerals, ɵinjectBsConfig, ɵinjectClock } from '@whiteink/ngxb';
import { BsDateAdapter } from './adapters/date-adapters';
import { BsCalendar, BsCalendarInput, BsDateStruct, resolveCalendar } from './calendars/calendar';
import { BsCalendarGregorian } from './calendars/gregorian';
import { BsDatepickerLabels, DEFAULT_LABELS } from './config';
import type { BsCalendarFooterContext, BsDayContext } from './day-template';
import { BsI18nContext } from './i18n';
import { BsDatepickerPreset, BsDatepickerPresetName, getPreset } from './presets';
import { BsDatepickerMode, choose, Selection } from './selection';

export interface BsDateRange<D> {
  start: D;
  end: D;
}

/** The same day as the model stores it, whatever calendar is on screen. */
export interface BsDayInfo<D> {
  value: D;
  calendar: BsCalendar;
}

/** A preset as a button shows it. */
interface Preset {
  label: string;
  /** Within the limits. */
  days: readonly number[];
  disabled: boolean;
  current: boolean;
}

/** What decides which month is shown, until the user moves to another. */
interface ViewSource {
  selected: number | undefined;
  today: number;
  calendar: BsCalendar;
  min: number;
  max: number;
}

const optionalNumber = (value: unknown) => (value == null ? undefined : numberAttribute(value));

/**
 * Inputs, value and selection shared by the inline calendar and the input with a popup.
 * `V` is the type of the value and `D` the type of one date in it.
 */
@Directive()
export abstract class BsDatepickerBase<V = unknown, D = unknown>
  implements ControlValueAccessor, Validator
{
  readonly mode = input<BsDatepickerMode>('single');
  readonly calendar = input<BsCalendarInput>();
  readonly locale = input<string>();
  readonly minDate = input<D | null>();
  readonly maxDate = input<D | null>();
  /** `info.value` names the same day after the calendar is switched; `date` does not. */
  readonly markDisabled = input<((date: BsDateStruct, info: BsDayInfo<D>) => boolean) | null>();
  /** Text about a day, such as a price or a holiday. Added to its spoken name and its template. */
  readonly dayNote = input<
    ((date: BsDateStruct, info: BsDayInfo<D>) => string | null | undefined) | null
  >();
  /** 1 = Monday … 7 = Sunday. */
  readonly firstDayOfWeek = input(undefined, { transform: optionalNumber });
  readonly displayMonths = input(undefined, { transform: optionalNumber });
  readonly outsideDays = input<'visible' | 'hidden'>();
  /** Shows a small second day number, and adds that date to each day's name. */
  readonly secondaryCalendar = input<BsCalendarInput>();
  readonly secondaryLocale = input<string>();
  /** Replaces the contents of each day. Put `bsDay` on the template for typed variables. */
  readonly dayTemplate = input<TemplateRef<BsDayContext<D>> | null>();
  /** Stands below the days. Put `bsCalendarFooter` on the template for typed variables. */
  readonly footerTemplate = input<TemplateRef<BsCalendarFooterContext> | null>();
  /**
   * Ranges to choose with one click, for `mode="range"`: names such as `last7Days`, and your own.
   * What lies outside `minDate` and `maxDate` is cut off.
   */
  readonly presets = input<readonly (BsDatepickerPresetName | BsDatepickerPreset<D>)[]>();
  readonly disabled = input(false, { transform: booleanAttribute });

  /** A date, `{ start, end }` or an array of dates, depending on `mode`. */
  readonly value = model<V>(null as V);

  protected readonly config = ɵinjectBsConfig().datepicker ?? {};
  private readonly adapter = inject<BsDateAdapter<D>>(BsDateAdapter);
  private readonly appLocale = ɵinjectLocale();

  /** @internal */
  readonly labels: BsDatepickerLabels = { ...DEFAULT_LABELS, ...this.config.labels };
  /** @internal */
  readonly cal = computed(() =>
    resolveCalendar(this.calendar() ?? this.config.calendar ?? BsCalendarGregorian),
  );
  /** @internal */
  readonly i18nContext = computed<BsI18nContext>(() => {
    const locale = this.locale() ?? this.config.locale ?? this.appLocale;
    return { calendar: this.cal(), locale: ɵwithNumerals(locale, this.config.numerals) };
  });
  /** @internal */
  readonly secondaryContext = computed<BsI18nContext | null>(() => {
    const calendar = this.secondaryCalendar() ?? this.config.secondaryCalendar;
    if (!calendar) return null;
    const locale = this.secondaryLocale() ?? this.config.secondaryLocale ?? 'en';
    return { calendar: resolveCalendar(calendar), locale };
  });
  /** @internal */
  readonly weekStart = computed(
    () => this.firstDayOfWeek() ?? this.config.firstDayOfWeek ?? this.cal().getFirstDayOfWeek(),
  );
  /** Set by the popup on small screens. */
  protected readonly isNarrow = signal(false);
  /** @internal */
  readonly shownMonths = computed(() =>
    this.isNarrow() ? 1 : Math.max(1, this.displayMonths() ?? this.config.displayMonths ?? 1),
  );
  /** @internal */
  readonly showsOutsideDays = computed(
    () => (this.outsideDays() ?? this.config.outsideDays) !== 'hidden',
  );
  /** @internal */
  readonly min = computed(() => this.toDay(this.minDate()) ?? -Infinity);
  /** @internal */
  readonly max = computed(() => this.toDay(this.maxDate()) ?? Infinity);

  protected readonly days = computed(() => this.readDays(this.value()));
  private readonly pending = linkedSignal<unknown, number | null>({
    source: () => [this.value(), this.mode()],
    computation: () => null,
  });
  /** @internal */
  readonly selection = computed<Selection>(() => ({ days: this.days(), pending: this.pending() }));

  private readonly disabledByForm = signal(false);
  /** @internal */
  readonly isDisabled = computed(() => this.disabled() || this.disabledByForm());
  /** What was typed, if that is no date. */
  readonly invalidText = linkedSignal<unknown, string | null>({
    source: this.value,
    computation: () => null,
  });
  private onChange: (value: V) => void = () => {};
  /** Whether a form holds the value, not only the page. */
  protected isInForm = false;
  private onTouched: () => void = () => {};
  private onValidatorChange: () => void = () => {};
  private readonly hasDisabledDay = computed(() =>
    this.days().some((d) => this.isMarkedDisabled(d)),
  );
  /** The days the form last validated, and whether `markDisabled` refused one of them. */
  private validated = { days: '', isDisabled: false };

  private readonly clock = ɵinjectClock();
  /** @internal */
  readonly today = linkedSignal(() =>
    this.cal().toJulianDay(this.cal().fromGregorian(this.clock.today())),
  );
  /**
   * A day in the first month shown. Follows a value set from outside, keeps a selected day in view
   * when the calendar changes, and moves inside limits that arrive later. Without a selected day it
   * goes along with today: after midnight, or when a browser has another one than the server.
   * @internal
   */
  readonly visibleDay = linkedSignal<ViewSource, number>({
    source: () => ({
      selected: this.days()[0],
      today: this.today(),
      calendar: this.cal(),
      min: this.min(),
      max: this.max(),
    }),
    computation: (now, previous) =>
      untracked(() => {
        if (!previous) return this.getInitialDay();
        const { source: before, value: day } = previous;
        const { selected } = now;
        if (selected !== before.selected) return selected ?? day;
        if (selected !== undefined && this.isMonthShown(selected, day, before.calendar)) {
          return this.isMonthShown(selected, day, now.calendar) ? day : selected;
        }
        // Nobody has left the month of today.
        const isInitial = day === Math.max(before.min, Math.min(before.today, before.max));
        if (selected === undefined && now.today !== before.today && isInitial) {
          const next = this.getInitialDay();
          const [from, to] = [day, next].map((jdn) => now.calendar.fromJulianDay(jdn));
          const isSameMonth = from.year === to.year && from.month === to.month;
          // Another month would take away the focus, or the first day of a range.
          return isSameMonth || !this.isInUse() ? next : day;
        }
        const isSameLimits = now.min === before.min && now.max === before.max;
        return isSameLimits ? day : Math.max(now.min, Math.min(day, now.max));
      }),
  });

  /** @internal */
  readonly shownPresets = computed<Preset[]>(() => {
    if (this.mode() !== 'range') return [];
    const presets = this.presets() ?? this.config.presets ?? [];
    const { days: chosen, pending } = this.selection();
    return presets.map((preset) => {
      const label = typeof preset === 'string' ? this.labels[preset] : preset.label;
      const range = this.readPreset(preset);
      if (!range) return { label, days: [], disabled: true, current: false };
      const days = [Math.max(range[0], this.min()), Math.min(range[1], this.max())];
      return {
        label,
        days,
        disabled: days[0] > days[1] || days.some((day) => this.isDayDisabled(day)),
        current: pending === null && days.join() === chosen.join(),
      };
    });
  });

  constructor() {
    const changeDetector = inject(ChangeDetectorRef);
    const validateAgain = () => {
      untracked(() => this.onValidatorChange());
      // Form errors are not signals, so a template that shows them has to be told.
      changeDetector.markForCheck();
    };
    let isFirst = true;
    effect(() => {
      this.min();
      this.max();
      // The form has just validated the first value; doing it again would emit twice.
      if (!isFirst) validateAgain();
      isFirst = false;
    });
    effect(() => {
      // Follows the calendar and any signal the rule reads. A form may take a new value later, on
      // blur for example, and validates it then.
      const isDisabled = this.hasDisabledDay();
      const { validated } = this;
      if (validated.days === this.days().join() && validated.isDisabled !== isDisabled) {
        validateAgain();
      }
    });
    if (isDevMode()) {
      effect(() => {
        const value = this.value();
        if (value != null && getShape(value) !== this.mode()) {
          console.error(
            `Datepicker: this value does not fit mode "${this.mode()}". Use a date for "single", ` +
              `{ start, end } for "range" and an array for "multiple".`,
            value,
          );
        }
      });
    }
  }

  /** Shows the month of a date without selecting it. */
  navigateTo(value: D): void {
    const jdn = this.toDay(value);
    if (jdn !== null) this.visibleDay.set(jdn);
  }

  /** Empties the value. */
  clear(): void {
    this.write([]);
  }

  /** @internal */
  isDayDisabled(jdn: number): boolean {
    return this.isDisabled() || jdn < this.min() || jdn > this.max() || this.isMarkedDisabled(jdn);
  }

  /** @internal */
  dayInfo(jdn: number): BsDayInfo<D> {
    return { value: this.adapter.toModel(jdn), calendar: this.cal() };
  }

  /** @internal */
  chooseDay(jdn: number): void {
    if (this.isDayDisabled(jdn)) return;
    const visible = this.visibleDay();
    const { next, changed, complete } = choose(this.selection(), this.mode(), jdn);
    if (changed) this.write(next.days);
    this.pending.set(next.pending);
    this.visibleDay.set(this.isMonthShown(jdn, visible) ? visible : jdn);
    if (complete) this.onComplete();
  }

  /** @internal */
  choosePreset({ days, disabled }: Preset): void {
    if (disabled) return;
    const visible = this.visibleDay();
    this.write(days);
    this.visibleDay.set(this.isMonthShown(days[0], visible) ? visible : days[0]);
    this.onComplete();
  }

  /**
   * Drops a range that has no end yet.
   * @internal
   */
  cancelPending(): void {
    this.pending.set(null);
  }

  writeValue(value: V): void {
    this.cancelPending();
    this.value.set(value);
    // Also when the value stays the same: resetting a form must remove text that was not a date.
    this.invalidText.set(null);
  }

  registerOnChange(fn: (value: V) => void): void {
    this.onChange = fn;
    this.isInForm = true;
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

  validate(control: AbstractControl): ValidationErrors | null {
    const text = this.invalidText();
    const days = text === null ? this.readDays(control.value) : [];
    const isDisabled = days.some((day) => this.isMarkedDisabled(day));
    this.validated = { days: days.join(), isDisabled };
    if (text !== null) return { bsDateInvalid: { text } };
    if (!days.length) return null;
    const first = days[0];
    const last = days[days.length - 1];
    const errors: ValidationErrors = {};
    if (first < this.min()) {
      errors['bsDateMin'] = { min: this.minDate(), actual: this.adapter.toModel(first) };
    }
    if (last > this.max()) {
      errors['bsDateMax'] = { max: this.maxDate(), actual: this.adapter.toModel(last) };
    }
    if (isDisabled) errors['bsDateDisabled'] = true;
    return Object.keys(errors).length ? errors : null;
  }

  protected touch(): void {
    this.onTouched();
  }

  /** Whether someone is about to choose a day. */
  protected isInUse(): boolean {
    return this.pending() !== null;
  }

  /** Called when a choice leaves nothing more to choose. */
  protected onComplete(): void {}

  /** Goes back to the first selected day, or to today. */
  protected resetView(): void {
    this.today.set(this.cal().toJulianDay(this.cal().getToday()));
    this.visibleDay.set(this.getInitialDay());
  }

  /** The first selected day, or today within the limits. */
  private getInitialDay(): number {
    return this.days()[0] ?? Math.max(this.min(), Math.min(this.today(), this.max()));
  }

  private readPreset(
    preset: BsDatepickerPresetName | BsDatepickerPreset<D>,
  ): readonly number[] | null {
    const calendar = this.cal();
    const today = this.today();
    if (typeof preset === 'string') {
      return getPreset(preset, today, calendar, this.weekStart());
    }
    const { range } = preset;
    if (typeof range !== 'function') {
      const days = this.readDays(range);
      return days.length ? days : null;
    }
    const { start, end } = range(calendar.fromJulianDay(today), this.dayInfo(today));
    const days = [start, end].map((date) => calendar.toJulianDay(date));
    return days.every(Number.isFinite) ? days.sort((a, b) => a - b) : null;
  }

  private isMarkedDisabled(jdn: number): boolean {
    return this.markDisabled()?.(this.cal().fromJulianDay(jdn), this.dayInfo(jdn)) ?? false;
  }

  private isMonthShown(jdn: number, visibleDay: number, calendar = this.cal()): boolean {
    const first = { ...calendar.fromJulianDay(visibleDay), day: 1 };
    const end = calendar.getNext(first, 'm', this.shownMonths());
    return jdn >= calendar.toJulianDay(first) && jdn < calendar.toJulianDay(end);
  }

  /** Sets the value and tells the form. */
  protected write(days: readonly number[], invalidText: string | null = null): void {
    this.cancelPending();
    const value = this.toValue(days);
    this.value.set(value);
    this.invalidText.set(invalidText);
    this.onChange(value);
  }

  /** Whether the stored format can hold the day: ISO text, for one, ends at the year 9999. */
  protected canStore(jdn: number): boolean {
    return this.toDay(this.adapter.toModel(jdn)) === jdn;
  }

  private toDay(value: D | null | undefined): number | null {
    return value == null ? null : this.adapter.fromModel(value);
  }

  private readDays(value: unknown): readonly number[] {
    const mode = this.mode();
    if (value == null || getShape(value) !== mode) return [];
    const dates =
      mode === 'range'
        ? [(value as BsDateRange<D>).start, (value as BsDateRange<D>).end]
        : ((mode === 'multiple' ? value : [value]) as D[]);
    const days = dates
      .map((date) => this.toDay(date))
      .filter((day) => day !== null)
      .sort((a, b) => a - b);
    if (mode === 'range') return days.length === 2 ? days : [];
    return [...new Set(days)];
  }

  private toValue(days: readonly number[]): V {
    const dates = days.map((day) => this.adapter.toModel(day));
    const value = {
      single: () => dates[0] ?? null,
      range: () => (dates.length ? { start: dates[0], end: dates[1] } : null),
      multiple: () => dates,
    }[this.mode()]();
    return value as V;
  }
}

/** The mode a value is meant for. */
function getShape(value: unknown): BsDatepickerMode {
  if (Array.isArray(value)) return 'multiple';
  const isRange = typeof value === 'object' && value !== null && 'start' in value && 'end' in value;
  return isRange ? 'range' : 'single';
}

/** What every datepicker provides: itself to the calendar inside it, and to Angular's forms. */
export function provideDatepicker(type: () => Type<unknown>): Provider[] {
  const useExisting = forwardRef(type);
  return [
    { provide: BsDatepickerBase, useExisting },
    { provide: NG_VALUE_ACCESSOR, useExisting, multi: true },
    { provide: NG_VALIDATORS, useExisting, multi: true },
  ];
}
