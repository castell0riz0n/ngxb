import { Component, computed, inject, signal } from '@angular/core';
import { BsContextMenuItem } from '@whiteink/ngxb/context-menu';
import { BS_IRAN_SOLAR_HOLIDAYS, bsIranSolarHolidayDates } from '@whiteink/ngxb/persian-data';
import { BsScheduler, BsSchedulerChange, BsSchedulerEvent } from '@whiteink/ngxb/scheduler';
import { BsToastService } from '@whiteink/ngxb/toast';
import { DemoSettings } from '../../core/settings';
import { TODAY } from '../data';

const at = (day: number, hour = 0, minute = 0) => new Date(2026, 11, day, hour, minute);

/** For those who read the calendar of Iran, its holidays in the years around this one. */
const IRAN: BsSchedulerEvent[] = [1404, 1405, 1406].flatMap((year) =>
  bsIranSolarHolidayDates(year).map((day, i) => ({
    id: day,
    title: BS_IRAN_SOLAR_HOLIDAYS[i].name,
    start: new Date(`${day}T00:00`),
    end: new Date(`${day}T00:00`),
    allDay: true,
    color: 'secondary',
    editable: false,
  })),
);

/** What happens at the school. Holidays stay where they are. */
@Component({
  selector: 'app-school-calendar',
  imports: [BsScheduler],
  template: `
    <h1 class="mb-3">Calendar</h1>
    <bs-scheduler
      aria-label="Calendar of the school"
      showFullscreen
      [calendar]="settings.calendar()"
      [locale]="settings.locale()"
      [events]="shown()"
      [eventMenu]="menu"
      [(date)]="date"
      (eventDrop)="change($event)"
      (eventResize)="change($event)"
    />
  `,
})
export class SchoolCalendar {
  protected readonly settings = inject(DemoSettings);
  private readonly toasts = inject(BsToastService);
  protected readonly date = signal<string | null>(TODAY);
  protected readonly events = signal<BsSchedulerEvent[]>([
    { id: 'choir', title: 'Choir concert', start: at(17, 18), end: at(17, 20), category: 'Hall' },
    {
      id: 'parents',
      title: 'Parents’ evening',
      start: at(9, 17),
      end: at(9, 19, 30),
      color: 'success',
    },
    { id: 'exams', title: 'Exams', start: at(14), end: at(17), allDay: true, color: 'warning' },
    {
      id: 'holidays',
      title: 'Winter holidays',
      start: at(21),
      end: new Date(2027, 0, 4),
      allDay: true,
      color: 'danger',
      editable: false,
    },
  ]);
  protected readonly shown = computed(() =>
    this.settings.calendar().id === 'jalali' ? [...this.events(), ...IRAN] : this.events(),
  );
  protected readonly menu: BsContextMenuItem<BsSchedulerEvent>[] = [
    {
      label: 'Cancel it',
      icon: 'bi bi-trash',
      danger: true,
      action: ({ id }) => this.events.update((events) => events.filter((event) => event.id !== id)),
    },
  ];

  protected change({ event, newStart, newEnd, revert }: BsSchedulerChange): void {
    if (newEnd > at(21) && newStart < new Date(2027, 0, 4)) {
      revert();
      this.toasts.show('Nobody is here in the holidays.', { variant: 'warning' });
      return;
    }
    this.events.update((events) =>
      events.map((other) => (other === event ? { ...event, start: newStart, end: newEnd } : other)),
    );
  }
}
