import { Component, input, model, output, viewChild } from '@angular/core';
import { BsBeforeDismiss, BsDialogBehavior } from '@whiteink/ngxb';
import { BsActiveBottomSheet, BsBottomSheet, BsBottomSheetSnap } from './bottom-sheet';

/**
 * A bottom sheet that brings its own `<dialog>`.
 * A template cannot name the type of the value it closes with, hence `any`.
 */
@Component({
  selector: 'bs-bottom-sheet',
  exportAs: 'bsBottomSheet',
  imports: [BsBottomSheet],
  providers: [{ provide: BsActiveBottomSheet, useExisting: BsBottomSheetTag }],
  // The names are for the dialog.
  host: {
    style: 'display: contents',
    '[attr.aria-label]': 'null',
    '[attr.aria-labelledby]': 'null',
    '[attr.aria-describedby]': 'null',
  },
  template: `
    <dialog
      bsBottomSheet
      [attr.aria-label]="ariaLabel()"
      [attr.aria-labelledby]="ariaLabelledBy()"
      [attr.aria-describedby]="ariaDescribedBy()"
      [(open)]="open"
      [snap]="snap()"
      [handle]="handle()"
      [backdrop]="backdrop()"
      [keyboard]="keyboard()"
      [animation]="animation()"
      [beforeDismiss]="beforeDismiss()"
      (shown)="shown.emit()"
      (hidden)="hidden.emit()"
      (closed)="closed.emit($event)"
      (dismissed)="dismissed.emit($event)"
    >
      <ng-content />
    </dialog>
  `,
})
export class BsBottomSheetTag<R = any> implements BsActiveBottomSheet<R> {
  readonly open = model(false);
  readonly snap = input<BsBottomSheetSnap>();
  readonly handle = input<unknown>();
  readonly backdrop = input<BsDialogBehavior['backdrop']>();
  readonly keyboard = input<unknown>();
  readonly animation = input<unknown>();
  readonly beforeDismiss = input<BsBeforeDismiss>();
  readonly ariaLabel = input<string>(undefined, { alias: 'aria-label' });
  readonly ariaLabelledBy = input<string>(undefined, { alias: 'aria-labelledby' });
  readonly ariaDescribedBy = input<string>(undefined, { alias: 'aria-describedby' });

  readonly shown = output();
  readonly hidden = output();
  readonly closed = output<R>();
  readonly dismissed = output<unknown>();

  private readonly sheet = viewChild.required<BsBottomSheet<R>>(BsBottomSheet);

  close(value: R): void {
    this.sheet().close(value);
  }

  dismiss(reason?: unknown): Promise<void> {
    return this.sheet().dismiss(reason);
  }
}
