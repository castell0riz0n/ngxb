import { Component, computed, signal } from '@angular/core';
import {
  BsCalendarGregorian,
  BsCalendarHebrew,
  BsCalendarHijri,
  BsCalendarJalali,
} from '@whiteink/ngxb/datepicker';
import { BsScheduler, BsSchedulerEvent } from '@whiteink/ngxb/scheduler';

const GREGORIAN = new BsCalendarGregorian();
const JALALI = new BsCalendarJalali();

@Component({
  selector: 'app-calendars-example',
  imports: [BsScheduler],
  template: `
    <bs-scheduler
      aria-label="Holidays"
      [dir]="chosen().calendar.defaultDir"
      [calendar]="chosen().calendar"
      [locale]="chosen().locale"
      [secondaryCalendar]="chosen().second"
      [events]="events"
      [(date)]="date"
    >
      <div bsSchedulerActions class="btn-group" role="group" aria-label="Calendar">
        @for (item of calendars; track item.name) {
          <button
            type="button"
            class="btn-outline theme-secondary btn-sm"
            [class.active]="item === chosen()"
            [attr.aria-pressed]="item === chosen()"
            (click)="name.set(item.name)"
          >
            {{ item.name }}
          </button>
        }
      </div>
    </bs-scheduler>
  `,
})
export class CalendarsExample {
  protected readonly calendars = [
    { name: 'Jalali', calendar: JALALI, locale: 'fa', second: GREGORIAN },
    { name: 'Gregorian', calendar: GREGORIAN, locale: 'en', second: JALALI },
    { name: 'Hijri', calendar: new BsCalendarHijri(), locale: 'ar', second: GREGORIAN },
    { name: 'Hebrew', calendar: new BsCalendarHebrew(), locale: 'he', second: GREGORIAN },
  ];
  protected readonly name = signal('Jalali');
  protected readonly chosen = computed(() =>
    this.calendars.find(({ name }) => name === this.name())!,
  );
  protected readonly date = signal<string | null>('2026-12-21');
  protected readonly events: BsSchedulerEvent[] = [
    {
      id: 1,
      title: 'یلدا',
      start: new Date(2026, 11, 21, 19),
      end: new Date(2026, 11, 21, 23, 30),
      color: 'danger',
    },
    {
      id: 2,
      title: 'Christmas',
      start: new Date(2026, 11, 25),
      end: new Date(2026, 11, 27),
      allDay: true,
      color: 'success',
    },
  ];
}
