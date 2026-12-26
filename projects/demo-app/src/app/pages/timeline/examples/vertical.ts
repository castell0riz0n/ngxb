import { Component, inject, signal } from '@angular/core';
import { BsTimeline, BsTimelineChange, BsTimelineItem } from '@whiteink/ngxb/timeline';
import { DemoSettings } from '../../../core/settings';

@Component({
  selector: 'app-vertical-example',
  imports: [BsTimeline],
  template: `
    <bs-timeline
      style="--ngxb-timeline-max-height: 24rem; --ngxb-timeline-slot-size: 2.5rem"
      orientation="vertical"
      scale="2h"
      visibleDays="1"
      [items]="items()"
      [lanes]="lanes"
      [date]="start"
      [calendar]="calendar()"
      [locale]="locale()"
      (itemDrop)="change($event)"
      (itemResize)="change($event)"
    />
  `,
})
export class VerticalExample {
  protected readonly calendar = inject(DemoSettings).calendar;
  protected readonly locale = inject(DemoSettings).locale;
  protected readonly start = new Date(2026, 11, 21);
  protected readonly lanes = [
    { id: 'a', title: 'Dr Rahimi' },
    { id: 'b', title: 'Dr Weber' },
  ];
  protected readonly items = signal<BsTimelineItem[]>([
    { id: 1, title: 'Surgery', start: at(8), end: at(12), laneId: 'a' },
    { id: 2, title: 'Visits', start: at(14), end: at(18), laneId: 'a' },
    { id: 3, title: 'On call', start: at(10), end: at(20), laneId: 'b' },
  ]);

  protected change({ item, newStart, newEnd, newLaneId }: BsTimelineChange): void {
    this.items.update((items) =>
      items.map((old) =>
        old.id === item.id ? { ...old, start: newStart, end: newEnd, laneId: newLaneId } : old,
      ),
    );
  }
}

function at(hours: number): Date {
  return new Date(2026, 11, 21, hours);
}
