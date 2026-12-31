import { Component, computed, inject, signal } from '@angular/core';
import { BsDateTimeService } from '@whiteink/ngxb/datetime';

@Component({
  selector: 'app-business-example',
  template: `
    <label class="form-label" for="ordered">Ordered on</label>
    <input
      class="form-control"
      type="date"
      id="ordered"
      [value]="day()"
      (input)="day.set($any($event.target).value)"
    />
    @if (dates.isValid(day())) {
      <p class="mt-3 mb-1">
        That is {{ dates.isBusinessDay(day(), options) ? 'a business day' : 'a day off' }}. It
        arrives three business days later, on <strong>{{ arrives() }}</strong>.
      </p>
      <p class="mb-0">Until the end of January, people work on {{ left() }} days.</p>
    }
  `,
})
export class BusinessExample {
  protected readonly dates = inject(BsDateTimeService);
  protected readonly day = signal('2026-12-23');
  // For the whole app, they stand in provideBsConfig({ datetime: { holidays } }).
  protected readonly options = { holidays: ['2026-12-25', '2027-01-01'] };
  protected readonly arrives = computed(() =>
    this.dates.format(this.dates.addBusinessDays(this.day(), 3, this.options), {
      dateStyle: 'full',
    }),
  );
  protected readonly left = computed(() =>
    this.dates.businessDaysBetween(this.day(), '2027-02-01', this.options),
  );
}
