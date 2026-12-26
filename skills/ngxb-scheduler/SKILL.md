---
name: ngxb-scheduler
description: Events and plans over time with @whiteink/ngxb. The scheduler with month, week and day views, the timeline with lanes, moving and resizing with revert, dropping in from outside, menus after a right click, and themes. Use it to choose between them and to wire them up.
---

# Time and plans with @whiteink/ngxb

## Choose

| What people see | Use |
| --- | --- |
| Events of a month, a week or a day | `<bs-scheduler>` |
| Rooms or people side by side, for one day | `<bs-scheduler view="day" [resources]="rooms">` |
| Work in lanes over days or months, as in a Gantt chart | `<bs-timeline [lanes]="lanes">` |
| What happened, as a list | `<bs-timeline orientation="vertical" layout="feed">` |
| One date, or a range, in a form | a datepicker, see [ngxb-datepicker](../ngxb-datepicker/SKILL.md) |

## Move and resize

Both show the new place at once and tell you. Change your own list, or call `revert()`. If you do neither, it stays there until the list changes.

```ts
import { Component, signal } from '@angular/core';
import { BsScheduler, BsSchedulerChange, BsSchedulerEvent } from '@whiteink/ngxb/scheduler';

@Component({
  selector: 'app-plan',
  imports: [BsScheduler],
  template: `
    <bs-scheduler
      aria-label="Plan"
      [events]="events()"
      [(date)]="date"
      (eventDrop)="save($event)"
      (eventResize)="save($event)"
    />
  `,
})
export class Plan {
  readonly date = signal<string | null>('2026-12-15');
  readonly events = signal<BsSchedulerEvent[]>([
    { id: 1, title: 'Choir', start: new Date(2026, 11, 15, 10), end: new Date(2026, 11, 15, 12) },
  ]);

  async save({ event, newStart, newEnd, revert }: BsSchedulerChange): Promise<void> {
    const isSaved = await this.send(event.id, newStart, newEnd);
    if (!isSaved) return revert();
    this.events.update((events) =>
      events.map((old) => (old.id === event.id ? { ...old, start: newStart, end: newEnd } : old)),
    );
  }

  private async send(id: BsSchedulerEvent['id'], start: Date, end: Date): Promise<boolean> {
    return start < end && id !== '';
  }
}
```

- Give a new array. Changing an event in place changes nothing on the screen.
- `start` and `end` are `Date` objects on the clock of the user. The end is not included: a whole day ends at midnight of the next one, with `allDay: true`.
- Each `id` has to be its own.
- `[editable]="false"` is for all, `editable: false` on an event is for that one.
- The timeline shows its buttons for today, before and after with `showNavigation`. Bind `[(date)]` to know where people are.
- `dependsOn` of a timeline's item takes the ids of those before it, and draws lines from them. It only shows them: moving one does not move the others.
- `ng-template[bsTimelineItem]` draws an item, and `[bsTimelineLane]` the name of a lane.
- `(rangeSelect)` of the scheduler needs a mouse or a keyboard: a finger scrolls, and its tap is a `(slotClick)`. Let people choose the end in a form.
- `[weekendDays]` of the timeline sets the shaded days, 1 for Monday to 7 for Sunday. Without it they are guessed from the first day of the week.
- `(rangeChange)` of the scheduler tells which days are shown, also at first. Load events there.

## Calendars

Both take the calendar and the language of the datepicker: `[calendar]`, `[locale]`. The scheduler also reads the settings of `provideBsConfig({ datepicker: … })`; the timeline has its own, `timeline`. `[secondaryCalendar]` of the scheduler shows a small second number. What is stored does not change with the calendar.

## Menus

`[eventMenu]` and `[slotMenu]` of the scheduler, and `[itemMenu]` and `[slotMenu]` of the timeline, take a list, a function that makes one, or a template. The action gets the event, or the empty place.

For anything else, put `[bsContextMenu]` on it, with `[bsContextMenuData]`. It opens after a right click, a long press and the menu key. Always offer the same in another way, such as a button: many people never try a right click.

## Drop in from outside

`[bsSchedulerItem]="{ title, minutes, data }"` goes on the element outside, and `(externalDrop)` gives the place with the `item`. It cannot be done with the keyboard, so also let people choose the item and then a place with `(slotClick)`.

## Themes

Add `node_modules/@whiteink/ngxb/themes/theme-slate-indigo.css` after Bootstrap's CSS, and write `<html data-ngxb-theme="slate-indigo">`. `data-bs-theme` still decides between light and dark. The Theme Studio of the demo writes the CSS for other colours, to go into the styles of the app.
