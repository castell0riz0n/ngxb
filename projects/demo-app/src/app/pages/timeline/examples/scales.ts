import { Component, inject, signal } from '@angular/core';
import { BsTimeline, BsTimelineItem, BsTimelineScale } from '@whiteink/ngxb/timeline';
import { DemoSettings } from '../../../core/settings';

@Component({
  selector: 'app-scales-example',
  imports: [BsTimeline],
  template: `
    <div class="mb-3" role="group" aria-label="Scale">
      @for (name of scales; track name) {
        <button
          type="button"
          class="btn-outline theme-secondary btn-sm"
          [attr.aria-pressed]="scale() === name"
          (click)="scale.set(name)"
        >
          {{ name }}
        </button>
      }
    </div>
    <bs-timeline
      [items]="items"
      [lanes]="lanes"
      showNavigation
      [(date)]="date"
      [scale]="scale()"
      visibleDays="3"
      monthRange="2"
      [calendar]="calendar()"
      [locale]="locale()"
    />
  `,
})
export class ScalesExample {
  protected readonly calendar = inject(DemoSettings).calendar;
  protected readonly locale = inject(DemoSettings).locale;
  protected readonly scales: BsTimelineScale[] = ['month-grid', 'day', '12h', '6h', '4h', '2h'];
  protected readonly scale = signal<BsTimelineScale>('6h');
  protected readonly date = signal<Date | undefined>(new Date(2026, 11, 21));
  protected readonly lanes = [
    { id: 1, title: 'Room 1' },
    { id: 2, title: 'Room 2' },
  ];
  protected readonly items: BsTimelineItem[] = [
    { id: 1, title: 'Workshop', start: at(21, 8), end: at(21, 18), laneId: 1 },
    { id: 2, title: 'Night shift', start: at(21, 22), end: at(22, 6), laneId: 2 },
    { id: 3, title: 'Fair', start: at(22, 12), end: at(24, 0), laneId: 1 },
  ];
}

function at(date: number, hours: number): Date {
  return new Date(2026, 11, date, hours);
}
