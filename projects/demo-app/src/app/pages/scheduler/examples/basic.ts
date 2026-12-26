import { Component, inject, signal } from '@angular/core';
import { BsContextMenuItem } from '@whiteink/ngxb/context-menu';
import { BsDialogService } from '@whiteink/ngxb/dialog';
import {
  BsScheduler,
  BsSchedulerChange,
  BsSchedulerEvent,
  BsSchedulerSlot,
  BsSchedulerView,
} from '@whiteink/ngxb/scheduler';
import { DemoSettings } from '../../../core/settings';

@Component({
  selector: 'app-basic-example',
  imports: [BsScheduler],
  template: `
    <bs-scheduler
      aria-label="My calendar"
      showFullscreen
      [calendar]="calendar()"
      [locale]="locale()"
      [events]="events()"
      [eventMenu]="eventMenu"
      [slotMenu]="slotMenu"
      [(view)]="view"
      [(date)]="date"
      (slotClick)="add($event)"
      (rangeSelect)="add($event)"
      (eventClick)="last.set($event.event.title + ' was clicked.')"
      (eventDrop)="change($event)"
      (eventResize)="change($event)"
    />
    <p class="mt-3 mb-0" role="status">{{ last() }}</p>
  `,
})
export class BasicExample {
  private readonly dialogs = inject(BsDialogService);
  protected readonly calendar = inject(DemoSettings).calendar;
  protected readonly locale = inject(DemoSettings).locale;
  protected readonly view = signal<BsSchedulerView>('month');
  protected readonly date = signal<string | null>('2026-12-15');
  protected readonly last = signal('');
  private count = 0;

  protected readonly events = signal<BsSchedulerEvent[]>([
    {
      id: 'standup',
      title: 'Meeting',
      start: new Date(2026, 11, 15, 9),
      end: new Date(2026, 11, 15, 10, 30),
      category: 'Team',
    },
    {
      id: 'lunch',
      title: 'Lunch with Sara',
      start: new Date(2026, 11, 15, 10),
      end: new Date(2026, 11, 15, 11, 30),
      color: 'success',
    },
    {
      id: 'fair',
      title: 'Book fair',
      start: new Date(2026, 11, 16),
      end: new Date(2026, 11, 19),
      allDay: true,
      color: 'warning',
    },
    {
      id: 'holiday',
      title: 'Office closed (fixed)',
      start: new Date(2026, 11, 25),
      end: new Date(2026, 11, 26),
      allDay: true,
      color: 'danger',
      editable: false,
    },
  ]);

  protected readonly eventMenu: BsContextMenuItem<BsSchedulerEvent>[] = [
    { label: 'Duplicate', icon: 'bi bi-copy', action: (event) => this.insert(event, event.title) },
    {
      label: 'Colour',
      icon: 'bi bi-palette',
      items: ['primary', 'success', 'warning', 'danger'].map((color) => ({
        label: color[0].toUpperCase() + color.slice(1),
        action: ({ id }) => this.update(id, { color }),
      })),
    },
    { type: 'divider' },
    {
      label: 'Delete',
      icon: 'bi bi-trash',
      danger: true,
      action: ({ id }) => this.events.update((all) => all.filter((event) => event.id !== id)),
    },
  ];
  protected readonly slotMenu: BsContextMenuItem<BsSchedulerSlot>[] = [
    { label: 'New event here', icon: 'bi bi-plus-lg', action: (slot) => this.add(slot) },
  ];

  protected async add(slot: BsSchedulerSlot): Promise<void> {
    const isSure = await this.dialogs.confirm({
      title: 'Add an event?',
      message: slot.start.toLocaleString('en-GB', { dateStyle: 'full', timeStyle: 'short' }),
      confirmText: 'Add',
    });
    if (isSure) this.insert(slot, 'New event');
  }

  protected change({ event, newStart, newEnd }: BsSchedulerChange): void {
    this.update(event.id, { start: newStart, end: newEnd });
  }

  private insert(from: BsSchedulerSlot | BsSchedulerEvent, title: string): void {
    this.events.update((all) => [...all, { ...from, id: `new-${++this.count}`, title }]);
  }

  private update(id: BsSchedulerEvent['id'], change: Partial<BsSchedulerEvent>): void {
    this.events.update((all) =>
      all.map((event) => (event.id === id ? { ...event, ...change } : event)),
    );
  }
}
