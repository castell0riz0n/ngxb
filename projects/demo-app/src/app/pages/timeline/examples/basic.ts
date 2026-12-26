import { Component, inject, signal } from '@angular/core';
import { BsContextMenuItem } from '@whiteink/ngxb/context-menu';
import {
  BsTimeline,
  BsTimelineChange,
  BsTimelineItem,
  BsTimelinePlace,
} from '@whiteink/ngxb/timeline';
import { DemoSettings } from '../../../core/settings';

@Component({
  selector: 'app-basic-example',
  imports: [BsTimeline],
  template: `
    <bs-timeline
      [items]="items()"
      [lanes]="lanes"
      [date]="start"
      visibleDays="14"
      [calendar]="calendar()"
      [locale]="locale()"
      [itemMenu]="itemMenu"
      [slotMenu]="slotMenu"
      (itemDrop)="change($event)"
      (itemResize)="change($event)"
      (itemClick)="last.set($event.item.title)"
      (slotClick)="last.set('A free day of ' + $event.laneId)"
    />
    <p class="form-text">Last click: {{ last() }}</p>
  `,
})
export class BasicExample {
  protected readonly calendar = inject(DemoSettings).calendar;
  protected readonly locale = inject(DemoSettings).locale;
  protected readonly start = new Date(2026, 11, 21);
  protected readonly lanes = [
    { id: 'walls', title: 'Walls' },
    { id: 'floor', title: 'Floor' },
    { id: 'kitchen', title: 'Kitchen' },
  ];
  protected readonly last = signal('nothing yet');
  protected readonly items = signal<BsTimelineItem[]>([
    { id: 1, title: 'Plaster', start: day(21), end: day(24), laneId: 'walls', progress: 1 },
    {
      id: 2,
      title: 'Paint',
      start: day(24),
      end: day(28),
      laneId: 'walls',
      progress: 0.4,
      dependsOn: [1, 3],
    },
    { id: 3, title: 'Wiring', start: day(22), end: day(26), laneId: 'walls', color: 'orange' },
    { id: 4, title: 'Tiles', start: day(27), end: day(31), laneId: 'floor', dependsOn: [2] },
    { id: 5, title: 'Cupboards', start: day(31), end: day(35), laneId: 'kitchen', dependsOn: [4] },
    { id: 6, title: 'Keys', start: day(34), milestone: true, laneId: 'floor', color: 'green' },
  ]);

  protected readonly itemMenu: BsContextMenuItem<BsTimelineItem>[] = [
    {
      label: 'Done',
      icon: 'bi bi-check-lg',
      action: (item) =>
        this.items.update((items) =>
          items.map((old) => (old.id === item.id ? { ...old, progress: 1 } : old)),
        ),
    },
    {
      label: 'Delete',
      icon: 'bi bi-trash',
      danger: true,
      action: (item) => this.items.update((items) => items.filter((old) => old.id !== item.id)),
    },
  ];
  protected readonly slotMenu: BsContextMenuItem<BsTimelinePlace>[] = [
    {
      label: 'New work here',
      icon: 'bi bi-plus-lg',
      action: (place) =>
        this.items.update((items) => [
          ...items,
          { ...place, id: `new-${items.length}`, title: 'New work' },
        ]),
    },
  ];

  /** The timeline never changes the items itself. */
  protected change({ item, newStart, newEnd, newLaneId }: BsTimelineChange): void {
    this.items.update((items) =>
      items.map((old) =>
        old.id === item.id ? { ...old, start: newStart, end: newEnd, laneId: newLaneId } : old,
      ),
    );
  }
}

function day(date: number): Date {
  return new Date(2026, 11, date);
}
