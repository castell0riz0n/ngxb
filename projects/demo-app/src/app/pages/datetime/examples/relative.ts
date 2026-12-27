import { Component, inject } from '@angular/core';
import { BsDateTimeService } from '@whiteink/ngxb/datetime';

@Component({
  selector: 'app-relative-example',
  template: `
    <ul class="mb-0">
      @for (moment of moments; track moment) {
        <li>
          {{ dates.formatRelative(moment, dates.now()) }},
          <bdi lang="fa">{{ dates.formatRelative(moment, dates.now(), 'fa') }}</bdi>
        </li>
      }
    </ul>
  `,
})
export class RelativeExample {
  protected readonly dates = inject(BsDateTimeService);
  private readonly start = new Date();
  protected readonly moments = [
    this.start,
    this.dates.add(this.start, -2, 'hour'),
    this.dates.add(this.start, 3, 'day'),
    this.dates.add(this.start, -2, 'month'),
  ];
}
