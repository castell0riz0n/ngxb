import { Component, computed, inject, signal } from '@angular/core';
import { BsDateTimeService, BsDateUnit } from '@whiteink/ngxb/datetime';

@Component({
  selector: 'app-diff-example',
  template: `
    <label class="form-label" for="diff-day">Born on</label>
    <input
      class="form-control mb-3"
      type="date"
      id="diff-day"
      [value]="day()"
      (input)="day.set($any($event.target).value)"
    />
    @if (age(); as age) {
      <p>{{ age.years }} years old, which is {{ age.days }} days.</p>
    }
    <dl class="mb-0">
      @for (row of rows(); track row.unit) {
        <dt>This {{ row.unit }}</dt>
        <dd>{{ row.start }} to {{ row.end }}</dd>
      }
    </dl>
  `,
})
export class DiffExample {
  private readonly dates = inject(BsDateTimeService);
  private readonly units: BsDateUnit[] = ['week', 'month', 'quarter', 'year'];
  protected readonly day = signal('2000-02-29');

  protected readonly age = computed(() => {
    const [day, now] = [this.day(), this.dates.now()];
    if (!this.dates.isValid(day)) return null;
    return { years: this.dates.diff(day, now, 'year'), days: this.dates.diff(day, now, 'day') };
  });

  protected readonly rows = computed(() =>
    this.units.map((unit) => ({
      unit,
      start: this.write(this.dates.startOf(this.dates.now(), unit)),
      end: this.write(this.dates.endOf(this.dates.now(), unit)),
    })),
  );

  private write(date: Date): string {
    return this.dates.format(date, { dateStyle: 'medium' });
  }
}
