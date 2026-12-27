import { Component, inject, signal } from '@angular/core';
import { BsDateTimeService } from '@whiteink/ngxb/datetime';
import { BsDateTimePipe, BsDurationPipe, BsTimeAgoPipe, BsWeekPipe } from '@whiteink/ngxb/pipes';

@Component({
  selector: 'app-dates-example',
  imports: [BsDateTimePipe, BsDurationPipe, BsTimeAgoPipe, BsWeekPipe],
  template: `
    <table class="table">
      <tbody>
        <tr>
          <th scope="row">bsDateTime</th>
          <td>{{ order | bsDateTime }}</td>
        </tr>
        <tr>
          <th scope="row">in Tehran</th>
          <td>
            <bdi>{{
              order
                | bsDateTime
                  : {
                      locale: 'fa',
                      dateStyle: 'long',
                      timeStyle: 'short',
                      timeZone: 'Asia/Tehran',
                    }
            }}</bdi>
          </td>
        </tr>
        <tr>
          <th scope="row">bsWeek</th>
          <td>
            {{ order | bsWeek }}, or in Iran
            <bdi>{{ order | bsWeek: { calendar: 'persian', locale: 'fa' } }}</bdi>
          </td>
        </tr>
        <tr>
          <th scope="row">bsTimeAgo</th>
          <td>{{ start | bsTimeAgo: dates.now() }}</td>
        </tr>
        <tr>
          <th scope="row">bsDuration</th>
          <td>
            {{ seconds() | bsDuration: 'short' : { unit: 's' } }}, or
            {{ seconds() | bsDuration: 'long' : { unit: 's' } }}, or
            {{ seconds() | bsDuration: 'HH:mm:ss' : { unit: 's' } }}
          </td>
        </tr>
      </tbody>
    </table>
    <label class="form-label" for="dates-seconds">Seconds</label>
    <input
      class="form-control"
      type="number"
      id="dates-seconds"
      [value]="seconds()"
      (input)="seconds.set($any($event.target).valueAsNumber)"
    />
  `,
})
export class DatesExample {
  protected readonly dates = inject(BsDateTimeService);
  protected readonly order = '2026-12-27T05:24:00Z';
  protected readonly start = this.dates.add(new Date(), -5, 'minute');
  protected readonly seconds = signal(5045);
}
