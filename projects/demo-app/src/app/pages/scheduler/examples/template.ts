import { Component, inject, signal } from '@angular/core';
import {
  BsScheduler,
  BsSchedulerDayTemplate,
  BsSchedulerEvent,
  BsSchedulerEventTemplate,
  BsSchedulerSlotTemplate,
} from '@whiteink/ngxb/scheduler';
import { DemoSettings } from '../../../core/settings';

@Component({
  selector: 'app-template-example',
  imports: [BsScheduler, BsSchedulerDayTemplate, BsSchedulerEventTemplate, BsSchedulerSlotTemplate],
  template: `
    <bs-scheduler
      aria-label="Matches"
      [calendar]="calendar()"
      [editable]="false"
      [selectable]="false"
      [events]="events"
      [(date)]="date"
    >
      <ng-template [bsSchedulerEvent]="events" let-event let-time="time">
        <i class="bi bi-trophy" aria-hidden="true"></i>
        {{ time }} {{ event.title }} ({{ event.data?.place }})
      </ng-template>
      <ng-template bsSchedulerDay let-day>
        @if (day.getDay() === 0) {
          <span class="ms-auto">closed</span>
        }
      </ng-template>
      <ng-template bsSchedulerSlot let-slot>
        @if (slot.start.getHours() === 12) {
          <span class="px-1">break</span>
        }
      </ng-template>
    </bs-scheduler>
  `,
})
export class TemplateExample {
  protected readonly calendar = inject(DemoSettings).calendar;
  protected readonly date = signal<string | null>('2026-12-15');
  protected readonly events: BsSchedulerEvent<{ place: string }>[] = [
    {
      id: 1,
      title: 'Blue – Red',
      start: new Date(2026, 11, 12, 18),
      end: new Date(2026, 11, 12, 20),
      data: { place: 'home' },
    },
    {
      id: 2,
      title: 'Green – Blue',
      start: new Date(2026, 11, 19, 16),
      end: new Date(2026, 11, 19, 18),
      color: 'success',
      data: { place: 'away' },
    },
  ];
}
