# @whiteink/ngxb

Native Angular components for Bootstrap 6. They use Bootstrap's CSS and none of its JavaScript. The [demo](https://castell0riz0n.github.io/ngxb/) shows them all.

Two invented apps show what you can make of them. In the [harbour](https://castell0riz0n.github.io/ngxb/harbour) nothing looks like Bootstrap: turn on Inspect there and click anything, and you get its import, its markup and all that you can change. The [school](https://castell0riz0n.github.io/ngxb/school) uses every part. For tables, see the harbour's [cargo manifest](https://castell0riz0n.github.io/ngxb/harbour/manifest) and the [page of the data grid](https://castell0riz0n.github.io/ngxb/table): groups, totals, rows that are edited in place, views that are kept, and CSV.

| Import from                     | What it has                                                                                                                 |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `@whiteink/ngxb/accordion`      | Titles that open what is below them, on `<details>`                                                                         |
| `@whiteink/ngxb/alert`          | A message in the page, which may be dismissed                                                                               |
| `@whiteink/ngxb/autocomplete`   | `<bs-autocomplete>`: a text field that proposes texts                                                                       |
| `@whiteink/ngxb/avatar`         | `<bs-avatar>` and `<bs-avatar-group>`: a picture or the first letters of a name, with a status                              |
| `@whiteink/ngxb/bottom-sheet`   | `<bs-bottom-sheet>`, `dialog[bsBottomSheet]` and `BsBottomSheetService`: a panel at the bottom that follows the finger      |
| `@whiteink/ngxb/button`         | `[bsButton]`: busy, done or failed, with an action and a reason why not; `bsButtonToggle` stays pressed                     |
| `@whiteink/ngxb/carousel`       | Slides in a row, with buttons and autoplay                                                                                  |
| `@whiteink/ngxb/collapse`       | A part of the page that slides open and closed                                                                              |
| `@whiteink/ngxb/combobox`       | A choice from a list, with search, chips and values of your own                                                             |
| `@whiteink/ngxb/command`        | `<bs-command>`: a palette of all that an app can do, opened with a shortcut and searched by typing                          |
| `@whiteink/ngxb/context-menu`   | `[bsContextMenu]` and `BsContextMenuService`: a menu at the mouse after a right click, or after a long press of a finger    |
| `@whiteink/ngxb/copy-button`    | `[bsCopy]` and `bs-copy-button`: copy a text to the clipboard, and say that it is copied                                    |
| `@whiteink/ngxb/countdown`      | `<bs-countdown>` and `BsCountdownService`: time that runs out, in any time zone, also after the page is loaded again        |
| `@whiteink/ngxb/dashboard`      | `<bs-dashboard>`: widgets that people move, resize, add and set up, in a layout that is kept in the browser or on a server  |
| `@whiteink/ngxb/datepicker`     | A datepicker for the Gregorian, Jalali, Hijri and Hebrew calendars, inline or on an input, for one date, a range or several, and ranges with one click |
| `@whiteink/ngxb/datetime`       | `BsDateTimeService`: dates and times between time zones and calendars, written, added to and compared, with weeks, weekdays, quarters and leap years, with nothing but `Intl` |
| `@whiteink/ngxb/dialog`         | Dialogs in a template, or opened from code with a typed result                                                              |
| `@whiteink/ngxb/directives`     | Click outside, autofocus, double clicks, long press, trim, digits only, in view, size, scroll shadows, lazy pictures       |
| `@whiteink/ngxb/drawer`         | Panels from a side of the window, also for a navbar that collapses                                                          |
| `@whiteink/ngxb/empty-state`    | `bs-empty-state`: an icon, a heading, a text and buttons, where there is nothing to show                                    |
| `@whiteink/ngxb/fab`            | `[bsFab]` and `bs-fab-menu`: a round button that floats over the page, by itself or with a menu of actions                  |
| `@whiteink/ngxb/file-upload`    | `bs-file-upload`: takes files by a drop or from the picker and sends them, with limits, progress, retry and small pictures  |
| `@whiteink/ngxb/filter-builder` | `<bs-filter-builder>`: people put a filter together from rules and groups of rules, and `bsFilterPredicate()` applies it to rows |
| `@whiteink/ngxb/form`           | `<bs-form-field>`, `form[bsForm]` and `<bs-error-summary>`: label, help and messages, and a jump to what is wrong           |
| `@whiteink/ngxb/grid`           | `table[bsGrid]`, `tr[bsGridRow]`, `[bsGridCell]`, `[bsGridCellWidget]`: a table for the arrow keys                          |
| `@whiteink/ngxb/permissions`   | `*bsCan`, `bsCanGuard()` and a service: show parts and open routes only to those who may use them. The server still has to check |
| `@whiteink/ngxb/persian-data`  | The provinces of Iran with their codes, and the holidays with a fixed day in the Jalali calendar                             |
| `@whiteink/ngxb/table`          | `bs-data-grid` with `[bsColumn]`: sorts, filters and pages many rows, or draws only those in view; choices, details, totals, groups, editing, CSV        |
| `@whiteink/ngxb/listbox`        | A list in the page to choose from                                                                                           |
| `@whiteink/ngxb/markdown`       | `<bs-markdown>`: draws Markdown, also that of strangers, with each paragraph in its own direction. `<bs-markdown-editor>`: a field to write it |
| `@whiteink/ngxb/mask`           | `input[bsMask]`: a text in a pattern such as `(000) 000-0000`                                                               |
| `@whiteink/ngxb/menu`           | Menus and submenus beside a button                                                                                          |
| `@whiteink/ngxb/menubar`        | The menus of a program, side by side                                                                                        |
| `@whiteink/ngxb/money-input`    | `<bs-money-input>` and `input[bsMoneyInput]`: an amount in one currency or in one that people choose                        |
| `@whiteink/ngxb/multiselect`    | `<bs-multiselect>`: several values from a list with check boxes                                                             |
| `@whiteink/ngxb/nav-overflow`   | A nav that moves what does not fit into a menu                                                                              |
| `@whiteink/ngxb/number-input`   | `<bs-number-input>` and `input[bsNumberInput]`: a number with the groups, signs and digits of a language, and steps         |
| `@whiteink/ngxb/otp-input`      | A field for a code, with a box for each character                                                                           |
| `@whiteink/ngxb/password-input` | `input[bsPasswordInput]`, a button to show the password, and `<bs-password-rules>`                                          |
| `@whiteink/ngxb/persian`        | `providePersian()` with the texts of all components, Persian letters, digits and search, numbers in words, and checks of national IDs, bank cards, Sheba and telephone numbers of Iran |
| `@whiteink/ngxb/pipes`          | Pipes for templates: dates, week numbers, time ago, durations, numbers, money, sizes, digits, shorter and marked texts, initials, masks, lists and plurals |
| `@whiteink/ngxb/popover`        | More about an element, beside it, after a click                                                                             |
| `@whiteink/ngxb/progress`       | A bar, several in one bar, and a ring that tell how much is done                                                            |
| `@whiteink/ngxb/range`          | Fills the track of a range, shows its value and marks, and a range with two thumbs                                          |
| `@whiteink/ngxb/rating`         | `bs-rating`: stars, or icons of your own, to give or to show a number of points, also halves                                |
| `@whiteink/ngxb/rich-editor`    | `<bs-rich-editor>`: an editor for HTML in which each paragraph, list and a few words can have their own direction           |
| `@whiteink/ngxb/scheduler`      | `<bs-scheduler>`: events in a month, a week or a day, in the four calendars, to move, resize and drop                       |
| `@whiteink/ngxb/scrollspy`      | Marks the link to the section that is being read                                                                            |
| `@whiteink/ngxb/search-input`   | `<bs-search-input>` and `input[bsSearchInput]`: a search that waits for a pause, with a shortcut                            |
| `@whiteink/ngxb/select`         | `<bs-select>`: one value from a list, with groups and a search in the menu                                                  |
| `@whiteink/ngxb/services`       | Services for the browser and the app: storage, theme, clipboard, breakpoints, network, full screen, title and meta, shortcuts, scrolling, idle, visibility, downloads, print, numbers, logs, other tabs and events |
| `@whiteink/ngxb/skeleton`       | `bs-skeleton` and rows for tables: gray shapes that stand where something is still loading                                  |
| `@whiteink/ngxb/sortable`       | `[bsSortable]`, `[bsSortableItem]` and `button[bsSortableHandle]`: lists that people put in order and move items between, also with the keyboard |
| `@whiteink/ngxb/sparkline`     | `<bs-sparkline>`: how numbers went on, as a line or as bars, in the height of a text                                        |
| `@whiteink/ngxb/spinner`        | A service and `[bsSpinner]`: covers the page, or a part of it, while something is going on                                  |
| `@whiteink/ngxb/splitter`      | `<bs-splitter>`: two parts beside or above each other, with a bar that people pull to share the room                        |
| `@whiteink/ngxb/stepper`        | `[bsStepper]`, `[bsStep]` and `button[bsStepButton]`: the steps of something longer, in order if need be                    |
| `@whiteink/ngxb/strength`       | Shows how strong a password is                                                                                              |
| `@whiteink/ngxb/tab`            | Several contents in one place, with a tab for each                                                                          |
| `@whiteink/ngxb/tags-input`     | `<bs-tags-input>`: several short texts as chips                                                                             |
| `@whiteink/ngxb/time-input`    | `<bs-time-input>` and `input[bsTimeInput]`: a time of the day, typed as people do or chosen from a list                     |
| `@whiteink/ngxb/timeline`       | `bs-timeline`: items in lanes along the time, across or down, to drag and to resize, in four calendars                      |
| `@whiteink/ngxb/toast`          | Short messages that slide into a corner of the window, also over dialogs. With kinds, actions and swipes                    |
| `@whiteink/ngxb/pagination`     | `bs-pagination`: the pages of a long list, the number of items on each, and which are shown                                 |
| `@whiteink/ngxb/toolbar`        | A row of controls that is one stop of the Tab key                                                                           |
| `@whiteink/ngxb/tooltip`        | A short text beside an element while the mouse or focus is on it                                                            |
| `@whiteink/ngxb/tour`          | A tour of the page: one part after the other is lit, with a text beside it                                                   |
| `@whiteink/ngxb/tree`           | `<bs-tree>`: nodes inside nodes, with choosing, check boxes and loading on demand; `<bs-tree-select>`: the same as a field                                         |

Chips and togglers need no directive. The demo has a page about them.

## Install

```bash
ng add @whiteink/ngxb
```

It installs Bootstrap, adds its CSS to your app, and asks for the direction, the calendar and the theme. All of these are also options, such as `ng add @whiteink/ngxb --direction rtl --calendar jalali --locale fa --theme signal --aria`. It can run again: nothing is added twice, and settings that are there stay.

Bootstrap's CSS has 422 kB before it is compressed, and 39 kB after. A new app warns from 500 kB on, so raise `budgets` in `angular.json`.

`ng generate @whiteink/ngxb:form booking` makes a component with a form to start from: a text, a select, a date, their errors, and a button that is busy while it sends.

### By hand

```bash
npm install @whiteink/ngxb bootstrap@6.0.0-alpha.2
```

It needs Angular 22.3 or later in the 22 line, and exactly this version of Bootstrap. Add Bootstrap's CSS to the `styles` of your app in `angular.json`:

```json
"styles": ["node_modules/bootstrap/dist/css/bootstrap.min.css", "src/styles.css"]
```

Leave Bootstrap's JavaScript out.

For slate greys and indigo instead of Bootstrap's own colours, add `node_modules/@whiteink/ngxb/themes/theme-slate-indigo.css` after it, and write `<html data-ngxb-theme="slate-indigo">`. It has light and dark colours. `theme-signal.css`, with `signal`, is a second one: concrete, ink and cobalt, with round corners. The demo's [theme studio](https://castell0riz0n.github.io/ngxb/theme-studio) writes the CSS for colours of your own.

If you do not like the ring around what has focus, do not take it away: people who use the keyboard need to see where they are. Add `node_modules/@whiteink/ngxb/themes/focus-fill.css` and write `<html data-ngxb-focus="fill">`. What has the keyboard is then filled with a colour, and fields get a strong border. `--ngxb-focus-bg` and `--ngxb-focus-ink` change the two colours, and it goes with every theme.

The grid, the data grid, the listbox, the menubar, the toolbar and the tree are built on Angular Aria. If you use one of them, install `@angular/aria` and `@angular/cdk` too, both in the version of your Angular. `markdown` needs `marked`: `npm install marked`, or `ng add @whiteink/ngxb --markdown`. `rich-editor` needs ten packages of ProseMirror: `ng add @whiteink/ngxb --rich-editor`. Nothing else needs them.

## First example

```ts
import { Component, signal } from '@angular/core';
import { BsInputDatepicker } from '@whiteink/ngxb/datepicker';

@Component({
  selector: 'app-departure',
  imports: [BsInputDatepicker],
  template: `
    <label class="form-label" for="departure">Departure date</label>
    <input class="form-control" id="departure" bsDatepicker [(value)]="date" />
  `,
})
export class Departure {
  protected readonly date = signal<string | null>('2026-12-25');
}
```

For a calendar that is always visible, use `<bs-datepicker [(value)]="date" />` and import `BsDatepicker`. Both also work with `formControl`, `ngModel` and Signal Forms.

## Jalali

```ts
import { Component, signal } from '@angular/core';
import { BsCalendarJalali, BsInputDatepicker } from '@whiteink/ngxb/datepicker';

@Component({
  selector: 'app-departure-jalali',
  imports: [BsInputDatepicker],
  template: `
    <div dir="rtl">
      <label class="form-label" for="departure-fa">تاریخ حرکت</label>
      <input
        class="form-control"
        id="departure-fa"
        bsDatepicker
        locale="fa"
        [calendar]="jalali"
        [(value)]="date"
      />
    </div>
  `,
})
export class DepartureJalali {
  protected readonly jalali = BsCalendarJalali;
  protected readonly date = signal<string | null>('2026-12-25');
}
```

The field shows ۱۴۰۵/۱۰/۰۴ and the value stays `'2026-12-25'`. Changing the calendar never changes the value.

The picker follows the direction of the page or container it is in. It does not set one.

To choose the calendar and language for the whole app, and supply the few texts for screen readers that browsers cannot:

```ts
import { ApplicationConfig } from '@angular/core';
import { provideBsConfig } from '@whiteink/ngxb';
import { BsCalendarJalali } from '@whiteink/ngxb/datepicker';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBsConfig({
      direction: 'rtl',
      datepicker: {
        calendar: BsCalendarJalali,
        locale: 'fa',
        labels: { previousMonth: 'ماه قبل' },
      },
    }),
  ],
};
```

`locale` beside `direction` is how numbers and dates are written wherever a section has no `locale` of its own. Without it, Angular's `LOCALE_ID` counts.

For an app in Persian, `providePersian()` of `@whiteink/ngxb/persian` takes the place of `provideBsConfig`. It takes the same settings, and sets the direction, the locale, the calendar and the texts of all components.

The other components have a section there too, with their defaults and texts. They are in the API tab of each component in the demo.

## Change how it looks

From the least to the most work: CSS variables, which begin with `--bs-` and `--ngxb-`; classes for the parts, such as `panelClass` and `itemClass`; templates; and `appearance="unstyled"` on alerts, countdowns, floating buttons and data grids, which leaves only what makes them work. The settings take the classes and the appearance, too. An input or a template wins over `provideBsScopedConfig`, which wins over `provideBsConfig`, and all of them win over CSS. The page Customization of the demo shows each of them, and the page Data grid has a guide for tables, with classes by row and by value.

## Sheets on phones

Menus, comboboxes, selects and datepickers can open as a sheet at the bottom of a small window:

```ts
provideBsConfig({ mobileSheet: { enabled: true, breakpoint: 'md' } });
```

Each of them, and also a popover that opens with a click, has the input `sheetOnMobile` to decide for itself.

## What is stored

By default a date is a Gregorian ISO string such as `'2026-12-25'`. To store something else, provide another adapter:

```ts
import { BsDateAdapter, BsDateNativeAdapter } from '@whiteink/ngxb/datepicker';

export const dateAsDate = { provide: BsDateAdapter, useClass: BsDateNativeAdapter };
```

| Adapter                       | A date is                                               |
| ----------------------------- | ------------------------------------------------------- |
| `BsDateIsoAdapter` (default)  | `'2026-12-25'`                                          |
| `BsDateNativeAdapter`         | A `Date` at local midnight                              |
| `BsDateTimestampAdapter`      | Milliseconds of that moment                             |
| `BsDateCalendarStringAdapter` | `'1405-10-04'`, in the one calendar you give it         |
| `BsDateStructAdapter`         | `{ year, month, day }`, in the one calendar you give it |

The last two take a calendar: `useFactory: () => new BsDateCalendarStringAdapter(BsCalendarJalali)`.

An adapter of your own extends `BsDateAdapter` and needs `@Injectable()`. Without it, Angular makes the default one.

A range is `{ start, end }` and several dates are an array, each in the same format.

## Calendars

- **Jalali** is checked against the browser's own data for the years 1200 to 1501. From 1502 on, a date can be a day off.
- **Hijri** is the tabular (civil) calendar. It is arithmetic, so it can differ by a day from the Umm al-Qura calendar and from announced dates. If yours reads a day early, use `new BsCalendarHijri(1)`; the offset goes from -2 to 2.
- **Hebrew** counts months from Tishri. Numbers are digits, not Hebrew letters.

## Support

- Chrome and Edge 138, Firefox 147, Safari 26 or later. These are Bootstrap 6's own minimums.
- The automated tests pass in Chromium, Firefox and WebKit, the engine behind Safari. Safari itself, touch screens and screen readers have not been tried yet.
- Components can be rendered on a server without errors, and an app can take them over in the browser (hydration, tested in Chromium). What lies over the page, such as an open dialog, shows once the app runs in the browser.
- In forced colors, such as the contrast themes of Windows, the components still show what is chosen, focused and disabled. This was tested in Chromium only. Bootstrap's own CSS shows no difference there for an active chip, page link or plain `.nav-link`, or for a checked `.btn-check`, so give those a style of your own.
- An app with Trusted Types allows the policies `angular` and, for what is drawn as HTML, `angular#unsafe-bypass`. For `rich-editor` it also allows `ngxb-rich-editor` and `ProseMirrorClipboard`. This is read from the sources, and not tested in a browser that enforces it.
- Components inside a shadow tree are not supported: Bootstrap's stylesheet does not reach them, and popups and forms listen on the document.
- In Bootstrap's own colours, a selected day is white on blue at a contrast of 3.56:1, below the 4.5:1 that WCAG AA asks for. Set `--bs-datepicker-day-selected-bg` to a darker blue if you need to meet it. The same is true of white on Bootstrap's green (2.82:1), and in light mode of its outline buttons in `theme-success` (4.34:1), `theme-info` (3.7:1) and `theme-warning` (3.95:1). A theme of your own can have darker ones.
- A day with a second date or a note has both texts in its name for screen readers, with the month between them. Axe wants them side by side, and reports `label-content-name-mismatch` there.

All inputs, methods, settings and form errors are in the API tab of the [demo](https://castell0riz0n.github.io/ngxb/).
