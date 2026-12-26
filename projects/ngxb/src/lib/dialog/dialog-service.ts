import { Service, Signal, Type } from '@angular/core';
import { BsOpenOptions, ɵActiveTemplate, ɵDialogOpener, ɵDialogRef } from '@whiteink/ngxb';
import { BsConfirmOptions, ConfirmDialog } from './confirm';
import { BsActiveDialog, BsDialog, BsDialogConfig } from './dialog';

export interface BsDialogOptions<C = unknown> extends BsOpenOptions<C>, BsDialogConfig {
  /** `false` leaves the rest of the page usable. Default true. */
  modal?: boolean;
  /** Classes to add to the `<dialog>`. */
  dialogClass?: string;
}

/** A dialog that the service opened. */
export type BsDialogRef<C = unknown, R = unknown> = ɵDialogRef<C, R>;

/** Opens dialogs from code. */
@Service()
export class BsDialogService extends ɵDialogOpener {
  protected readonly kind = { directive: BsDialog, token: BsActiveDialog };
  /** In the order they were opened. */
  readonly openDialogs: Signal<readonly BsDialogRef[]> = this.openRefs;

  /** Shows a component, or a template, in a new dialog. The `<dialog>` is the component's host. */
  open<C, R = unknown>(component: Type<C>, options?: BsDialogOptions<C>): BsDialogRef<C, R>;
  open<R = unknown>(
    template: ɵActiveTemplate<BsActiveDialog<R>>,
    options?: BsDialogOptions,
  ): BsDialogRef<null, R>;
  open<C, R>(
    content: Type<C> | ɵActiveTemplate<BsActiveDialog<R>>,
    options: BsDialogOptions<C> = {},
  ): BsDialogRef<C | null, R> {
    const { size, fullscreen, scrollable, sheetOnMobile, modal, dialogClass } = options;
    const inputs = { size, fullscreen, scrollable, sheetOnMobile, modal };
    return this.show<C, R>(content, options, inputs, dialogClass);
  }

  /** Asks a question. `true` for the confirm button, `false` for everything else. Never fails. */
  async confirm(options: BsConfirmOptions): Promise<boolean> {
    const { result } = this.open<ConfirmDialog, boolean>(ConfirmDialog, {
      inputs: { options },
      size: options.size,
    });
    const answer = await result;
    return answer.closed && answer.value;
  }
}
