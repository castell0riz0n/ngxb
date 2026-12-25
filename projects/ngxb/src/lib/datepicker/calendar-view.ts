import { Component, computed, inject, signal } from '@angular/core';
import { BsDateIsoAdapter } from './adapters/date-adapters';
import type { BsDateStruct } from './calendars/calendar';
import { BsDatepickerBase } from './datepicker-base';
import { BsDatepickerI18n } from './i18n';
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
  disabled: boolean;
}

/** A month or a year to choose. */
interface Choice {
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
  templateUrl: './calendar-view.html',
  // Bootstrap pads the arrows for its popup, which leaves them too low in an inline calendar.
  styles: `
    :host:not([data-vc-input]) [data-vc='controls'] {
      padding: 0;
    }
  `,
  host: { 'data-vc': 'calendar' },
})
export class CalendarView {
  protected readonly picker = inject(BsDatepickerBase);
  private readonly i18n = inject(BsDatepickerI18n);

  /** The month or year grid that replaces the days of one column. */
  protected readonly grid = signal<{ kind: 'months' | 'years'; column: number } | null>(null);
  private readonly firstYear = signal(0);
  /** The day under the pointer or with focus, for the preview of a range. */
  private readonly hovered = signal<number | null>(null);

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
        start: calendar.toJulianDay(calendar.getNext({ year, month, day: 1 }, 'y', other - year)),
        text,
        label: text,
        current: other === year,
        disabled: this.isOutsideLimits(first, next - 1),
      };
    });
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

  protected selected(day: Day) {
    return selectedState(this.picker.selection(), this.picker.mode(), day.jdn);
  }

  protected preview(day: Day) {
    return hoverState(this.picker.selection(), this.hovered(), day.jdn);
  }

  protected hover(day: Day): void {
    this.hovered.set(day.jdn);
  }

  protected move(way: 'prev' | 'next'): void {
    const step = way === 'next' ? 1 : -1;
    if (this.grid()?.kind === 'years') {
      this.firstYear.update((year) => year + step * YEARS_SHOWN);
    } else {
      this.showMonth(this.picker.cal().getNext(this.firstMonth(), 'm', step));
    }
  }

  protected toggleGrid(kind: 'months' | 'years', column: number): void {
    const open = this.grid();
    this.firstYear.set(this.months()[column].year - Math.floor(YEARS_SHOWN / 2));
    this.grid.set(open?.kind === kind && open.column === column ? null : { kind, column });
  }

  /** Shows the chosen month in the column whose heading was used. */
  protected pick(choice: Choice): void {
    const calendar = this.picker.cal();
    const column = this.grid()?.column ?? 0;
    this.grid.set(null);
    this.showMonth(calendar.getPrev(calendar.fromJulianDay(choice.start), 'm', column));
  }

  private showMonth(date: BsDateStruct): void {
    this.picker.visibleDay.set(this.picker.cal().toJulianDay(date));
  }

  private isOutsideLimits(first: number, last: number): boolean {
    return last < this.picker.min() || first > this.picker.max();
  }

  private toDay(cell: DayCell): Day {
    const ctx = this.picker.i18nContext();
    const { year, month } = cell.date;
    const text = this.i18n.getDayNumerals(cell.date, ctx);
    const label = [
      this.i18n.getWeekdayLabel(ctx.calendar.getDayOfWeek(cell.date), 'long', ctx),
      text,
      this.i18n.getMonthFullName(month, year, ctx),
      this.i18n.getYearNumerals(year, ctx),
    ].join(' ');
    return {
      ...cell,
      iso: isoDates.toModel(cell.jdn),
      text,
      label,
      disabled: this.picker.isDayDisabled(cell.jdn),
    };
  }
}

function rows<T>(columns: number, count: number, create: (index: number) => T): T[][] {
  return Array.from({ length: Math.ceil(count / columns) }, (_, row) =>
    Array.from({ length: Math.min(columns, count - row * columns) }, (_, i) =>
      create(row * columns + i),
    ),
  );
}
