# Changelog

Versions follow [semantic versioning](https://semver.org). It needs exactly the version of Bootstrap that its `peerDependencies` name. While that is an alpha, moving to the next one can change class names and looks.

## 1.5.0, 2026-12-31

- New: ranges with one click in a datepicker. `[presets]` takes names such as `last7Days` and `thisMonth`, and your own ranges. Weeks, months and years are those of the calendar on screen, also in Jalali, Hijri and Hebrew. `provideBsConfig({ datepicker: { presets } })` sets them for all pickers with `mode="range"`.
- New: sortable lists give items to each other. `[bsSortable]` with the same `group` are linked, with the mouse, a finger, the arrow keys or two clicks. `[canReceive]` refuses items, and `(transferred)` tells of each move once. A list can also stand in an item of another one, such as the cards of a board whose columns can be sorted.
- New: `virtualRows` on a data grid draws only the rows near the view, for ten thousand of them on one page. Sorting, filters, groups, totals, editing, selection and the arrow keys work on all rows, screen readers hear how many there are, and printing draws them all.
- New: `<bs-tree-select>` in `@whiteink/ngxb/tree`, a field that opens a tree. It chooses one node or several, finds nodes at any depth, loads children when they are needed, and works in all kinds of forms.
- New: `@whiteink/ngxb/filter-builder` with `<bs-filter-builder>`. People choose a field, how to compare it and a value, for texts, numbers, dates, yes or no, and options. Rules stand in groups that need all of them or any. The value is plain JSON for a server or to be kept, `bsFilterPredicate()` applies it to rows in the browser, and `ng-template[bsFilterValue]` draws an editor of your own.
- New: `@whiteink/ngxb/permissions` shows parts of a page, and opens routes, only to those who may use them. `BsPermissionService` is told what people may do, `*bsCan` draws after that, and `bsCanGuard()` waits for it in a route. It hides things and protects nothing: the server has to check each request.
- New: `@whiteink/ngxb/tour`. `BsTourService` leads people through a page: it lights one part after the other, puts a text beside it, and keeps the keyboard there. Steps can wait for what is drawn later or stands on another page, and a tour can be shown only once.
- New: `@whiteink/ngxb/persian-data` with the 31 provinces of Iran, their ISO codes and area codes, and the holidays that have the same day in every Jalali year. Holidays that follow the moon are not in it.
- New: `BsDateTimeService` has `isBusinessDay`, `addBusinessDays` and `businessDaysBetween`. `provideBsConfig({ datetime: { weekendDays, holidays } })` says for the whole app which days are off, also for `isWeekend`.
- Fixed: in a data grid with `resizable`, a text that is longer than its column is cut in one line again. It broke into several.

## 1.4.0, 2026-12-31

- New: `@whiteink/ngxb/dashboard` with `<bs-dashboard>`, a grid of widgets that people arrange as they like. They drag and resize them with the mouse, a finger or the arrow keys, or without dragging at all, and add, remove, collapse, maximize and set them up. Below 768 pixels, the widgets stand one above the other in an order of their own. Undo, redo and a reset are there, and the layout is the same JSON for both directions.
- The layout is kept in the browser or on a server, with an adapter of the library or your own. Changes are saved together, never two at once, and nothing is lost when that fails. `provideBsDashboardWidgets` names what people can add, and `BsDashboardService` does all of it from code.
- New: `@whiteink/ngxb/persian` for apps in Persian. It turns Arabic letters into Persian ones, finds texts however they are written, writes numbers in words and reads them, and checks national and legal IDs, bank cards, Sheba, mobile and landline numbers, as functions, `BsPersianValidators`, pipes and `bsPersianText`.
- New: `providePersian()` in the same place sets up an app in Persian in one line, with the texts of all components, also those for screen readers. `ng add` writes it for `--direction rtl --calendar jalali --locale fa`.
- New: `@whiteink/ngxb/form` for the errors of a form, in Signal Forms, reactive and template-driven forms alike. `<bs-form-field>` ties a label, a help text and the message to a control, or to a group of radio buttons or check boxes. `form[bsForm]` shows all errors when people try to send, and goes to the first wrong field, also after a server has refused something. With a `<bs-error-summary>` it goes there, and each entry leads to its field. There is a text for each error of Angular and of this library, in English and in Persian. `ng generate @whiteink/ngxb:form` uses it.
- New: the name of a context menu that has none of its own can be set with `provideBsConfig({ contextMenu: { ariaLabel } })`.
- Fixed: in Safari, a choice in a `bsMenu` was lost when the menu stood in an element that can have the focus itself, such as one with `tabindex="-1"`.

## 1.3.0, 2026-12-28

- New: `@whiteink/ngxb/markdown` with `<bs-markdown>`. It draws Markdown with tables, tasks, callouts and code, and each paragraph, list and table finds its own direction. HTML in a text is shown as text unless you ask for it. It needs the package `marked`, an optional peer: `npm install marked`, or `ng add @whiteink/ngxb --markdown`.
- New: `<bs-markdown-editor>` in the same place, a field to write Markdown in. It has a toolbar, a preview beside the text, undo that knows the buttons, lists that go on by themselves, counts in the language of the app, and a view that fills the window. Its direction follows the text. With an `uploadFn`, it takes pictures and files that people drop, paste or choose.
- New: `@whiteink/ngxb/rich-editor` with `<bs-rich-editor>`, an editor for HTML in which Persian, Arabic or Hebrew and English stand side by side. Each paragraph, list, quote and even a few words have their own direction. It has lists, tasks, tables with merged cells, colours, code, links, pictures with a caption and a size, uploads, a preview and the HTML to change by hand. What people paste from Word, Google Docs or a page keeps its meaning and loses its styles. What it writes has no styles and passes Angular's sanitizer unchanged. It needs ProseMirror, as optional peers: `ng add @whiteink/ngxb --rich-editor`.
- New: `@whiteink/ngxb/themes/content.css`, which draws such HTML in an element with the class `prose`, without the editor.

## 1.2.1, 2026-12-27

- Fixed: in a data grid whose head stays in view, a row that gets focus as soon as the grid is there is no longer hidden under the head.

## 1.2.0, 2026-12-27

- New: `@whiteink/ngxb/services`, sixteen services for what nearly every app needs from the browser: storage with an expiry, light and dark, clipboard, breakpoints, network, full screen, title and meta tags, keyboard shortcuts, scrolling, idle people, page visibility, downloads and CSV, printing, numbers, logs, messages between tabs, and an event bus.
- New: `@whiteink/ngxb/datetime` with `BsDateTimeService`: dates and times between UTC, time zones and the Gregorian, Jalali, Hijri and Hebrew calendars, also in the nights when clocks change. It knows weeks, ISO ones and those of other countries, weekdays, quarters, leap years, the first and last moment of each, and how far two dates are apart, in every calendar.
- New: `@whiteink/ngxb/pipes`, fifteen pipes for dates, week numbers, durations, numbers, money, sizes, digits, texts, lists and plurals.
- New: `@whiteink/ngxb/directives`, ten small directives: click outside, autofocus, double clicks, long press, trim, digits only, in view, size, scroll shadow and lazy pictures.
- New: `locale` in `provideBsConfig`, how numbers and dates are written, unless a section has its own `locale`. Without it, `LOCALE_ID` counts.
- Fixed: in Safari, the newest of many toasts is not cut off at the end of the window.
- Fixed: a submenu that opens while its menu still grows is no longer a few pixels off.
- Fixed: a dialog or drawer that is opened again just as it has faded out has the focus again.
- Fixed: a countdown keeps its width in fonts such as Arial, which move two ones closer together.
- Fixed: a menu of the menubar whose item comes later no longer writes an error into the console.
- Fixed: a context menu that is open when the app goes no longer listens to scrolling.
- Fixed: the fields inside comboboxes, uploads, amounts, ranges and other components have an `id`, so Chrome and Edge no longer write that they need one.
- New: `ng add @whiteink/ngxb`. It installs Bootstrap, adds its CSS, and writes the direction, the calendar, the language and the theme that you choose. It can run again.
- New: `ng generate @whiteink/ngxb:form`, a component with a form to start from.
- New: `ng update @whiteink/ngxb` can change an app when something gets another name. Nothing has so far.
- The package also asks for `@angular/platform-browser`, which every Angular app in a browser has.
- The package brings `CHANGELOG.md` and `ngxb-manifest.json`, which describes every part for AI agents.
- Fixed: the initials of Latin names in an avatar no longer have a hidden character between them, which came along when they were copied.
- Fixed: the days of the scheduler say the date of the second calendar to screen readers, too, as those of the datepicker do.
- Demo: the four have a place of their own, Services in the header. The pages no longer write warnings into the console.

## 1.1.0, 2026-12-26

- New: `@whiteink/ngxb/command`, a palette of commands: people press Control+K, type a few letters and press Enter. The search of this site, the school and the harbour use it.
- New: `@whiteink/ngxb/sortable`, lists that people put in order with the mouse, a finger, the keyboard or two clicks.
- Fixed: once a splitter, scheduler or data grid was gone after something in it had been dragged, the next click made by a program or by assistive technology was lost.
- Fixed: a mistyped date in a cell of the data grid no longer takes away the date that was there. The field stays open, and is marked.
- Fixed: the data grid edits a cell with several choices as several.
- Fixed: a view of the data grid keeps what it says of columns that are not there yet, or not now. Its filters for dates also work with `Date` objects after JSON.
- Fixed: a group of the data grid that is closed on its second page stays in view and keeps the focus. The head of a group also shows the total of the first column.
- Fixed: Enter in a cell of the data grid no longer ends an input method for Chinese, Japanese or Korean too early.
- Fixed: a data grid in the details of another one no longer gets its focus.
- Fixed: `bs-time-input` drops a wrong text when a form sets no value, and marks a time with seconds in its list.
- Fixed: a timeline that goes away while someone pulls an item no longer takes the next Escape of the page.
- Fixed: a splitter side by side inside one that is stacked has its own bar, and a sparkline draws a value that stands alone between gaps.
- `invalidText()` of the datepickers can be read: what was typed, if that is no date.
- Timeline: `bsTimelineLane`, a template for the names of the lanes. It scrolls to its `date`, also with the button for today.
- Fixed: the headers of the timeline write the days of `new BsCalendarHijri(1)` and of calendars that the browser does not know, and the names of your own `BsDatepickerI18n`.
- Comboboxes: `bsComboboxEmpty` and `bsComboboxLoading`, templates for a menu in which nothing is found, or not yet.
- Datepicker: `footerTemplate` with `bsCalendarFooter`, for buttons below the days.
- `panelClass` and `itemClass` for `bs-time-input` and `bsNavOverflow`.
- Scheduler: `--ngxb-scheduler-grid-color`, `-today-bg`, `-now-color` and `-selected-bg`.
- Fixed: a context menu asks a function for its items once, when it opens. It asked again after an action, when what it was about could be gone.
- Fixed: screen readers read out what a `bsSchedulerDay` template writes into a day.

## 1.0.0, 2026-12-26

From this version on, only a new major version changes what already works. All that came with the beta is part of it, too.

- New: `@whiteink/ngxb/themes/theme-signal.css`, a second theme, for `<html data-ngxb-theme="signal">`.
- New: `@whiteink/ngxb/themes/focus-fill.css`, for `<html data-ngxb-focus="fill">`. It shows what has the keyboard with a filled colour in place of an outline, with every theme.
- Demo: a harbour office at `/harbour`, in the theme Signal. Its Inspect mode shows how each part of a page is made, and what can be changed about it. For some parts, colours and sizes can be tried on the page and copied as CSS.
- New: `@whiteink/ngxb/splitter`, two parts with a bar between them that people pull, also with the keyboard.
- New: `@whiteink/ngxb/time-input`, a field for a time of the day. It understands `9`, `930`, `21.30` and `9:30 pm` in the digits of any language, and has a list to choose from.
- New: `@whiteink/ngxb/sparkline`, numbers as a line or as bars in the height of a text.
- Data grid: it can be styled. `--ngxb-data-grid-*` variables for colours, room, stripes and the row under the mouse; `appearance`; `tableClass`, `headerClass`, `toolbarClass` and `rowClass`, and on a column `headerClass`, `cellClass` and `align`. `rowClass` and `cellClass` also take a function. The `width` of a column can be read back with `[(width)]`.
- Data grid: totals under the columns with `aggregate`, `totals` and `bsFooterCell`; `resizable` and `reorderable` columns, with the pointer or in the menu of a head; and `[(view)]`, one object with all that people have set up, to keep and bring back.
- Data grid: cells can be edited, with `editable` on a column, `bsEditCell` for a field of your own, and `(cellEdit)`, whose `revert()` takes back what a server refuses.
- Data grid: `[(groupBy)]` puts rows with the same value under one head, with totals of their own.
- Fixed: `theme-slate-indigo.css` on a part of the page left links, check boxes, fields and the focus ring in the colours of Bootstrap.

## 1.0.0-beta.1, 2026-12-26

- New: `@whiteink/ngxb/fab`, a round button that floats over the page or a part of it. In a `bs-fab-menu`, it opens some actions.
- New: `@whiteink/ngxb/countdown`, with `<bs-countdown>` and `BsCountdownService`. It counts for a length of time or until a moment in any time zone, tells when thresholds are reached, and goes on after the page is loaded again.
- New: classes for the parts of components, such as `panelClass` and `itemClass`, as inputs and in the settings; `appearance` with `elevated`, `minimal` and `unstyled` on the alert, the countdown and the floating button; and `BsSlot`, `BS_APPEARANCE` and `injectBsAppearance` for your own components.
- Button: `[bsButton]` shows that it is busy, done or failed. `action` takes a function with a promise or an observable, `disabledReason` says why it cannot be used, and nothing moves meanwhile.

## 0.2.0, 2026-12-26

- New: `@whiteink/ngxb/context-menu`, a menu at the mouse after a right click or a long press, with `[bsContextMenu]` or `BsContextMenuService`.
- New: `@whiteink/ngxb/scheduler`, a calendar of events by the month, the week or the day. Events can be moved and resized with the mouse, a finger or the keyboard, and `revert()` puts them back.
- New: `@whiteink/ngxb/timeline`, items in lanes along the time, across or down, from hours to months, or as a list of what happened. `dependsOn` draws lines from item to item.
- New: `@whiteink/ngxb/themes/theme-slate-indigo.css`, a theme for `<html data-ngxb-theme="slate-indigo">`, light and dark. The demo has a studio to make your own.
- Datepicker: a page from a server in another time zone, or drawn on an earlier day, now begins with the server's today and then changes to the day of the browser. A calendar that stays open marks the new day after midnight.
- `bsNavOverflow`: the button for more links no longer sticks out by a part of a pixel, which let a phone scroll sideways.

## 0.1.0, 2026-12-26

The first version on npm, for Angular 22.3 and Bootstrap 6.0.0-alpha.2. It has 45 parts to import by themselves, from the accordion to the tree, listed in the [README](projects/ngxb/README.md).
