---
name: ngxb-feedback
description: What @whiteink/ngxb shows while something loads, is done, is empty or needs a yes. Spinners over a page or a part, progress bars and rings, skeletons, empty states, the confirm dialog, busy buttons, countdowns, copy buttons and ratings. Also tours of a page, the command palette and sortable lists. Use it to choose between them and to wire them up.
---

# Feedback with @whiteink/ngxb

## Choose

| What happens | Use |
| --- | --- |
| A part loads, and its shape is known | `<bs-skeleton>`, or `tr[bsSkeletonRow]` in a table |
| A part loads again and keeps what it shows | `[bsSpinner]` on it |
| The whole page has to wait | `BsSpinnerService` without a name |
| It is known how far it is | `<bs-progress>`, or `<bs-circular-progress>` where there is little room |
| It is not known | the same with `[value]="null"` |
| There is nothing to show | `<bs-empty-state>` |
| A button starts it, and should not start it twice | `[bsButton]` with `action` |
| Time runs out | `<bs-countdown>` |
| It cannot be undone | `BsDialogService.confirm` |
| People see a page for the first time | `BsTourService`, see below |
| It worked, and people go on | a toast, see `BsToastService` |

`<bs-data-grid>` has its own rows for loading, with `loading`. Put `<bs-empty-state>` into its `ng-template[bsGridEmpty]`.

## Spinner

```ts
import { inject } from '@angular/core';
import { BsSpinnerService } from '@whiteink/ngxb/spinner';

const spinner = inject(BsSpinnerService);

async function save(work: Promise<void>): Promise<void> {
  await spinner.withSpinner(work, { text: 'Saving', delay: 200 });
}
```

- Use `withSpinner`: it also hides it when the work fails. It takes a Promise or an Observable and gives the same kind back.
- `show` and `hide` count. Each `show` needs its `hide`, in a `finally`.
- `<section [bsSpinner]="isLoading()">` covers one part. With a text, such as `bsSpinner="trips"`, it listens to `spinner.show('trips')`.
- A `delay` keeps quick work from making it flash.
- What is covered cannot be reached with the keyboard. Do not cover the button that cancels.

## Button that is busy

```ts
import { Component } from '@angular/core';
import { BsButton } from '@whiteink/ngxb/button';

@Component({
  selector: 'app-save',
  imports: [BsButton],
  template: `
    <button type="button" class="btn-solid theme-primary" bsButton [action]="save">Save</button>
  `,
})
export class Save {
  protected readonly save = async () => {
    await fetch('/api/trips', { method: 'POST' });
  };
}
```

- `action` takes a function that gives a Promise or an Observable. The button is busy until then, shows a tick or a cross, and goes back. `(actionError)` has what went wrong.
- With work of your own, bind `[busy]`, or `[(state)]` with `idle`, `busy`, `success` and `error`.
- It keeps its size and the focus, and takes no clicks while it is busy. Do not set `disabled` for that.
- `disabledReason` with `focusableWhenDisabled` tells people why they cannot press it.

## Countdown

```html
<bs-countdown
  aria-label="Time to pay"
  persistKey="checkout"
  [duration]="{ minutes: 10 }"
  [thresholds]="{ warning: '25%', danger: '10%' }"
  (finished)="release()"
/>
```

- `duration` is a length of time, and `until` a moment. A text without `Z` or an offset is what the clock on the wall shows, in `timezone` or where people are.
- With `persistKey` it goes on after the page is loaded again. What is kept wins over the inputs: call `reset()` or take another key to begin anew.
- `BsCountdownService.create('resend', { duration: 30_000 })` gives one with a name that goes on from page to page. Start it with `start`, and show it with `[timer]` or its signals.
- It counts by the clock of the device, which people can change. What must not be cheated, such as an exam, has to be checked on the server. `serverTimeOffsetMs` corrects a clock that is wrong.

## Skeleton

It is hidden from screen readers. Set `aria-busy` on what loads, and give the skeleton the size of what comes, so that the page does not jump.

```html
<section aria-label="Trips" [attr.aria-busy]="isLoading()">
  @if (isLoading()) {
    <bs-skeleton lines="3" />
  } @else {
    <p>{{ text() }}</p>
  }
</section>
```

## Confirm

```ts
import { inject } from '@angular/core';
import { BsDialogService } from '@whiteink/ngxb/dialog';

const dialogs = inject(BsDialogService);

async function removeTrip(remove: () => void): Promise<void> {
  const isSure = await dialogs.confirm({
    title: 'Delete the trip?',
    message: 'Its photos go, too.',
    confirmText: 'Delete',
    variant: 'danger',
  });
  if (isSure) remove();
}
```

It gives `false` for cancel, Escape and a press beside it, and never fails. Name the buttons after what they do, not "Yes" and "No". With `variant: 'danger'`, Enter cancels.

## Empty state

Say why it is empty, and give the one button that changes it. A search without a result is another case than a list that was never filled, so write two texts.

## Copy and rating

- `[bsCopy]="text"` goes on your own button, and `#c="bsCopy"` with `c.copied()` tells that it worked. `<bs-copy-button>` is one with an icon: with several on a page, give each its own `aria-label`.
- `<bs-rating>` is a form control with `number | null`. `step="0.5"` gives halves. `readonly` shows an average such as `4.3`, to the nearest half.
- Progress, spinner and rating need a name for screen readers: `aria-label` or `aria-labelledby` on the progress and the rating.

## Tour

```ts
import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { BsTourAnchor, BsTourService } from '@whiteink/ngxb/tour';

@Component({
  selector: 'app-orders',
  imports: [BsTourAnchor],
  template: `
    <input type="search" aria-label="Search" class="form-control" bsTourAnchor="search" />
    <button type="button" class="btn-text" (click)="help()">Show me around</button>
  `,
})
export class Orders {
  private readonly tour = inject(BsTourService);
  private readonly router = inject(Router);

  help(): void {
    this.tour.start([
      { target: 'search', title: 'Search', text: 'By number or by name.' },
      {
        target: 'reports',
        title: 'Reports',
        text: 'They stand on another page.',
        before: () => this.router.navigateByUrl('/reports'),
      },
    ]);
  }
}
```

- A step waits up to three seconds for its target, and is left out if it does not come.
- `{ id: 'orders', once: true }` shows it once in this browser. Still give people a button that starts it again.
- Keep it short. What needs a tour of ten steps needs a simpler page.

## Command palette

`<bs-command [commands]="commands" [(open)]="open" />` opens with Control+K, or ⌘K on a Mac. Put a button beside it that sets `open`, since not everybody has a keyboard. A command is `{ id, label, group?, keywords?, hint?, iconClass?, disabled?, action? }`: give it the other words that people may type as `keywords`. For a search on a server, set `filtered`, listen to `query` and set `loading`. One palette per page has the shortcut: give any other `shortcut=""`.

## Sortable list

`[(bsSortable)]="items"` on the list, `[bsSortableItem]="item"` on each item, and one `<button bsSortableHandle>` with an icon in each. It writes a new array. Give objects an `[itemLabel]="nameOf"` for screen readers, and `track` them by an id. `(moved)` comes once per move with `item`, `from`, `to` and `revert()`. Items do not wrap into several rows.

Lists with the same `group="cards"` give items to each other, such as the columns of a board. Give each a `[listId]`, a `[listLabel]` for screen readers, and a `min-block-size`, so that an empty one can be hit. Moves in one list come as `(moved)`, and one to another list as `(transferred)` of the list that it came to, with `fromList`, `toList` and `revert()`. Both arrays are already new then, so only save there. `[canReceive]="(item, fromListId) => boolean"` refuses items; it is no check of rights. An item can hold a list of its own, with another `group`.

## Sparkline

`<bs-sparkline [values]="visitors" aria-label="From 81 on Monday to 132 today" />` draws numbers as a line, or as bars with `type="bar"`, in the height of a text. Say in the `aria-label` what it shows. Leave the label out only when the same stands beside it. `null` leaves a gap, and `min` and `max` give several the same scale. It is no chart: for axes and values to point at, use a library for charts.
