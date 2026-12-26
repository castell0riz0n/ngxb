import { Service, Signal, Type } from '@angular/core';
import { BsOpenOptions, ɵActiveTemplate, ɵDialogOpener, ɵDialogRef } from '@whiteink/ngxb';
import { BsActiveBottomSheet, BsBottomSheet, BsBottomSheetConfig } from './bottom-sheet';

export interface BsBottomSheetOptions<C = unknown> extends BsOpenOptions<C>, BsBottomSheetConfig {}

/** A sheet that the service opened. */
export type BsBottomSheetRef<C = unknown, R = unknown> = ɵDialogRef<C, R>;

/** Opens bottom sheets from code. */
@Service()
export class BsBottomSheetService extends ɵDialogOpener {
  protected readonly kind = { directive: BsBottomSheet, token: BsActiveBottomSheet };
  /** In the order they were opened. */
  readonly openSheets: Signal<readonly BsBottomSheetRef[]> = this.openRefs;

  /** Shows a component, or a template, in a new sheet. The `<dialog>` is the component's host. */
  open<C, R = unknown>(
    component: Type<C>,
    options?: BsBottomSheetOptions<C>,
  ): BsBottomSheetRef<C, R>;
  open<R = unknown>(
    template: ɵActiveTemplate<BsActiveBottomSheet<R>>,
    options?: BsBottomSheetOptions,
  ): BsBottomSheetRef<null, R>;
  open<C, R>(
    content: Type<C> | ɵActiveTemplate<BsActiveBottomSheet<R>>,
    options: BsBottomSheetOptions<C> = {},
  ): BsBottomSheetRef<C | null, R> {
    const { snap, handle } = options;
    const { sheetClass } = { ...this.settings(options).bottomSheet, ...options };
    return this.show<C, R>(content, options, { snap, handle }, sheetClass);
  }
}
