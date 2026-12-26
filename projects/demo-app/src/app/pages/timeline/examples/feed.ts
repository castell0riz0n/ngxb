import { Component, inject } from '@angular/core';
import { BsTimeline, BsTimelineItem, BsTimelineItemTemplate } from '@whiteink/ngxb/timeline';
import { DemoSettings } from '../../../core/settings';

@Component({
  selector: 'app-feed-example',
  imports: [BsTimeline, BsTimelineItemTemplate],
  template: `
    <bs-timeline
      orientation="vertical"
      layout="feed-alternating"
      [items]="items"
      [calendar]="calendar()"
      [locale]="locale()"
    >
      <ng-template bsTimelineItem let-item>
        <strong>{{ item.title }}</strong>
        <br />
        {{ item.data }}
      </ng-template>
    </bs-timeline>
  `,
})
export class FeedExample {
  protected readonly calendar = inject(DemoSettings).calendar;
  protected readonly locale = inject(DemoSettings).locale;
  protected readonly items: BsTimelineItem<string>[] = [
    { id: 1, title: 'Ordered', start: new Date(2026, 11, 14, 9, 30), data: 'Two chairs.' },
    { id: 2, title: 'Paid', start: new Date(2026, 11, 14, 9, 32), data: 'With a card.' },
    { id: 3, title: 'Sent', start: new Date(2026, 11, 16, 15, 0), data: 'From Hamburg.' },
    {
      id: 4,
      title: 'Arrived',
      start: new Date(2026, 11, 19, 11, 15),
      data: 'A neighbour took it.',
      milestone: true,
      color: 'green',
    },
  ];
}
