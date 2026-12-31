---
name: ngxb-datepicker
description: Dates with @whiteink/ngxb/datepicker in the Gregorian, Jalali (Shamsi), Hijri (Ghamari) and Hebrew calendars. Use it for a date field, a range, a calendar on the page, what is stored, or texts and names in another language.
---

# Dates with @whiteink/ngxb/datepicker

`input[bsDatepicker]` is a field that people can type in, with a popup. `<bs-datepicker>` is always visible. Both have the same inputs and work with `[(value)]`, `formControl`, `ngModel` and Signal Forms.

```html
<label class="form-label" for="departure">Departure</label>
<input class="form-control" id="departure" bsDatepicker [(value)]="date" />
```

```ts
import { BsInputDatepicker } from '@whiteink/ngxb/datepicker';
```

## The calendar is not the value

What is shown and what is stored are separate. By default the value is a Gregorian ISO string, `'2026-12-25'`, in every calendar. Changing the calendar never changes it. Do not convert dates yourself.

```html
<div dir="rtl">
  <input class="form-control" bsDatepicker locale="fa" [calendar]="jalali" [(value)]="date" />
</div>
```

```ts
import { BsCalendarJalali } from '@whiteink/ngxb/datepicker';

const jalali = BsCalendarJalali;
```

| Calendar | Class | Usual `locale` |
| --- | --- | --- |
| Gregorian | `BsCalendarGregorian` (default) | `en` |
| Jalali, Shamsi | `BsCalendarJalali` | `fa` |
| Hijri, Ghamari | `BsCalendarHijri` | `ar` |
| Hebrew | `BsCalendarHebrew` | `he` |

- `calendar` takes the class or an object of it. `new BsCalendarHijri(1)` moves the days by one, from -2 to 2: the tabular calendar can differ by a day from the announced one.
- `calendar`, `locale` and `dir` are three choices. The picker sets no `dir`.
- `secondaryCalendar` shows a small second number in each day.

For the whole app:

```ts
import { provideBsConfig } from '@whiteink/ngxb';
import { BsCalendarJalali } from '@whiteink/ngxb/datepicker';

provideBsConfig({
  direction: 'rtl',
  datepicker: { calendar: BsCalendarJalali, locale: 'fa', labels: { previousMonth: 'ماه قبل' } },
});
```

## One date, a range or several

`mode` is `single`, `range` or `multiple`. The value is a date, `{ start, end }` or an array. `minDate`, `maxDate` and `[markDisabled]` set limits, `displayMonths` shows more months, and `ng-template[bsDay]` draws a day. `[footerTemplate]` with `ng-template[bsCalendarFooter]` puts buttons below the days: its `$implicit` has `chooseToday()` and `clear()`.

## Ranges with one click

`[presets]` puts buttons beside the days, only with `mode="range"`:

```html
<input class="form-control" bsDatepicker mode="range" [presets]="presets" [(value)]="period" />
```

```ts
import type { BsDatepickerPreset, BsDatepickerPresetName } from '@whiteink/ngxb/datepicker';

const presets: (BsDatepickerPresetName | BsDatepickerPreset<string>)[] = [
  'last7Days',
  'thisMonth',
  { label: 'Winter sale', range: { start: '2026-12-26', end: '2027-01-09' } },
  {
    label: 'Last 3 months',
    range: (today, { calendar }) => ({ start: calendar.getPrev(today, 'm', 3), end: today }),
  },
];
```

- Names: `today`, `yesterday`, `last7Days`, `last30Days`, `thisWeek`, `lastWeek`, `thisMonth`, `lastMonth`, `thisYear`, `lastYear`. The last 7 and 30 days end today. Weeks, months and years are whole ones of the calendar on screen: in Jalali, `thisMonth` is Dey, not December.
- A fixed range holds dates as the model stores them. A function gets and gives dates of the calendar on screen, so do not write Gregorian ones there.
- Everything is cut to `minDate` and `maxDate`. With `maxDate` today, `thisMonth` is the month so far.
- The value is the two dates, not the name of the preset. Tomorrow, a stored `last7Days` is still the old week.
- For the whole app: `provideBsConfig({ datepicker: { presets: ['last7Days', 'thisMonth'] } })`, with names and functions. `[presets]="[]"` turns them off for one picker. Their texts are `labels`, such as `labels: { last7Days: '…' }`.

## Store something else

Provide another `BsDateAdapter`, for the app or for one component:

```ts
import { BsDateAdapter, BsDateNativeAdapter } from '@whiteink/ngxb/datepicker';

const asDate = { provide: BsDateAdapter, useClass: BsDateNativeAdapter };
```

| Adapter | A date is |
| --- | --- |
| `BsDateIsoAdapter` (default) | `'2026-12-25'` |
| `BsDateNativeAdapter` | A `Date` at local midnight |
| `BsDateTimestampAdapter` | Milliseconds of that moment |
| `BsDateCalendarStringAdapter` | `'1405-10-04'` in the one calendar you give it |
| `BsDateStructAdapter` | `{ year, month, day }` in the one calendar you give it |

The last two need a factory: `useFactory: () => new BsDateCalendarStringAdapter(BsCalendarJalali)`. An adapter of your own extends `BsDateAdapter` and needs `@Injectable()`.

## Names of days and months

They come from the browser, by `locale`. To change some, extend `BsDatepickerI18nIntl`, add `@Injectable()`, override such as `getMonthFullName`, and provide it for `BsDatepickerI18n`. The texts that browsers do not have are `labels` in the settings. How typed text becomes a date is `BsDateParserFormatter`; the pattern alone is the input `format`, such as `YYYY/MM/DD`.

## Errors in a form

`bsDateInvalid`, `bsDateMin`, `bsDateMax`, `bsDateDisabled`. After text that is no date, the value is `null` and `bsDateInvalid` is set, so ask for `bsDateInvalid` before `required`.
