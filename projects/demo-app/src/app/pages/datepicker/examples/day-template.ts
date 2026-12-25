import { Component, inject, signal } from '@angular/core';
import { BsDatepicker, BsDayTemplate } from '@whiteink/ngxb/datepicker';
import { DemoSettings } from '../../../core/settings';

@Component({
  selector: 'app-day-template-example',
  imports: [BsDatepicker, BsDayTemplate],
  template: `
    <ng-template #day bsDay let-text="text" let-value="value" let-outside="outside">
      <span class="day" [class.holiday]="holidays.has(value)">
        {{ text }}
        @if (!outside) {
          <small>{{ price(value) }}</small>
        }
      </span>
    </ng-template>
    <bs-datepicker
      aria-label="Departure date"
      [dayTemplate]="day"
      [calendar]="calendar()"
      [(value)]="date"
    />
    <p class="form-text">Holidays are underlined. The prices are made up.</p>
  `,
  styles: `
    .day {
      display: grid;
      line-height: 1.1;
    }
    .holiday {
      font-weight: 700;
      text-decoration: underline;
    }
    small {
      font-size: 0.625rem;
      font-weight: 400;
    }
  `,
})
export class DayTemplateExample {
  protected readonly calendar = inject(DemoSettings).calendar;
  protected readonly date = signal<string | null>('2026-12-25');
  // Stored dates mean the same day in every calendar.
  protected readonly holidays = new Set<unknown>(['2026-12-25', '2027-01-01', '2027-03-21']);

  protected price(value: unknown): number {
    return 40 + ((Number(String(value).slice(-2)) * 7) % 30);
  }
}
