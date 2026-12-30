import { Component, signal } from '@angular/core';
import {
  BsCalendar,
  BsCalendarGregorian,
  BsCalendarHebrew,
  BsCalendarHijri,
  BsCalendarJalali,
} from '@whiteink/ngxb/datepicker';
import { page as browser, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import {
  BsScheduler,
  BsSchedulerChange,
  BsSchedulerDayTemplate,
  BsSchedulerEvent,
  BsSchedulerEventTemplate,
  BsSchedulerExternalDrop,
  BsSchedulerItem,
  BsSchedulerRange,
  BsSchedulerResource,
  BsSchedulerSlot,
  BsSchedulerSlotTemplate,
  BsSchedulerToolbarTemplate,
  BsSchedulerView,
} from './public-api';

const at = (day: number, hour = 0, minute = 0) => new Date(2026, 11, day, hour, minute);
const EVENTS: BsSchedulerEvent[] = [
  { id: 1, title: 'Lesson', start: at(22, 9), end: at(22, 10), category: 'School' },
  { id: 'trip', title: 'Trip', start: at(23), end: at(26), allDay: true, color: 'success' },
  { id: 3, title: 'Fixed', start: at(24, 9), end: at(24, 10), editable: false, color: '#a0f' },
];

@Component({
  imports: [BsScheduler, BsSchedulerEventTemplate, BsSchedulerItem, BsSchedulerSlotTemplate],
  template: `
    <main>
      <button id="task" class="btn-outline" [bsSchedulerItem]="task">Task</button>
      <bs-scheduler
        aria-label="Plan"
        showFullscreen
        [dir]="dir()"
        [events]="events()"
        [resources]="resources()"
        [calendar]="calendar()"
        [locale]="locale()"
        [editable]="editable()"
        [eventMenu]="[{ label: 'Delete' }]"
        [slotMenu]="slotMenu"
        [(view)]="view"
        [(date)]="date"
        [(fullscreen)]="fullscreen"
        (eventClick)="log.push('click ' + $event.event.title)"
        (eventDoubleClick)="log.push('double ' + $event.event.title)"
        (slotClick)="slots.push($event)"
        (slotDoubleClick)="log.push('double slot')"
        (rangeSelect)="ranges.push($event)"
        (eventDrop)="changes.push($event)"
        (eventResize)="resizes.push($event)"
        (externalDrop)="drops.push($event)"
        (rangeChange)="shown.push($event)"
      >
        @if (hasTemplate()) {
          <ng-template [bsSchedulerEvent]="events()" let-event let-time="time">
            <b class="own">{{ event.title }} {{ time }}</b>
          </ng-template>
          <ng-template bsSchedulerSlot let-slot>
            @if (slot.start.getHours() === 12) {
              <span class="free">{{ slot.start.getDate() }}</span>
              <button type="button" class="add" (click)="log.push('add')">+</button>
            }
          </ng-template>
        }
      </bs-scheduler>
    </main>
  `,
})
class Host {
  readonly events = signal(EVENTS);
  readonly resources = signal<BsSchedulerResource[]>([]);
  readonly calendar = signal<BsCalendar>(new BsCalendarGregorian());
  readonly locale = signal('en-GB');
  readonly dir = signal('ltr');
  readonly editable = signal(true);
  readonly hasTemplate = signal(false);
  readonly view = signal<BsSchedulerView>('week');
  readonly date = signal<string | null>('2026-12-22');
  readonly fullscreen = signal(false);
  readonly task = { title: 'Task', minutes: 90, data: 7 };
  readonly slotMenu = (slot: BsSchedulerSlot) => [
    { label: `New at ${slot.start.getHours()}`, action: () => this.log.push('new') },
  ];
  readonly log: string[] = [];
  readonly slots: BsSchedulerSlot[] = [];
  readonly ranges: BsSchedulerSlot[] = [];
  readonly changes: BsSchedulerChange[] = [];
  readonly resizes: BsSchedulerChange[] = [];
  readonly drops: BsSchedulerExternalDrop[] = [];
  readonly shown: BsSchedulerRange[] = [];
}

const eventAt = (id: string | number) => el(`[data-event="${id}"]`);
const middle = (element: Element) => {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
};
/** A point in the hours of a day of December. */
function pointAt(day: number, hour: number) {
  const column = [...document.querySelectorAll('[data-hours]')].find(
    (_, i) => i === (new Date(2026, 11, day).getDay() + 6) % 7,
  )!;
  const { left, top, width, height } = column.getBoundingClientRect();
  return { x: left + width / 2, y: top + (height * hour) / 24 };
}
const cellOf = (day: number) => el(`.month [data-day="${2461376 + day - 1}"]`); // 2461376 is 1 December 2026.

type Point = { x: number; y: number };
const send = (type: string, target: Element, { x, y }: Point, pointerType = 'mouse') =>
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      isPrimary: true,
      pointerId: 7,
      pointerType,
      clientX: x,
      clientY: y,
    }),
  );
async function drag(page: Page<unknown>, target: Element, from: Point, to: Point, isDone = true) {
  send('pointerdown', target, from);
  send('pointermove', document.body, { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 });
  await page.settle();
  send('pointermove', document.body, to);
  await page.settle();
  if (isDone) send('pointerup', document.body, to);
  else await userEvent.keyboard('{Escape}');
  await page.settle();
}

@Component({
  imports: [BsScheduler, BsSchedulerDayTemplate, BsSchedulerToolbarTemplate],
  template: `
    <bs-scheduler
      aria-label="Plan"
      locale="en-GB"
      style="--ngxb-scheduler-now-color: rgb(1, 2, 3); --ngxb-scheduler-today-bg: rgb(4, 5, 6)"
      [secondaryCalendar]="jalali"
      [(view)]="view"
      [(date)]="date"
    >
      <ng-template bsSchedulerToolbar let-plan let-title="title">
        <h2>{{ title }}</h2>
        <button type="button" id="on" (click)="plan.move(1)">On</button>
        <button type="button" id="today" (click)="plan.goToToday()">Today</button>
        <button type="button" id="week" (click)="plan.view.set('week')">Week</button>
      </ng-template>
      <ng-template bsSchedulerDay let-day let-outside="outside" let-today="today">
        <small>{{ day.getDate() }}{{ outside ? ' other' : '' }}{{ today ? ' today' : '' }}</small>
      </ng-template>
    </bs-scheduler>
  `,
})
class SlotsHost {
  readonly jalali = new BsCalendarJalali();
  readonly view = signal<BsSchedulerView>('month');
  readonly date = signal<string | null>('2026-12-22');
}

describe('scheduler', () => {
  afterEach(() => browser.viewport(1280, 800));

  it('shows a week, and says what is shown', async () => {
    const { host } = await Page.open(Host);
    expect(el('.title').textContent).toBe('December 2026');
    expect(document.querySelectorAll('[data-hours]').length).toBe(7);
    expect(eventAt(1).textContent).toContain('9:00 – 10:00');
    expect(eventAt(1).querySelector('.visually-hidden')?.textContent).toMatch(
      // Firefox writes 09:00.
      /^Lesson, School, Tuesday 22 December 2026, 0?9:00 – 10:00$/,
    );
    expect(host.shown).toEqual([{ start: at(21), end: at(28), view: 'week' }]);
    // The bar covers three of seven days.
    const width = el('.all-day .area').getBoundingClientRect().width / 7;
    expect(eventAt('trip').getBoundingClientRect().width / width).toBeCloseTo(3, 0);
  });

  it('goes on and back, to today, and to another view', async () => {
    const page = await Page.open(Host);
    await page.click('[aria-label=Next]');
    expect(page.host.date()).toBe('2026-12-29');
    expect(el('.title').textContent).toBe('Dec 2026 – Jan 2027');
    await page.click('[aria-label=Previous]');
    await page.click('.day-name:nth-child(3)');
    expect([page.host.view(), page.host.date()]).toEqual(['day', '2026-12-22']);
    expect(el('.title').textContent).toBe('Tuesday 22 December 2026');
    await page.click('.toolbar > button');
    const today = new Date();
    expect(new Date(`${page.host.date()}T12:00`).toDateString()).toBe(today.toDateString());
    expect(el('.now')).not.toBeNull();
  });

  it.each<[BsCalendar, string, string, string, string]>([
    [new BsCalendarGregorian(), 'en', 'ltr', 'December 2026', 'Mon'],
    [new BsCalendarJalali(), 'fa', 'rtl', 'دی ۱۴۰۵', 'شنبه'],
    [new BsCalendarHijri(), 'ar-u-nu-arab', 'rtl', 'رجب ١٤٤٨', 'السبت'],
    [new BsCalendarHebrew(), 'he', 'rtl', 'טבת 5787', 'יום א׳'],
  ])('shows a month of each calendar', async (calendar, locale, dir, title, first) => {
    await Page.open(Host, (host) => {
      host.view.set('month');
      host.calendar.set(calendar);
      host.locale.set(locale);
      host.dir.set(dir);
      host.date.set('2026-12-25');
    });
    expect(el('.title').textContent).toBe(title);
    expect(el('.names > span').textContent).toBe(first);
    const [one, two] = [...document.querySelectorAll('.names > span')].map((e) => middle(e).x);
    expect(one < two).toBe(dir === 'ltr');
    await expectAccessible();
  });

  it('tells about clicks on events and on empty places', async () => {
    const page = await Page.open(Host);
    const { host } = page;
    await page.click(eventAt(1));
    expect(host.log).toEqual(['click Lesson']);
    expect(host.slots).toEqual([]);
    const { x, y } = pointAt(23, 11.7);
    await page.clickAt(x, y);
    expect(host.slots).toEqual([{ start: at(23, 11, 30), end: at(23, 12), allDay: false }]);
    await userEvent.dblClick(eventAt(1));
    expect(host.log).toContain('double Lesson');
  });

  describe.each(['ltr', 'rtl'])('in %s', (dir) => {
    const open = (view: BsSchedulerView = 'week') =>
      Page.open(Host, (host) => {
        host.dir.set(dir);
        host.view.set(view);
      });

    it('moves an event to another day and hour, and puts it back', async () => {
      const page = await open();
      const from = middle(eventAt(1));
      const to = pointAt(25, 12.6);
      await drag(page, eventAt(1), from, to);
      const [change] = page.host.changes;
      expect(change).toMatchObject({
        event: EVENTS[0],
        oldStart: at(22, 9),
        oldEnd: at(22, 10),
        newStart: at(25, 12),
        newEnd: at(25, 13),
      });
      expect(middle(eventAt(1)).x).toBeCloseTo(to.x, -1);
      expect(page.host.log).toEqual([]);
      change.revert();
      await page.settle();
      expect(middle(eventAt(1)).x).toBeCloseTo(from.x, 0);
    });

    it('resizes in steps', async () => {
      const page = await open();
      const handle = eventAt(1).querySelector('.handle')!;
      await drag(page, handle, middle(handle), pointAt(22, 11.27));
      expect(page.host.resizes[0]).toMatchObject({ newStart: at(22, 9), newEnd: at(22, 11, 15) });
      expect(page.host.changes).toEqual([]);
    });

    it('moves and resizes in a month, and keeps the hour', async () => {
      const page = await open('month');
      await drag(page, eventAt(1), middle(eventAt(1)), middle(cellOf(17)));
      expect(page.host.changes[0]).toMatchObject({ newStart: at(17, 9), newEnd: at(17, 10) });
      const handle = eventAt('trip').querySelector('.handle')!;
      await drag(page, handle, middle(handle), middle(cellOf(27)));
      expect(page.host.resizes[0]).toMatchObject({ newStart: at(23), newEnd: at(28) });
    });

    it('moves and resizes with the keyboard, and keeps focus', async () => {
      const page = await open();
      eventAt(1).focus();
      await page.press('{Alt>}{ArrowDown}{/Alt}');
      expect(page.host.changes[0]).toMatchObject({ newStart: at(22, 9, 15) });
      await page.press('{Alt>}{ArrowRight}{/Alt}');
      expect(page.host.changes[1]).toMatchObject({
        newStart: at(dir === 'ltr' ? 23 : 21, 9, 15),
      });
      await page.press('{Alt>}{Shift>}{ArrowDown}{/Shift}{/Alt}');
      expect(page.host.resizes[0].newEnd.getHours()).toBe(10);
      expect(page.host.resizes[0].newEnd.getMinutes()).toBe(30);
      expect(document.activeElement).toBe(eventAt(1));
      expect(el('[aria-live=assertive]').textContent).toContain('Lesson: ');
    });
  });

  it('gives up a drag on Escape, and does not move what is fixed', async () => {
    const page = await Page.open(Host);
    await drag(page, eventAt(1), middle(eventAt(1)), pointAt(25, 12), false);
    expect(page.host.changes).toEqual([]);
    expect(eventAt(1).textContent).toContain('9:00');
    await drag(page, eventAt(3), middle(eventAt(3)), pointAt(25, 12));
    page.host.editable.set(false);
    await page.settle();
    await drag(page, eventAt(1), middle(eventAt(1)), pointAt(25, 12));
    expect(page.host.changes).toEqual([]);
  });

  it('forgets what was moved when the events change, and then does not revert', async () => {
    const page = await Page.open(Host);
    await drag(page, eventAt(1), middle(eventAt(1)), pointAt(25, 12.5));
    const events = EVENTS.map((event) =>
      event.id === 1 ? { ...event, start: at(21, 14), end: at(21, 15) } : event,
    );
    page.host.events.set(events);
    await page.settle();
    expect(eventAt(1).textContent).toContain('14:00');
    page.host.changes[0].revert();
    await page.settle();
    expect(eventAt(1).textContent).toContain('14:00');
  });

  it('drags with a finger only what was tapped before', async () => {
    const page = await Page.open(Host);
    const move = async () => {
      const to = pointAt(25, 12.5);
      send('pointerdown', eventAt(1), middle(eventAt(1)), 'touch');
      send('pointermove', document.body, to, 'touch');
      send('pointerup', document.body, to, 'touch');
      await page.settle();
    };
    await move();
    expect(page.host.changes).toEqual([]);
    eventAt(1).focus();
    await move();
    expect(page.host.changes.length).toBe(1);
  });

  it('chooses several places by a drag', async () => {
    const page = await Page.open(Host);
    const target = el('[data-hours]');
    await drag(page, target, pointAt(22, 13.1), pointAt(22, 14.8));
    expect(page.host.ranges).toEqual([{ start: at(22, 13), end: at(22, 15), allDay: false }]);
    expect(el('.area > .chosen')).not.toBeNull();
    page.host.view.set('month');
    await page.settle();
    await drag(page, cellOf(16), middle(cellOf(16)), middle(cellOf(14)));
    expect(page.host.ranges[1]).toEqual({ start: at(14), end: at(17), allDay: true });
  });

  it('goes over a month with the keyboard, and chooses days', async () => {
    const page = await Page.open(Host, (host) => host.view.set('month'));
    cellOf(22).focus();
    await page.press('{ArrowRight}');
    expect(document.activeElement).toBe(cellOf(23));
    await page.press('{Enter}');
    expect(page.host.slots).toEqual([{ start: at(23), end: at(24), allDay: true }]);
    await page.press('{Shift>}{ArrowRight}{/Shift}');
    await page.press('{Enter}');
    expect(page.host.ranges).toEqual([{ start: at(23), end: at(25), allDay: true }]);
    await page.press('{PageDown}');
    expect(el('.title').textContent).toBe('January 2027');
    expect(document.activeElement?.classList).toContain('cell');
  });

  it('goes over the hours from right to left with the keyboard', async () => {
    const page = await Page.open(Host, (host) => host.dir.set('rtl'));
    el('.cursor').focus();
    await page.press('{ArrowLeft}');
    await page.press('{ArrowDown}');
    expect(middle(el('.cursor')).x).toBeCloseTo(pointAt(23, 8).x, 0);
    await page.press('{Shift>}{ArrowLeft}{/Shift}');
    await page.press('{Enter}');
    expect(page.host.ranges).toEqual([{ start: at(23, 8, 30), end: at(24, 9), allDay: false }]);
  });

  it('goes over the hours with the keyboard', async () => {
    const page = await Page.open(Host);
    el('.cursor').focus();
    expect(el('.cursor').ariaLabel).toMatch(/^Tuesday 22 December 2026, 0?8:00$/);
    await page.press('{ArrowDown}');
    await page.press('{ArrowLeft}');
    await page.press('{Enter}');
    expect(page.host.slots).toEqual([{ start: at(21, 8, 30), end: at(21, 9), allDay: false }]);
  });

  it('puts what does not fit behind a button', async () => {
    const page = await Page.open(Host, (host) => {
      host.view.set('month');
      host.events.set(
        [9, 10, 11, 12, 13].map((hour) => ({
          id: hour,
          title: `At ${hour}`,
          start: at(16, hour),
          end: at(16, hour + 1),
        })),
      );
    });
    expect(document.querySelectorAll('.week .event').length).toBe(2);
    expect(el('.more').textContent?.trim()).toBe('+3 more, Wednesday 16 December 2026');
    await page.click('.more');
    expect(document.querySelectorAll('.popover .event').length).toBe(5);
    await expectAccessible();
    await page.click('.popover .event:last-child');
    expect(page.host.log).toEqual(['click At 13']);
  });

  it('has a column for each resource, and moves events between them', async () => {
    const page = await Page.open(Host, (host) => {
      host.view.set('day');
      host.resources.set([
        { id: 'a', title: 'Room A' },
        { id: 'b', title: 'Room B' },
      ]);
      host.events.set([{ ...EVENTS[0], resourceId: 'a' }]);
    });
    const [, second] = document.querySelectorAll('[data-hours]');
    const from = middle(eventAt(1));
    await drag(page, eventAt(1), from, { x: middle(second).x, y: from.y });
    expect(page.host.changes[0]).toMatchObject({
      newStart: at(22, 9),
      oldResourceId: 'a',
      newResourceId: 'b',
    });
    await expectAccessible();
  });

  it('takes something from outside', async () => {
    const page = await Page.open(Host);
    await drag(page, el('#task'), middle(el('#task')), pointAt(24, 14.2));
    expect(page.host.drops).toEqual([
      { item: page.host.task, start: at(24, 14), end: at(24, 15, 30), allDay: false },
    ]);
    expect(document.querySelectorAll('body > .badge').length).toBe(0);
  });

  it('opens menus for events and for empty places', async () => {
    const page = await Page.open(Host);
    await userEvent.click(eventAt(1), { button: 'right' });
    await page.settle();
    expect(el('bs-context-menu').textContent).toContain('Delete');
    await page.press('{Escape}');
    const { x, y } = pointAt(23, 13.2);
    document
      .elementFromPoint(x, y)!
      .dispatchEvent(
        new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: x, clientY: y }),
      );
    await page.settle();
    expect(document.activeElement?.textContent).toContain('New at 13');
  });

  it('hides nothing outside of itself, where it would make the page longer', async () => {
    await Page.open(Host);
    const { bottom } = el('bs-scheduler').getBoundingClientRect();
    for (const text of document.querySelectorAll('bs-scheduler .visually-hidden')) {
      expect((text as HTMLElement).offsetParent).not.toBe(document.body);
    }
    expect(document.documentElement.scrollHeight).toBeLessThanOrEqual(
      Math.max(Math.ceil(bottom), window.innerHeight) + 1,
    );
  });

  it('covers the window until Escape', async () => {
    const page = await Page.open(Host);
    await page.click('[aria-label="Full screen"]');
    const { width, height } = el('bs-scheduler').getBoundingClientRect();
    expect([width, height]).toEqual([window.innerWidth, window.innerHeight]);
    await page.press('{Escape}');
    expect(page.host.fullscreen()).toBe(false);
  });

  it.each(['ltr', 'rtl'])('takes a template for empty places, in %s', async (dir) => {
    const page = await Page.open(Host, (host) => {
      host.dir.set(dir);
      host.hasTemplate.set(true);
    });
    // Two halves of an hour on seven days.
    expect(document.querySelectorAll('.slot').length).toBe(48 * 7);
    expect(document.querySelectorAll('.free').length).toBe(14);
    const slot = [...document.querySelectorAll('.free')].find((it) => it.textContent === '23')!;
    const { x, y } = middle(slot.parentElement!);
    const wanted = pointAt(23, 12.25);
    expect(Math.hypot(x - wanted.x, y - wanted.y)).toBeLessThan(2);
    await page.clickAt(x, y);
    expect(page.host.slots).toEqual([{ start: at(23, 12), end: at(23, 12, 30), allDay: false }]);
    await page.click('.add');
    expect(page.host.log).toEqual(['add']);
    expect(page.host.slots.length).toBe(1);
    await expectAccessible();
  });

  it('takes a template for events', async () => {
    await Page.open(Host, (host) => host.hasTemplate.set(true));
    expect(eventAt(1).querySelector('.own')?.textContent).toMatch(/^Lesson 0?9:00 – 10:00$/);
  });

  it.each(['month', 'week', 'day'] as const)('is accessible: %s', async (view) => {
    await Page.open(Host, (host) => host.view.set(view));
    await expectAccessible();
  });

  it('tells about two clicks on an empty place', async () => {
    const page = await Page.open(Host);
    const { x, y } = pointAt(23, 9.25);
    document
      .elementFromPoint(x, y)!
      .dispatchEvent(new MouseEvent('dblclick', { bubbles: true, clientX: x, clientY: y }));
    expect(page.host.log).toEqual(['double slot']);
  });

  it('takes a toolbar, more in the days, a second calendar and colours of the app', async () => {
    // The days that it looks at must not be today.
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 29, 12) });
    onTestFinished(() => void vi.useRealTimers());
    const page = await Page.open(SlotsHost);
    const day = (date: number) => cellOf(date).textContent!.replace(/\s+/g, ' ').trim();
    expect(el('h2').textContent).toBe('December 2026');
    expect(document.querySelector('.toolbar')).toBeNull();
    // 22 December is the first of Dey.
    expect(day(22)).toBe('22122');
    expect(
      cellOf(22)
        .getAttribute('aria-labelledby')!
        .split(' ')
        .map((id) => el(`#${id}`)),
    ).toEqual([cellOf(22), cellOf(22).querySelector('div')]);
    expect(day(31)).toBe('311031');
    expect(document.querySelector('.month')!.textContent).toContain('30 other');
    // Both dates are in full in the name, and not only their numbers side by side.
    expect(cellOf(22).ariaLabel).toBe('Tuesday 22 December 2026, Tuesday 1 Dey 1405');
    await expectAccessible(['label-content-name-mismatch']);
    await page.click('#on');
    expect(el('h2').textContent).toBe('January 2027');
    await page.click('#today');
    expect(document.querySelectorAll('.month small').length).toBeGreaterThan(27);
    expect(document.querySelector('.month')!.textContent).toContain(' today');
    await page.click('#week');
    expect(el('.scheduler, bs-scheduler').textContent).toMatch(/December 2026, \w+ \d+ Dey 1405/);
    expect(getComputedStyle(el('.now')).borderBlockStartColor).toBe('rgb(1, 2, 3)');
    expect(getComputedStyle(el('.column.today')).backgroundColor).toBe('rgb(4, 5, 6)');
  });
});
