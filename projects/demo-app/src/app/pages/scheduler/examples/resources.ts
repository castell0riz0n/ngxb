import { Component, inject, signal } from '@angular/core';
import { BsScheduler, BsSchedulerChange, BsSchedulerEvent } from '@whiteink/ngxb/scheduler';
import { BsToastService } from '@whiteink/ngxb/toast';
import { DemoSettings } from '../../../core/settings';

@Component({
  selector: 'app-resources-example',
  imports: [BsScheduler],
  template: `
    <bs-scheduler
      aria-label="Rooms"
      view="day"
      startHour="8"
      endHour="18"
      [views]="['day']"
      [calendar]="calendar()"
      [resources]="rooms"
      [events]="events()"
      [(date)]="date"
      (eventDrop)="move($event)"
    />
  `,
})
export class ResourcesExample {
  private readonly toasts = inject(BsToastService);
  protected readonly calendar = inject(DemoSettings).calendar;
  protected readonly date = signal<string | null>('2026-12-15');
  protected readonly rooms = [
    { id: 'garden', title: 'Garden room' },
    { id: 'tower', title: 'Tower room' },
    { id: 'cellar', title: 'Cellar (full)' },
  ];
  protected readonly events = signal<BsSchedulerEvent[]>([
    {
      id: 1,
      title: 'Choir',
      start: new Date(2026, 11, 15, 10),
      end: new Date(2026, 11, 15, 12),
      resourceId: 'garden',
    },
    {
      id: 2,
      title: 'Chess',
      start: new Date(2026, 11, 15, 11),
      end: new Date(2026, 11, 15, 13),
      resourceId: 'tower',
      color: 'success',
    },
  ]);

  protected move({ event, newStart, newEnd, newResourceId, revert }: BsSchedulerChange): void {
    if (newResourceId === 'cellar') {
      revert();
      this.toasts.show('Nobody else fits into the cellar.', { variant: 'warning' });
      return;
    }
    this.events.update((events) =>
      events.map((other) =>
        other === event
          ? { ...event, start: newStart, end: newEnd, resourceId: newResourceId }
          : other,
      ),
    );
  }
}
