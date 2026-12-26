import { Component, inject, signal } from '@angular/core';
import { BsTimeline, BsTimelineChange, BsTimelineItem } from '@whiteink/ngxb/timeline';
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
      [calendar]="settings.calendar()"
      [locale]="settings.locale()"
      (itemDrop)="change($event)"
      (itemResize)="change($event)"
      (itemClick)="last.set($event.item.title)"
      (slotClick)="last.set('A free day of ' + $event.laneId)"
    />
    <p class="form-text">Last click: {{ last() }}</p>
  `,
})
export class BasicExample {
  protected readonly settings = inject(DemoSettings);
  protected readonly start = new Date(2026, 11, 21);
  protected readonly lanes = [
    { id: 'walls', title: 'Walls' },
    { id: 'floor', title: 'Floor' },
    { id: 'kitchen', title: 'Kitchen' },
  ];
  protected readonly last = signal('nothing yet');
  protected readonly items = signal<BsTimelineItem[]>([
    { id: 1, title: 'Plaster', start: day(21), end: day(24), laneId: 'walls', progress: 1 },
    { id: 2, title: 'Paint', start: day(24), end: day(28), laneId: 'walls', progress: 0.4 },
    { id: 3, title: 'Wiring', start: day(22), end: day(26), laneId: 'walls', color: 'orange' },
    { id: 4, title: 'Tiles', start: day(27), end: day(31), laneId: 'floor' },
    { id: 5, title: 'Cupboards', start: day(29), end: day(33), laneId: 'kitchen' },
    { id: 6, title: 'Keys', start: day(34), milestone: true, laneId: 'kitchen', color: 'green' },
  ]);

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
