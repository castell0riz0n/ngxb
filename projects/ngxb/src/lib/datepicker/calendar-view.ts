import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  Component,
  computed,
  DOCUMENT,
  effect,
  ElementRef,
  inject,
  Injector,
  linkedSignal,
  signal,
} from '@angular/core';
import { BsDateIsoAdapter } from './adapters/date-adapters';
import { BsCalendar, BsDateStruct, mod } from './calendars/calendar';
import { BsDatepickerBase } from './datepicker-base';
import type { BsCalendarFooterContext, BsDayContext } from './day-template';
import { BsDatepickerI18n, BsI18nContext } from './i18n';
import { moveByKey } from './key-movement';
import { buildMonth, DayCell } from './month-grid';
import { hoverState, selectedState } from './selection';

const YEARS_SHOWN = 15;
const MONTH_COLUMNS = 4;
const YEAR_COLUMNS = 5;

const isoDates = new BsDateIsoAdapter();

interface Day extends DayCell {
  iso: string;
  text: string;
  label: string;
  note: string | null;
  disabled: boolean;
  secondary: { date: BsDateStruct; text: string } | null;
}

interface OpenGrid {
  kind: 'months' | 'years';
  column: number;
}

/** A month or a year to choose. */
interface Choice {
  /** Its place in the grid. */
  index: number;
  /** Its first day, as a Julian Day Number. */
  start: number;
  text: string;
  label: string;
  current: boolean;
  disabled: boolean;
}

/** The calendar itself, in the markup that Bootstrap's stylesheet expects. */
@Component({
  selector: 'bs-calendar-view',
  imports: [NgTemplateOutlet],
  templateUrl: './calendar-view.html',
  // Bootstrap pads the arrows for its popup, which leaves them too low in an inline calendar, and
  // stacks every calendar as a popup, which would put an inline one above sticky headers.
  styles: `
    :host {
      outline: 0;
    }
    :host:not([data-vc-input]) {
      z-index: 0;
    }
    :host:not([data-vc-input]) [data-vc='controls'] {
      padding: 0;
    }
    [data-vc-date-btn] {
      position: relative;
    }
    [data-vc-date-btn]:has(.bs-datepicker-secondary) {
      min-block-size: 2.5rem;
    }
    .bs-datepicker-secondary {
      position: absolute;
      inset-block-end: 0.125rem;
      inset-inline-end: 0.1875rem;
      font-size: 0.5625rem;
      line-height: 1;
    }
    /* Without presets, everything stands as if these two were not there. */
    .layout,
    .main {
      display: contents;
    }
    .has-presets {
      display: flex;
      gap: 1rem;
      .main {
        position: relative;
        display: flex;
        flex: 1;
        flex-direction: column;
        min-inline-size: 0;
      }
      [data-vc='controls'] {
        padding: 0;
      }
    }
    .presets {
      display: flex;
      flex: none;
      flex-direction: column;
      gap: 0.125rem;
      button {
        flex: none;
        justify-content: start;
        margin: 0;
      }
      /* Bootstrap's own is too faint on it in the dark. */
      .active {
        color: var(--bs-fg-body);
      }
    }
    @media (width < 576px) {
      .has-presets {
        flex-direction: column;
        gap: 0.5rem;
      }
      /* One row that scrolls, and never makes the calendar wider. */
      .presets {
        flex-direction: row;
        inline-size: 0;
        min-inline-size: 100%;
        padding: 0.25rem;
        overflow-x: auto;
        scrollbar-width: thin;
      }
    }
    .bs-datepicker-footer {
      margin-block-start: 0.5rem;
    }
    @media (forced-colors: active) {
      [data-vc-arrow]::before {
        background-color: ButtonText;
      }
      [data-vc-date-disabled] [data-vc-date-btn] {
        color: GrayText;
      }
      [data-vc-date-hover] [data-vc-date-btn] {
        border-block: 2px dashed Highlight;
      }
      [data-vc-date-selected='middle'] [data-vc-date-btn] {
        border-block: 2px solid Highlight;
      }
      [data-vc-date-selected]:not([data-vc-date-selected='middle']) [data-vc-date-btn],
      .presets .active,
      [data-vc-months-month-selected],
      [data-vc-years-year-selected] {
        color: HighlightText;
        background-color: Highlight;
        /* Or the browser puts a plate behind the text. */
        forced-color-adjust: none;
      }
      [data-vc-date-selected]:not([data-vc-date-selected='middle'])
        [data-vc-date-btn]:focus-visible,
      .presets .active:focus-visible,
      [data-vc-months-month-selected]:focus-visible,
      [data-vc-years-year-selected]:focus-visible {
        outline: 2px solid HighlightText;
        outline-offset: -4px;
      }
    }
  `,
  host: { 'data-vc': 'calendar', tabindex: '-1' },
})
export class CalendarView {
  protected readonly picker = inject(BsDatepickerBase);
  private readonly i18n = inject(BsDatepickerI18n);
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  /** The month or year grid that replaces the days of one column. */
  protected readonly grid = linkedSignal<{ count: number; calendar: BsCalendar }, OpenGrid | null>({
    source: () => ({ count: this.picker.shownMonths(), calendar: this.picker.cal() }),
    computation: ({ count, calendar }, previous) => {
      const open = previous?.value;
      // Its years and months mean something else in another calendar.
      return open && previous.source.calendar === calendar && open.column < count ? open : null;
    },
  });
  private readonly firstYear = signal(0);
  /** The day under the pointer or with focus, for the preview of a range. */
  private readonly hovered = signal<number | null>(null);
  private readonly focusedDay = signal<number | null>(null);
  private readonly focusedChoice = signal<number | null>(null);

  private readonly firstMonth = computed<BsDateStruct>(() => ({
    ...this.picker.cal().fromJulianDay(this.picker.visibleDay()),
    day: 1,
  }));

  protected readonly months = computed(() =>
    Array.from({ length: this.picker.shownMonths() }, (_, i) => {
      const ctx = this.picker.i18nContext();
      const { year, month } = ctx.calendar.getNext(this.firstMonth(), 'm', i);
      const grid = buildMonth(ctx.calendar, year, month, this.picker.weekStart());
      return {
        name: this.i18n.getMonthFullName(month, year, ctx),
        yearText: this.i18n.getYearNumerals(year, ctx),
        year,
        month,
        weeks: grid.weeks.map((week) => week.map((cell) => this.toDay(cell))),
      };
    }),
  );

  protected readonly weekdays = computed(() => {
    const ctx = this.picker.i18nContext();
    const { weekdays } = buildMonth(
      ctx.calendar,
      this.firstMonth().year,
      this.firstMonth().month,
      this.picker.weekStart(),
    );
    const labels = (width: 'short' | 'narrow' | 'long') =>
      weekdays.map((weekday) => this.i18n.getWeekdayLabel(weekday, width, ctx));
    const short = labels('short');
    // Some languages have no real short form, and a full name does not fit above a day.
    const texts = short.every((label) => label.length <= 4) ? short : labels('narrow');
    return labels('long').map((label, i) => ({ label, text: texts[i] }));
  });

  /** The months or years of the open grid, in rows. */
  protected readonly choices = computed<Choice[][]>(() => {
    const open = this.grid();
    if (!open) return [];
    const ctx = this.picker.i18nContext();
    const { calendar } = ctx;
    const { year, month } = this.months()[open.column];
    if (open.kind === 'months') {
      return rows(MONTH_COLUMNS, calendar.getMonths(year), (i) => {
        const start = calendar.toJulianDay({ year, month: i + 1, day: 1 });
        return {
          index: i,
          start,
          text: this.i18n.getMonthShortName(i + 1, year, ctx),
          label: this.i18n.getMonthFullName(i + 1, year, ctx),
          current: i + 1 === month,
          disabled: this.isOutsideLimits(start, start + calendar.getDaysInMonth(year, i + 1) - 1),
        };
      });
    }
    return rows(YEAR_COLUMNS, YEARS_SHOWN, (i) => {
      const other = this.firstYear() + i;
      const text = this.i18n.getYearNumerals(other, ctx);
      const first = calendar.toJulianDay({ year: other, month: 1, day: 1 });
      const next = calendar.toJulianDay({ year: other + 1, month: 1, day: 1 });
      return {
        index: i,
        start: calendar.toJulianDay(calendar.getNext({ year, month, day: 1 }, 'y', other - year)),
        text,
        label: text,
        current: other === year,
        disabled: this.isOutsideLimits(first, next - 1),
      };
    });
  });

  /** The one day that Tab reaches: focused, else selected, else today, else the first available. */
  protected readonly tabStop = computed(() => {
    const days = this.months()
      .flatMap((month) => month.weeks.flat())
      .filter((day) => day.month === 'current');
    const isShown = (jdn: number | null) => days.some((day) => day.jdn === jdn);
    const wanted = [this.focusedDay(), ...this.picker.selection().days, this.picker.today()];
    return wanted.find(isShown) ?? (days.find((day) => !day.disabled) ?? days[0]).jdn;
  });

  /** The one month or year that Tab reaches, by its place in the grid. */
  protected readonly choiceStop = computed(() => {
    const choices = this.choices().flat();
    const isAvailable = (index: number | null) => index !== null && !choices[index]?.disabled;
    const current = choices.findIndex((choice) => choice.current);
    const wanted = [this.focusedChoice(), current === -1 ? null : current];
    return wanted.find(isAvailable) ?? choices.findIndex((choice) => !choice.disabled);
  });

  /** What each arrow moves to, or `null` where it would leave the limits. */
  protected readonly arrows = computed(() => {
    const { labels } = this.picker;
    const calendar = this.picker.cal();
    const kind = this.grid()?.kind;
    if (kind === 'years') {
      const start = (year: number) => calendar.toJulianDay({ year, month: 1, day: 1 });
      const first = this.firstYear();
      return {
        prev: { label: labels.previousYears, enabled: start(first) > this.picker.min() },
        next: {
          label: labels.nextYears,
          enabled: start(first + YEARS_SHOWN) <= this.picker.max(),
        },
      };
    }
    const first = this.firstMonth();
    const after = calendar.getNext(first, 'm', this.picker.shownMonths());
    return {
      prev: {
        label: labels.previousMonth,
        enabled: !kind && calendar.toJulianDay(first) > this.picker.min(),
      },
      next: {
        label: labels.nextMonth,
        enabled: !kind && calendar.toJulianDay(after) <= this.picker.max(),
      },
    };
  });

  protected readonly footer: BsCalendarFooterContext = {
    $implicit: {
      chooseToday: () => this.picker.chooseDay(this.picker.today()),
      clear: () => {
        if (!this.picker.isDisabled()) this.picker.clear();
      },
    },
  };

  constructor() {
    let shown = this.picker.shownMonths();
    effect(() => {
      const count = this.picker.shownMonths();
      // Drawing fewer or more months replaces buttons, which may include the one with focus.
      if (count !== shown && this.host.contains(this.document.activeElement)) this.focusTabStop();
      shown = count;
    });
  }

  protected selected(day: Day) {
    return selectedState(this.picker.selection(), this.picker.mode(), day.jdn);
  }

  protected preview(day: Day) {
    return hoverState(this.picker.selection(), this.hovered(), day.jdn);
  }

  protected context(day: Day): BsDayContext {
    const selection = this.selected(day);
    return {
      $implicit: day.date,
      ...this.picker.dayInfo(day.jdn),
      text: day.text,
      selected: selection !== null,
      disabled: day.disabled,
      today: day.jdn === this.picker.today(),
      outside: day.month !== 'current',
      inRange: this.picker.mode() === 'range' && (selection !== null || this.preview(day) !== null),
      secondary: day.secondary?.date ?? null,
      note: day.note,
    };
  }

  protected hover(day: Day): void {
    this.hovered.set(day.jdn);
  }

  protected onDayFocus(day: Day): void {
    this.hover(day);
    this.focusedDay.set(day.jdn);
  }

  protected choose(day: Day): void {
    this.focusedDay.set(day.jdn);
    this.picker.chooseDay(day.jdn);
    // The month may have changed, and with it the day of the button that has focus.
    if (this.host.contains(this.document.activeElement)) this.focusTabStop();
  }

  /** Moves focus to the tab stop of the grid on screen, once it is drawn. */
  focusTabStop(): void {
    // Drawing may remove the focused button. Without this, focus would seem to leave the calendar.
    if (this.host.contains(this.document.activeElement)) this.host.focus({ preventScroll: true });
    afterNextRender(
      () => this.host.querySelector<HTMLElement>('[role="gridcell"] > [tabindex="0"]')?.focus(),
      { injector: this.injector },
    );
  }

  protected onDayKey(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const from = this.focusedDay() ?? this.tabStop();
    const target = moveByKey(this.picker.cal(), from, event.key, {
      shift: event.shiftKey,
      rtl: this.isRtl(),
      firstDayOfWeek: this.picker.weekStart(),
    });
    if (target === null) return;
    event.preventDefault();
    this.focusDay(this.limit(target));
  }

  protected onChoiceKey(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const { key } = event;
    const isYears = this.grid()?.kind === 'years';
    const columns = isYears ? YEAR_COLUMNS : MONTH_COLUMNS;
    if (isYears && (key === 'PageUp' || key === 'PageDown')) {
      event.preventDefault();
      const way = key === 'PageUp' ? 'prev' : 'next';
      if (this.arrows()[way].enabled) this.move(way);
      this.focusTabStop();
      return;
    }

    const choices = this.choices().flat();
    const from = this.choiceStop();
    const rowStart = from - mod(from, columns);
    const forward = this.isRtl() ? -1 : 1;
    // Where the search for an available choice starts, and which way it goes.
    const search: Record<string, [start: number, step: number]> = {
      ArrowRight: [from + forward, forward],
      ArrowLeft: [from - forward, -forward],
      ArrowDown: [from + columns, columns],
      ArrowUp: [from - columns, -columns],
      Home: [rowStart, 1],
      End: [Math.min(rowStart + columns, choices.length) - 1, -1],
    };
    if (!(key in search)) return;
    event.preventDefault();
    const [start, step] = search[key];
    let index = start;
    while (choices[index]?.disabled) index += step;
    if (!choices[index]) return;
    this.focusedChoice.set(index);
    this.host
      .querySelectorAll<HTMLElement>('[data-vc-months-month], [data-vc-years-year]')
      [index].focus();
  }

  protected move(way: 'prev' | 'next'): void {
    const step = way === 'next' ? 1 : -1;
    if (this.grid()?.kind === 'years') {
      this.firstYear.update((year) => year + step * YEARS_SHOWN);
    } else {
      this.showMonth(this.picker.cal().getNext(this.firstMonth(), 'm', step));
    }
    // An arrow that has just been hidden would lose focus to nowhere.
    if (!this.arrows()[way].enabled) this.focusTabStop();
  }

  protected toggleGrid(kind: 'months' | 'years', column: number): void {
    const open = this.grid();
    this.firstYear.set(this.months()[column].year - Math.floor(YEARS_SHOWN / 2));
    this.focusedChoice.set(null);
    this.grid.set(open?.kind === kind && open.column === column ? null : { kind, column });
    this.focusTabStop();
  }

  /** Shows the chosen month in the column whose heading was used. */
  protected pick(choice: Choice): void {
    const calendar = this.picker.cal();
    const column = this.grid()?.column ?? 0;
    const { year, month } = calendar.fromJulianDay(choice.start);
    const { day } = calendar.fromJulianDay(this.tabStop());
    const target = { year, month, day: Math.min(day, calendar.getDaysInMonth(year, month)) };
    this.grid.set(null);
    this.showMonth(calendar.getPrev({ year, month, day: 1 }, 'm', column));
    this.focusDay(this.limit(calendar.toJulianDay(target)));
  }

  /** Focuses a day, moving the months shown only as far as needed. */
  private focusDay(jdn: number): void {
    const calendar = this.picker.cal();
    const first = this.firstMonth();
    const last = calendar.getNext(first, 'm', this.picker.shownMonths() - 1);
    const target = { ...calendar.fromJulianDay(jdn), day: 1 };
    const start = calendar.toJulianDay(target);
    if (start < calendar.toJulianDay(first)) {
      this.showMonth(target);
    } else if (start > calendar.toJulianDay(last)) {
      this.showMonth(calendar.getPrev(target, 'm', this.picker.shownMonths() - 1));
    }
    this.focusedDay.set(jdn);
    // Straight to a day already drawn: a stop at the calendar would be announced at every key.
    const day = this.host.querySelector<HTMLElement>(
      `[data-vc-date="${isoDates.toModel(jdn)}"][data-vc-date-month="current"] > button`,
    );
    if (day && this.firstMonth() === first) day.focus();
    else this.focusTabStop();
  }

  private limit(jdn: number): number {
    return Math.max(this.picker.min(), Math.min(jdn, this.picker.max()));
  }

  private isRtl(): boolean {
    return getComputedStyle(this.host).direction === 'rtl';
  }

  private showMonth(date: BsDateStruct): void {
    this.picker.visibleDay.set(this.picker.cal().toJulianDay(date));
  }

  private isOutsideLimits(first: number, last: number): boolean {
    return last < this.picker.min() || first > this.picker.max();
  }

  private toDay(cell: DayCell): Day {
    const ctx = this.picker.i18nContext();
    const other = this.picker.secondaryContext();
    const otherDate = other?.calendar.fromJulianDay(cell.jdn);
    const names = [this.getName(cell.date, ctx)];
    if (other && otherDate) names.push(this.getName(otherDate, other));
    const note = this.picker.dayNote()?.(cell.date, this.picker.dayInfo(cell.jdn)) || null;
    if (note) names.push(note);
    return {
      ...cell,
      iso: isoDates.toModel(cell.jdn),
      text: this.i18n.getDayNumerals(cell.date, ctx),
      label: names.join(', '),
      note,
      disabled: this.picker.isDayDisabled(cell.jdn),
      secondary:
        other && otherDate
          ? { date: otherDate, text: this.i18n.getDayNumerals(otherDate, other) }
          : null,
    };
  }

  /** The date in full, for screen readers. */
  private getName(date: BsDateStruct, ctx: BsI18nContext): string {
    return [
      this.i18n.getWeekdayLabel(ctx.calendar.getDayOfWeek(date), 'long', ctx),
      this.i18n.getDayNumerals(date, ctx),
      this.i18n.getMonthFullName(date.month, date.year, ctx),
      this.i18n.getYearNumerals(date.year, ctx),
    ].join(' ');
  }
}

function rows<T>(columns: number, count: number, create: (index: number) => T): T[][] {
  return Array.from({ length: Math.ceil(count / columns) }, (_, row) =>
    Array.from({ length: Math.min(columns, count - row * columns) }, (_, i) =>
      create(row * columns + i),
    ),
  );
}
