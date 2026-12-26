---
name: ngxb-feedback
description: What @whiteink/ngxb shows while something loads, is done, is empty or needs a yes. Spinners over a page or a part, progress bars and rings, skeletons, empty states, the confirm dialog, copy buttons and ratings. Use it to choose between them and to wire them up.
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
| It cannot be undone | `BsDialogService.confirm` |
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
