import { Component, inject } from '@angular/core';
import { BsDateTimeService } from '@whiteink/ngxb/datetime';

@Component({
  selector: 'app-summer-time-example',
  template: `
    <dl class="mb-0">
      @for (row of rows; track row.title) {
        <dt>{{ row.title }}</dt>
        <dd>
          <code>{{ row.text }}</code>
        </dd>
      }
    </dl>
  `,
})
export class SummerTimeExample {
  private readonly dates = inject(BsDateTimeService);
  protected readonly rows = [
    { title: 'Saturday at noon', text: this.write(this.saturday()) },
    { title: 'A day later', text: this.write(this.later(1, 'day')) },
    { title: '24 hours later', text: this.write(this.later(24, 'hour')) },
    { title: '2:30 in that night, which no clock shows', text: this.write(this.missing()) },
    { title: 'How long that Sunday is', text: `${this.hours()} hours` },
  ];

  private saturday(): Date {
    return this.dates.fromTimezoneToUtc('2026-03-28T12:00', 'Europe/Berlin');
  }

  private later(amount: number, unit: 'day' | 'hour'): Date {
    return this.dates.add(this.saturday(), amount, unit, { timeZone: 'Europe/Berlin' });
  }

  private missing(): Date {
    return this.dates.fromTimezoneToUtc('2026-03-29T02:30', 'Europe/Berlin');
  }

  private hours(): number {
    const options = { timeZone: 'Europe/Berlin' };
    const [start, end] = [
      this.dates.startOfDay(this.missing(), options),
      this.dates.endOfDay(this.missing(), options),
    ];
    return Math.round((end.getTime() - start.getTime()) / 3_600_000);
  }

  private write(moment: Date): string {
    return this.dates.toLocalIso(moment, 'Europe/Berlin');
  }
}
