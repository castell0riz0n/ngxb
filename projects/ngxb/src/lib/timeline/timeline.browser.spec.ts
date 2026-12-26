import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  BsCalendar,
  BsCalendarHijri,
  BsCalendarInput,
  BsDatepickerI18n,
  BsDatepickerI18nIntl,
  BsDateStruct,
} from '@whiteink/ngxb/datepicker';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import {
  BsTimeline,
  BsTimelineChange,
  BsTimelineItem,
  BsTimelineItemTemplate,
  BsTimelineLaneTemplate,
  BsTimelinePlace,
  BsTimelineScale,
  BsTimelineSlot,
} from './public-api';

const ITEMS: BsTimelineItem[] = [
  {
    id: 'a',
    title: 'Paint',
    start: new Date(2026, 11, 22),
    end: new Date(2026, 11, 24),
    laneId: 1,
  },
  {
    id: 'b',
    title: 'Floor',
    start: new Date(2026, 11, 23),
    end: new Date(2026, 11, 25),
    laneId: 1,
  },
  {
    id: 'c',
    title: 'Doors',
    start: new Date(2026, 11, 21),
    end: new Date(2026, 11, 22),
    laneId: 2,
  },
  { id: 'm', title: 'Keys', start: new Date(2026, 11, 26), milestone: true, laneId: 2 },
];

@Component({
  imports: [BsTimeline, BsTimelineItemTemplate, BsTimelineLaneTemplate],
  template: `
    <div [dir]="dir()" style="width: 600px">
      <bs-timeline
        style="--ngxb-timeline-slot-size: 60px"
        [items]="items()"
        [lanes]="lanes"
        showNavigation
        [calendar]="calendar()"
        [weekendDays]="weekendDays()"
        [monthRange]="1"
        [(date)]="date"
        [scale]="scale()"
        [orientation]="orientation()"
        [layout]="layout()"
        [editable]="editable()"
        [itemMenu]="[{ label: 'Delete' }]"
        [slotMenu]="slotMenu"
        (itemDoubleClick)="clicks.push('double ' + $event.item.id)"
        (itemClick)="clicks.push($event.item.id)"
        (slotClick)="slots.push($event)"
        (itemDrop)="drops.push($event)"
        (itemResize)="resizes.push($event)"
      >
        <ng-template bsTimelineItem let-item
          ><i>{{ item.title }}</i></ng-template
        >
        @if (hasLaneSlot()) {
          <ng-template bsTimelineLane let-lane
            ><b>{{ lane.title }}</b> ({{ lane.id }})</ng-template
          >
        }
      </bs-timeline>
    </div>
  `,
})
class Host {
  readonly slotMenu = ({ start, laneId }: BsTimelinePlace) => [
    { label: `New on ${start.getDate()} in ${laneId}` },
  ];
  readonly items = signal(ITEMS);
  readonly lanes = [
    { id: 1, title: 'Anna' },
    { id: 2, title: 'Omid' },
  ];
  readonly date = signal<Date | undefined>(new Date(2026, 11, 21));
  readonly dir = signal('ltr');
  readonly scale = signal<BsTimelineScale>('day');
  readonly orientation = signal<'horizontal' | 'vertical'>('horizontal');
  readonly layout = signal<'grid' | 'feed' | 'feed-alternating'>('grid');
  readonly editable = signal(true);
  readonly calendar = signal<BsCalendarInput | undefined>(undefined);
  readonly hasLaneSlot = signal(false);
  readonly weekendDays = signal<number[] | undefined>(undefined);
  readonly clicks: unknown[] = [];
  readonly slots: BsTimelineSlot[] = [];
  readonly drops: BsTimelineChange[] = [];
  readonly resizes: BsTimelineChange[] = [];
}

/** A calendar that browsers do not know: thirteen months of 28 days. */
class Even extends BsCalendar {
  readonly id = 'even';
  readonly defaultDir = 'ltr';
  getMonths = () => 13;
  getDaysInMonth = () => 28;
  toJulianDay = ({ year, month, day }: BsDateStruct) => year * 364 + (month - 1) * 28 + day - 1;
  fromJulianDay = (jdn: number) => ({
    year: Math.floor(jdn / 364),
    month: Math.floor((jdn % 364) / 28) + 1,
    day: (jdn % 28) + 1,
  });
}

const item = (id: string) => el(`[data-id="${id}"]`);
const middle = (target: Element) => {
  const { left, top, width, height } = target.getBoundingClientRect();
  return { clientX: left + width / 2, clientY: top + height / 2 };
};
const pointer = (type: string, target: EventTarget, at: { clientX: number; clientY: number }) =>
  target.dispatchEvent(new PointerEvent(type, { ...at, button: 0, bubbles: true }));

/** Presses on the target, moves by so many pixels and lets go, unless told to hold. */
async function drag(page: Page<Host>, target: Element, x: number, y: number, hold = false) {
  const from = middle(target);
  const to = { clientX: from.clientX + x, clientY: from.clientY + y };
  pointer('pointerdown', target, from);
  pointer('pointermove', document, to);
  if (!hold) pointer('pointerup', document, to);
  await page.settle();
}

const day = (date: number, hours = 0) => new Date(2026, 11, date, hours);

describe('BsTimeline', () => {
  it('shows lanes, items below each other, a milestone, and passes axe', async () => {
    await Page.open(Host);

    expect(
      [...document.querySelectorAll('.label')].map((label) => label.textContent!.trim()),
    ).toEqual(['Anna', 'Omid']);
    expect(item('a').getAttribute('aria-label')).toContain('Paint, Dec 22, 2026 – Dec 23, 2026');
    expect(item('a').getAttribute('aria-label')).toContain('Anna');
    // The two overlap, so the second is lower.
    expect(item('b').getBoundingClientRect().top).toBeGreaterThan(
      item('a').getBoundingClientRect().top,
    );
    expect(item('a').getBoundingClientRect().width).toBeCloseTo(120, 0);
    expect(item('m').classList).toContain('milestone');
    expect(item('a').querySelector('i')!.textContent).toBe('Paint');
    // The labels stay where they are when the time is scrolled.
    expect(getComputedStyle(el('.label')).position).toBe('sticky');
    await expectAccessible();
  });

  it('moves an item along the time, keeps it there, and puts it back on revert', async () => {
    const page = await Page.open(Host);
    const left = item('a').getBoundingClientRect().left;

    await drag(page, item('a'), 125, 0);

    expect(page.host.drops.length).toBe(1);
    const [drop] = page.host.drops;
    expect([drop.oldStart, drop.newStart, drop.newEnd]).toEqual([day(22), day(24), day(26)]);
    expect([drop.oldLaneId, drop.newLaneId]).toEqual([1, 1]);
    expect(ITEMS[0].start).toEqual(day(22));
    expect(item('a').getBoundingClientRect().left).toBeCloseTo(left + 120, 0);
    // The end of a drag is not a click.
    el('.track').click();
    expect(page.host.slots).toEqual([]);
    item('a').click();
    expect(page.host.clicks).toEqual([]);

    drop.revert();
    await page.settle();
    expect(item('a').getBoundingClientRect().left).toBeCloseTo(left, 0);
  });

  it('forgets where it put an item when the app gives new items', async () => {
    const page = await Page.open(Host);
    const left = item('a').getBoundingClientRect().left;
    await drag(page, item('a'), 60, 0);

    page.host.items.set([...ITEMS]);
    await page.settle();

    expect(item('a').getBoundingClientRect().left).toBeCloseTo(left, 0);
  });

  it('moves the other way in a right-to-left page', async () => {
    const page = await Page.open(Host, (host) => host.dir.set('rtl'));
    // The first day is on the right.
    expect(item('c').getBoundingClientRect().left).toBeGreaterThan(
      item('a').getBoundingClientRect().left,
    );

    await drag(page, item('a'), -60, 0);

    expect(page.host.drops[0].newStart).toEqual(day(23));
    await expectAccessible();
  });

  it('moves an item to another lane', async () => {
    const page = await Page.open(Host);
    const down = item('c').getBoundingClientRect().top - item('a').getBoundingClientRect().top;

    await drag(page, item('a'), 0, down);

    const [drop] = page.host.drops;
    expect([drop.oldLaneId, drop.newLaneId]).toEqual([1, 2]);
    expect(drop.newStart).toEqual(day(22));
    expect(item('a').closest('.lane')!.getAttribute('aria-label')).toBe('Omid');
  });

  it('resizes at both ends, and the other way in a right-to-left page', async () => {
    const page = await Page.open(Host);
    await drag(page, item('a').querySelector('.grip.end')!, 60, 0);
    await drag(page, item('a').querySelector('.grip.start')!, -60, 0);

    expect(page.host.drops).toEqual([]);
    const [end, start] = page.host.resizes;
    expect([end.newStart, end.newEnd]).toEqual([day(22), day(25)]);
    expect([start.newStart, start.newEnd]).toEqual([day(21), day(25)]);

    page.host.dir.set('rtl');
    page.host.items.set([...ITEMS]);
    await page.settle();
    await drag(page, item('a').querySelector('.grip.end')!, -60, 0);
    expect(page.host.resizes[2].newEnd).toEqual(day(25));
    // Never shorter than one step.
    await drag(page, item('a').querySelector('.grip.end')!, 300, 0);
    expect(page.host.resizes[3].newEnd).toEqual(day(23));
  });

  it('snaps to the hours of the scale', async () => {
    const page = await Page.open(Host, (host) => host.scale.set('6h'));

    await drag(page, item('c'), 80, 0);

    expect(page.host.drops[0].newStart).toEqual(day(21, 6));
    expect(page.host.drops[0].newEnd).toEqual(day(22, 6));
  });

  it('gives up on Escape, and leaves items alone that may not change', async () => {
    const page = await Page.open(Host);
    const left = item('a').getBoundingClientRect().left;

    await drag(page, item('a'), 120, 0, true);
    expect(item('a').getBoundingClientRect().left).toBeCloseTo(left + 120, 0);
    await page.press('{Escape}');
    pointer('pointerup', document, { clientX: 0, clientY: 0 });
    expect(item('a').getBoundingClientRect().left).toBeCloseTo(left, 0);

    page.host.editable.set(false);
    await page.settle();
    await drag(page, item('a'), 120, 0);
    expect(page.host.drops).toEqual([]);
    expect(item('a').querySelector('.grip')).toBeNull();
  });

  it('moves, resizes and changes the lane with the keyboard, and says so', async () => {
    const page = await Page.open(Host);
    item('a').focus();

    await page.press('{Alt>}{ArrowRight}{/Alt}');
    expect(page.host.drops[0].newStart).toEqual(day(23));
    expect(el('.said').textContent).toContain('Paint, Dec 23, 2026 – Dec 24, 2026');

    await page.press('{Alt>}{Shift>}{ArrowRight}{/Shift}{/Alt}');
    expect(page.host.resizes[0].newEnd).toEqual(day(26));
    expect(page.host.resizes[0].newStart).toEqual(day(23));

    await page.press('{Alt>}{ArrowDown}{/Alt}');
    expect(page.host.drops[1].newLaneId).toBe(2);
    await new Promise((resolve) => setTimeout(resolve));
    expect(document.activeElement).toBe(item('a'));

    await page.press('{Enter}');
    expect(page.host.clicks).toEqual(['a']);
  });

  it('tells which slot of which lane was clicked', async () => {
    const page = await Page.open(Host);
    const track = document.querySelectorAll('.track')[1];
    const { left, bottom } = track.getBoundingClientRect();

    await page.clickAt(left + 60 * 4 + 10, bottom - 3);

    expect(page.host.slots.length).toBe(1);
    expect(page.host.slots[0]).toEqual(
      expect.objectContaining({ start: day(25), end: day(26), laneId: 2 }),
    );
    await page.click(item('c'));
    expect(page.host.clicks).toEqual(['c']);
    expect(page.host.slots.length).toBe(1);
  });

  it.each([
    ['ltr', 'horizontal', '{ArrowRight}', '{ArrowDown}'],
    ['rtl', 'horizontal', '{ArrowLeft}', '{ArrowDown}'],
    ['rtl', 'vertical', '{ArrowDown}', '{ArrowLeft}'],
  ] as const)('goes over free places with the keyboard: %s, %s', async (dir, way, on, lane) => {
    const page = await Page.open(Host, (host) => {
      host.dir.set(dir);
      host.orientation.set(way);
    });
    el('.cursor').focus();
    await page.press(on);
    await page.press(on);
    await page.press(lane);
    await new Promise((resolve) => setTimeout(resolve));
    expect(document.activeElement).toBe(el('.cursor'));
    const { left, top } = el('.cursor').getBoundingClientRect();
    const track = document.querySelectorAll('.track')[1].getBoundingClientRect();
    if (way === 'vertical') expect(top - track.top).toBeCloseTo(120, 0);
    else expect(dir === 'ltr' ? left - track.left : track.right - left - 60).toBeCloseTo(120, 0);
    await page.press('{Enter}');
    expect(page.host.slots[0]).toMatchObject({ start: day(23), end: day(24), laneId: 2 });
    await expectAccessible();
  });

  it.each(['ltr', 'rtl'])('goes on and back by what is shown, and to today: %s', async (dir) => {
    const page = await Page.open(Host, (host) => host.dir.set(dir));
    const { host } = page;
    expect(el('.title').textContent).toBe('Dec 21, 2026 – Dec 27, 2026');
    await page.click('[aria-label=Next]');
    expect(host.date()).toEqual(day(28));
    expect(document.querySelectorAll('.item').length).toBe(0);
    await page.click('[aria-label=Previous]');
    await page.click('[aria-label=Previous]');
    expect(host.date()).toEqual(day(14));
    const [back, on] = ['Previous', 'Next'].map((name) => middle(el(`[aria-label=${name}]`)));
    expect(back.clientX < on.clientX).toBe(dir === 'ltr');

    host.scale.set('month-grid');
    host.date.set(new Date(2027, 0, 31));
    await page.settle();
    expect(el('.title').textContent).toBe('January 2027');
    await page.click('[aria-label=Next]');
    expect(el('.title').textContent).toBe('February 2027');

    await page.click('.navigation > button');
    expect(host.date()!.toDateString()).toBe(new Date().toDateString());
    await expectAccessible();
  });

  it('has a menu for items, and one for free room that knows where it is', async () => {
    const page = await Page.open(Host);
    const open = async (target: Element, clientX: number, clientY: number) => {
      target.dispatchEvent(
        new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX, clientY }),
      );
      await page.settle();
      const text = el('bs-context-menu').textContent!.trim();
      await page.press('{Escape}');
      return text;
    };
    const { left, top } = item('a').getBoundingClientRect();
    expect(await open(item('a'), left + 5, top + 5)).toBe('Delete');
    const track = document.querySelectorAll('.track')[1];
    const rect = track.getBoundingClientRect();
    expect(await open(track, rect.left + 60 * 4 + 10, rect.bottom - 3)).toBe('New on 25 in 2');
  });

  it('shades the days off that it is told', async () => {
    const page = await Page.open(Host);
    const shaded = () => {
      const { left } = el('.track').getBoundingClientRect();
      return [...document.querySelectorAll('.lane:nth-of-type(2) .weekend')].map((weekend) =>
        Math.round((weekend.getBoundingClientRect().left - left) / 60),
      );
    };
    // From a Monday.
    expect(shaded()).toEqual([5, 6]);
    page.host.weekendDays.set([5]);
    await page.settle();
    expect(shaded()).toEqual([4]);
    page.host.weekendDays.set([]);
    await page.settle();
    expect(shaded()).toEqual([]);
  });

  it.each([
    ['ltr', 'horizontal'],
    ['rtl', 'horizontal'],
    ['ltr', 'vertical'],
  ] as const)('leads lines from item to item: %s, %s', async (dir, way) => {
    const page = await Page.open(Host, (host) => {
      host.dir.set(dir);
      host.orientation.set(way);
      host.items.set(ITEMS.map((it) => (it.id === 'b' ? { ...it, dependsOn: ['c', 'gone'] } : it)));
    });
    /** Where the line begins and ends on the screen. */
    const ends = () => {
      const path = el('.lines path') as unknown as SVGPathElement;
      const line = path.getAttribute('d')!.split('M')[1].split('L');
      const { x, y } = el('.lines').getBoundingClientRect();
      return [line[0], line[line.length - 1]].map((point) => {
        const [left, top] = point.split(' ').map(Number);
        return { x: left + x, y: top + y };
      });
    };
    const check = () => {
      const [from, to] = [item('c'), item('b')].map((it) => it.getBoundingClientRect());
      const [first, last] = ends();
      if (way === 'vertical') {
        expect(first.y).toBeCloseTo(from.bottom, 0);
        expect(last.y).toBeCloseTo(to.top, 0);
        expect(last.x).toBeCloseTo(to.left + to.width / 2, 0);
      } else {
        expect(first.x).toBeCloseTo(dir === 'ltr' ? from.right : from.left, 0);
        expect(last.x).toBeCloseTo(dir === 'ltr' ? to.left : to.right, 0);
        expect(last.y).toBeCloseTo(to.top + to.height / 2, 0);
      }
    };
    await page.settle();
    expect(document.querySelectorAll('.lines path').length).toBe(1);
    check();
    expect(item('b').ariaLabel).toContain(', after Doors');
    // It also follows a drag, and what is scrolled.
    const step = way === 'vertical' ? [0, 60] : [dir === 'ltr' ? 60 : -60, 0];
    await drag(page, item('b'), step[0], step[1]);
    await page.settle();
    check();
    el('.scroller').scrollLeft = dir === 'ltr' ? 40 : -40;
    check();
    await expectAccessible();
  });

  it('runs down the page, with the lanes side by side', async () => {
    const page = await Page.open(Host, (host) => host.orientation.set('vertical'));
    const [anna, omid] = [...document.querySelectorAll('.lane')].map((lane) =>
      lane.getBoundingClientRect(),
    );
    expect(omid.left).toBeGreaterThan(anna.left);
    expect(item('a').getBoundingClientRect().height).toBeCloseTo(120, 0);

    await drag(page, item('a'), 0, 60);
    expect(page.host.drops[0].newStart).toEqual(day(23));

    await drag(page, item('c'), anna.left - omid.left, 0);
    expect(page.host.drops[1].newLaneId).toBe(1);
    await expectAccessible();
  });

  it('lists what happened, in the order of the time', async () => {
    const page = await Page.open(Host, (host) => {
      host.orientation.set('vertical');
      host.layout.set('feed-alternating');
    });

    const entries = [...document.querySelectorAll('.entry')];
    expect(entries.map((entry) => entry.querySelector('.what')!.textContent!.trim())).toEqual([
      'Doors',
      'Paint',
      'Floor',
      'Keys',
    ]);
    expect(entries[0].querySelector('.when')!.textContent).toBe('Dec 21, 2026');
    await page.click(entries[1].querySelector<HTMLElement>('.what')!);
    expect(page.host.clicks).toEqual(['a']);
    await expectAccessible();
  });

  it('writes the days of a Hijri calendar that is moved by a day', async () => {
    const page = await Page.open(Host, (host) => host.calendar.set(new BsCalendarHijri()));
    const days = () =>
      [...document.querySelectorAll('.ticks:last-child .tick')].map((tick) => tick.textContent!);
    const numbers = () => days().map((text) => Number(/\d+/.exec(text)![0]));
    const before = numbers();
    const title = el('.title').textContent!;
    page.host.calendar.set(new BsCalendarHijri(1));
    await page.settle();
    expect(numbers().slice(0, -1)).toEqual(before.slice(1));
    expect(el('.title').textContent).not.toBe(title);
    expect(days()[0]).toContain('M');
  });

  it('writes a calendar that the browser does not know, and names of the app', async () => {
    class Names extends BsDatepickerI18nIntl {
      override getMonthShortName = (month: number) => `Moon${month}`;
    }
    TestBed.configureTestingModule({
      providers: [{ provide: BsDatepickerI18n, useClass: Names }],
    });
    await Page.open(Host, (host) => host.calendar.set(new Even()));
    const { year, month, day } = new Even().fromJulianDay(2461396);
    expect(el('.title').textContent).toContain(`Moon${month} ${day}, ${year}`);
  });

  it.each([
    ['ltr', 'horizontal'],
    ['rtl', 'horizontal'],
    ['ltr', 'vertical'],
  ] as const)('scrolls to its date: %s, %s', async (dir, way) => {
    const page = await Page.open(Host, (host) => {
      host.dir.set(dir);
      host.orientation.set(way);
      host.scale.set('month-grid');
    });
    const scroller = el('.scroller');
    if (way === 'vertical') scroller.style.maxBlockSize = '300px';
    /** How far the tick of a day is from where the time begins. */
    const distance = (date: number) => {
      const tick = document.querySelectorAll('.ticks:last-child .tick')[date - 1];
      const [box, corner] = [tick, el('.corner')].map((it) => it.getBoundingClientRect());
      if (way === 'vertical') return Math.abs(box.top - corner.bottom);
      return Math.abs(dir === 'ltr' ? box.left - corner.right : box.right - corner.left);
    };
    page.host.date.set(day(12));
    await page.settle();
    expect(distance(12)).toBeLessThan(2);
    page.host.date.set(day(5));
    await page.settle();
    expect(distance(5)).toBeLessThan(2);
  });

  it('draws the names of lanes, the progress and the line of now as told', async () => {
    const now = new Date();
    const page = await Page.open(Host, (host) => {
      host.hasLaneSlot.set(true);
      host.date.set(now);
      host.items.set([
        {
          id: 'p',
          title: 'Half',
          start: now,
          end: new Date(+now + 864e5),
          progress: 0.5,
          laneId: 1,
        },
      ]);
    });
    expect(el('.label').textContent!.trim()).toBe('Anna (1)');
    expect(el('.label b')).not.toBeNull();
    const [bar, fill] = [item('p'), el('.fill')].map((it) => it.getBoundingClientRect().width);
    expect(fill / bar).toBeCloseTo(0.5, 1);
    const [line, track] = [el('.now'), el('.track')].map((it) => it.getBoundingClientRect().left);
    expect(line).toBeGreaterThanOrEqual(track);
    expect(line).toBeLessThanOrEqual(track + 60);
    item('p').dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    expect(page.host.clicks).toEqual(['double p']);
    await expectAccessible();
  });

  it('listens to nothing any more when it goes away while someone pulls an item', async () => {
    const page = await Page.open(Host);
    await drag(page, item('a'), 120, 0, true);
    page.fixture.destroy();
    const heard: string[] = [];
    const onKey = ({ key }: KeyboardEvent) => heard.push(key);
    document.body.addEventListener('keydown', onKey);
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    document.body.removeEventListener('keydown', onKey);
    expect(heard).toEqual(['Escape']);
  });
});
