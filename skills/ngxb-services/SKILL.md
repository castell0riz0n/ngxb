---
name: ngxb-services
description: The services of @whiteink/ngxb that are no component. Storage with an expiry, light and dark, clipboard, breakpoints, network, full screen, title and meta tags, keyboard shortcuts, scrolling, idle people, page visibility, downloads and CSV, printing, numbers, logs, messages between tabs, an event bus, and BsDateTimeService for time zones, UTC, calendars, week numbers, weekdays, ages and relative time. Use it before writing such a service, or before touching localStorage, matchMedia, Intl or time zones by hand.
---

# Services of @whiteink/ngxb

All are injected as they are, with nothing to provide. They work on a server, where they do nothing and give quiet values. What changes is a signal.

## Choose

| Need | Use, from `@whiteink/ngxb/services` |
| --- | --- |
| Keep something in the browser | `BsStorageService`, and its `session` for this tab only |
| Light, dark or as the system | `BsThemeService`: set `mode`, read `current` |
| Copy a text | `BsClipboardService`, or `[bsCopy]` for a button |
| How wide the window is | `BsBreakpointService`. What CSS can do alone, leave to CSS |
| Online or not | `BsNetworkService` |
| Fill the screen | `BsFullscreenService`, only in answer to a click |
| Title, description, canonical, `lang` | `BsTitleMetaService` |
| Shortcuts such as `mod+k` or `g i` | `BsHotkeysService`. For a palette of commands, `<bs-command>` |
| Scroll somewhere, or keep the page still | `BsScrollService` |
| Nobody is there | `BsIdleService`, after `start()` |
| The tab is hidden | `BsPageVisibilityService` |
| Save a file, JSON or CSV | `BsDownloadService` |
| Print a part of the page | `BsPrintService` |
| Numbers, money, sizes in code | `BsNumberFormatService`. In a template, the pipes |
| Logs | `BsLoggerService`, with `scope('Orders')` |
| Talk to other tabs | `BsBroadcastService` |
| Parts of the app that do not know each other | `BsEventBusService`. A parent and its child use inputs and outputs |
| Show things only to those who may use them | `*bsCan`, `bsCanGuard()` and `BsPermissionService`, from `@whiteink/ngxb/permissions` |
| Dates between zones and calendars | `BsDateTimeService`, from `@whiteink/ngxb/datetime` |

## Permissions

`@whiteink/ngxb/permissions` hides what somebody may not use. It protects nothing, so the server has to check each request.

```ts
import { Component, inject } from '@angular/core';
import { BsCan, BsPermissionService } from '@whiteink/ngxb/permissions';

@Component({
  selector: 'app-order',
  imports: [BsCan],
  template: `
    <button *bsCan="'orders.edit'; else denied" type="button">Edit</button>
    <ng-template #denied>Only to read</ng-template>
  `,
})
export class Order {
  constructor() {
    // Once, after the login. An empty list means nothing is allowed, and null that it is not known.
    inject(BsPermissionService).set(['orders.edit']);
  }
}
```

In a route: `canActivate: [bsCanGuard('orders.edit', { otherwise: () => inject(Router).parseUrl('/login') })]`. The guard waits for `set`, so also call it with `[]` for those who are not logged in, and on a server too.

## Example

```ts
import { Component, inject } from '@angular/core';
import { BsHotkeysService, BsStorageService } from '@whiteink/ngxb/services';

@Component({
  selector: 'app-notes',
  template: `<p>{{ draft().text }}</p>`,
})
export class Notes {
  private readonly storage = inject(BsStorageService);
  protected readonly draft = this.storage.watch('draft', { text: '' });

  constructor() {
    inject(BsHotkeysService).register({ keys: 'mod+s', description: 'Save', allowInInputs: true }, () =>
      this.storage.set('draft', { text: 'Saved' }, { ttlMs: 86_400_000 }),
    );
  }
}
```

- `register`, and `on` of the event bus, end with the component when they are called in its constructor or in an initializer. Elsewhere, pass its `DestroyRef`, or call what `register` gives back.
- `set` of the storage gives `false` when the browser refuses. `get` gives the fallback for what is missing, over or broken. Never keep secrets there: every script of the page can read it.
- `writeText` and `enter` do not fail. Look at `ok`, or at the answer.
- `lock` and `unlock` of the scrolling count. Each `lock` needs its `unlock`.
- `downloadCsv` writes what Excel can read, also in Persian, and keeps texts from running as formulas. Where numbers have a comma, pass `{ delimiter: ';' }`.
- `print` runs no scripts of the HTML that it gets.

Name events once:

```ts
declare module '@whiteink/ngxb/services' {
  interface BsEventMap {
    'cart.added': { id: string };
  }
}
```

## Dates and times

```ts
import { inject } from '@angular/core';
import { BsDateTimeService } from '@whiteink/ngxb/datetime';

const dates = inject(BsDateTimeService);

const meeting = dates.fromTimezoneToUtc('2026-12-27T10:00', 'Europe/Berlin');
const forServer = dates.toUtcIso(meeting);
const inTehran = dates.format(meeting, { locale: 'fa', timeZone: 'Asia/Tehran', dateStyle: 'long' });
const jalali = dates.convertCalendar(meeting, 'persian');
const nextMonth = dates.add(meeting, 1, 'month', { calendar: 'persian' });
```

```ts
const { week, year } = dates.getWeek('2027-01-01'); // 53 of 2026
const jalaliWeek = dates.getWeek(meeting, { calendar: 'persian' });
const sunday = dates.getWeekdayName('2026-12-27', { locale: 'en' });
const age = dates.diff('2000-02-29', dates.now(), 'year');
const monthEnd = dates.endOf(meeting, 'month', { calendar: 'persian' });
```

- `getWeek` is the ISO week for Gregorian dates. Show its `year` with it, not that of the date. For the United States, pass `{ firstDayOfWeek: 7 }`.
- `getWeekday` is 1 for Monday to 7 for Sunday, unlike `getDay()` of a `Date`.
- Also `getWeekdayNames`, `getMonthName`, `getMonthNames`, `getQuarter`, `getDayOfYear`, `getDaysInMonth`, `getDaysInYear`, `getWeeksInYear`, `isLeapYear`, `isWeekend`, `isToday` and `startOf`. They count in the calendar of the call or of the settings, and else in the Gregorian one.
- `isBusinessDay`, `addBusinessDays` and `businessDaysBetween` leave out weekends and `holidays`, which stand in `provideBsConfig({ datetime: { weekendDays, holidays } })` or in the call. The library knows no holidays by itself.
- `diff` counts whole units. For days on the calendar, whatever the time, give it the `startOfDay` of both.
- A number is in milliseconds. Seconds are `{ unix: 1798349040 }`.
- A text with `Z` or an offset is a moment. One without is what clocks show: `toUtc` reads it in UTC, and everything else in the `timeZone` of the call, of the settings, or of the browser.
- Texts are always Gregorian, whatever their digits. For another calendar, pass parts: `{ year: 1405, month: 10, day: 6, calendar: 'persian' }`. What `convertCalendar` gives can be passed on as it is.
- What is no date throws a `RangeError`. Ask `isValid` before, for what people typed.
- `add` with `day` or more keeps the time on the clock over the change to summer time. `hour` and less are exact.
- Store UTC, and write in the zone of the reader. A birthday has no zone: keep it as a date alone, as the datepicker gives it.
- Never add or subtract offsets by hand.

## Settings

```ts
import { provideBsConfig } from '@whiteink/ngxb';

provideBsConfig({
  locale: 'fa',
  services: { storagePrefix: 'shop:', titleTemplate: '{title} | Shop', logLevel: 'warn' },
  datetime: { timeZone: 'Asia/Tehran', calendar: 'persian' },
});
```

Set `timeZone` if a server draws the pages, since its clocks may be elsewhere.
