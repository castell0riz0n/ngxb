import { Component, inject, signal } from '@angular/core';
import {
  BsScheduler,
  BsSchedulerChange,
  BsSchedulerEvent,
  BsSchedulerExternalItem,
  BsSchedulerItem,
  BsSchedulerSlot,
} from '@whiteink/ngxb/scheduler';
import { DemoSettings } from '../../../core/settings';

@Component({
  selector: 'app-outside-example',
  imports: [BsScheduler, BsSchedulerItem],
  template: `
    <div class="d-flex gap-2 mb-3" role="group" aria-label="Tasks">
      @for (task of tasks(); track task.title) {
        <button
          type="button"
          class="btn-outline theme-secondary btn-sm"
          [bsSchedulerItem]="task"
          [class.active]="task === chosen()"
          [attr.aria-pressed]="task === chosen()"
          (click)="chosen.set(task === chosen() ? null : task)"
        >
          {{ task.title }}
        </button>
      } @empty {
        <span>Every task has its place.</span>
      }
    </div>
    <bs-scheduler
      aria-label="Tasks"
      view="week"
      [calendar]="calendar()"
      [events]="events()"
      [(date)]="date"
      (externalDrop)="put($event.item, $event)"
      (slotClick)="putChosen($event)"
      (eventDrop)="move($event)"
      (eventResize)="move($event)"
    />
  `,
})
export class OutsideExample {
  protected readonly calendar = inject(DemoSettings).calendar;
  protected readonly date = signal<string | null>('2026-12-15');
  protected readonly chosen = signal<BsSchedulerExternalItem | null>(null);
  protected readonly tasks = signal<BsSchedulerExternalItem[]>([
    { title: 'Write the report', minutes: 120 },
    { title: 'Call the bank', minutes: 30 },
  ]);
  protected readonly events = signal<BsSchedulerEvent[]>([]);

  protected put(item: BsSchedulerExternalItem, slot: BsSchedulerSlot): void {
    this.tasks.update((tasks) => tasks.filter((task) => task !== item));
    this.events.update((events) => [...events, { ...slot, id: item.title, title: item.title }]);
  }

  protected putChosen(slot: BsSchedulerSlot): void {
    const item = this.chosen();
    if (!item) return;
    const minutes = item.minutes ?? 60;
    const end = slot.allDay ? slot.end : new Date(slot.start.getTime() + minutes * 60_000);
    this.put(item, { ...slot, end });
    this.chosen.set(null);
  }

  protected move({ event, newStart, newEnd }: BsSchedulerChange): void {
    this.events.update((events) =>
      events.map((other) => (other === event ? { ...event, start: newStart, end: newEnd } : other)),
    );
  }
}
