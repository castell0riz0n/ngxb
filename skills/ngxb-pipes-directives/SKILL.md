---
name: ngxb-pipes-directives
description: The pipes and small directives of @whiteink/ngxb. Pipes for dates, week numbers, time ago, durations, numbers, money, file sizes, digits, truncated and highlighted texts, initials, masks, lists and plurals. Directives for clicks outside, autofocus, double clicks, long presses, trimming, digits only, IntersectionObserver, ResizeObserver, scroll shadows and lazy pictures. Use it before writing such a pipe or directive.
---

# Pipes and directives of @whiteink/ngxb

## Pipes

From `@whiteink/ngxb/pipes`. All are pure, and `null` gives an empty text. The language is `provideBsConfig({ locale })`, or `LOCALE_ID`.

| In a template | Gives |
| --- | --- |
| `at \| bsDateTime: { dateStyle: 'long', timeZone: 'UTC' }` | a date in any calendar and zone, with the options of `BsDateTimeService` |
| `at \| bsWeek`, `at \| bsWeek: { firstDayOfWeek: 7 }` | 53, the ISO week, or 1 as in the United States |
| `at \| bsTimeAgo: dates.now()` | 5 minutes ago |
| `ms \| bsDuration`, `s \| bsDuration: 'HH:mm:ss' : { unit: 's' }` | 1h 24m, 01:24:05 |
| `n \| bsNumber: { notation: 'compact' }` | 1.2M |
| `price \| bsCurrency: 'EUR'` | €5.00 |
| `bytes \| bsFileSize` | 1.5 kB |
| `code \| bsDigits: 'arabext'` | only other digits |
| `text \| bsTruncate: 80 : { by: 'word' }` | the beginning, and … |
| `text \| bsHighlight: query` | HTML with `<mark>`, to bind to `innerHTML` |
| `name \| bsInitials` | AL |
| `phone \| bsMask: '(000) 000-0000'` | (123) 456-7890 |
| `people \| bsJoin: 'and' : 'name'` | Ada, Sara, and Tom |
| `n \| bsPlural: { one: '# file', other: '# files' }` | 3 files |

- `bsTimeAgo` only goes on when its argument changes. Pass the signal `now` of `BsDateTimeService`.
- `bsHighlight` escapes the text, so it needs no `bsSafeHtml`.
- `bsSafeHtml` switches off the check of Angular. Never use it for what people typed, or for what comes from elsewhere without being cleaned.

```ts
import { Component, inject, input } from '@angular/core';
import { BsDateTimeService } from '@whiteink/ngxb/datetime';
import { BsPluralPipe, BsTimeAgoPipe } from '@whiteink/ngxb/pipes';

@Component({
  selector: 'app-comments',
  imports: [BsPluralPipe, BsTimeAgoPipe],
  template: `
    <p>{{ count() | bsPlural: { one: '# comment', other: '# comments' } }}</p>
    <p>{{ last() | bsTimeAgo: dates.now() }}</p>
  `,
})
export class Comments {
  protected readonly dates = inject(BsDateTimeService);
  readonly count = input(0);
  readonly last = input<Date | null>(null);
}
```

## Directives

From `@whiteink/ngxb/directives`.

| Directive | For | Mind |
| --- | --- | --- |
| `[bsClickOutside]` | a panel of your own | name the button that opens it in `ignoreElements`. Menus, popovers and dialogs of the library do it by themselves |
| `[bsAutoFocus]` | a field that appears after a click | not when a page opens |
| `[bsDebounceClick]` | clicks that come twice | while something is saved, `[bsButton]` with `action` |
| `[bsLongPress]` | a second action on a tile | offer the same in another way. For a menu, `[bsContextMenu]` |
| `[bsTrim]` | spaces around a text | works with every kind of form |
| `[bsNumericOnly]` | codes, with `type="text"` | amounts belong in `bsNumberInput` or `bsMoneyInput` |
| `[bsIntersection]` | load more, or let something appear | `root` if a part of the page scrolls |
| `[bsResizeObserver]` | the size in code | for looks alone, `@container` in CSS |
| `[bsScrollShadow]` | a part that scrolls | give it `tabindex="0"` and a name. It lies behind backgrounds: set `--bs-table-bg: transparent` on a `.table` in it |
| `img[bsLazyImg]` | pictures with a placeholder and a fallback | give it `width` and `height` |

```ts
import { Component, signal } from '@angular/core';
import { BsClickOutside } from '@whiteink/ngxb/directives';

@Component({
  selector: 'app-filters',
  imports: [BsClickOutside],
  template: `
    <button #toggle type="button" [attr.aria-expanded]="isOpen()" (click)="isOpen.set(!isOpen())">
      Filters
    </button>
    @if (isOpen()) {
      <div [ignoreElements]="[toggle]" (bsClickOutside)="isOpen.set(false)">…</div>
    }
  `,
})
export class Filters {
  protected readonly isOpen = signal(false);
}
```
