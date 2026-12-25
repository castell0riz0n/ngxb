import { computed, Directive, input, inject } from '@angular/core';
import {
  BsDialogBehavior,
  ɵbuttonType,
  ɵDialogBase,
  ɵinjectBsConfig,
  ɵoptionalBoolean,
} from '@whiteink/ngxb';

export type BsDialogSize = 'sm' | 'lg' | 'xl' | '2xl';
/** `true`, or the width below which it fills the screen. */
export type BsDialogFullscreen = boolean | 'sm' | 'md' | 'lg' | 'xl' | '2xl';

export interface BsDialogConfig extends BsDialogBehavior {
  size?: BsDialogSize;
  fullscreen?: BsDialogFullscreen;
  /** The body scrolls, and the header and footer stay in view. */
  scrollable?: boolean;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    dialog?: BsDialogConfig;
  }
}

/** The dialog around some content. Inject it to close the dialog from inside. */
export abstract class BsActiveDialog<R = unknown> {
  abstract close(value: R): void;
  abstract dismiss(reason?: unknown): void;
}

const BREAKPOINTS = ['sm', 'md', 'lg', 'xl', '2xl'] as const;
const fullscreenAttribute = (value: unknown) =>
  BREAKPOINTS.find((breakpoint) => breakpoint === value) ?? ɵoptionalBoolean(value);

/**
 * A Bootstrap dialog, on a native `<dialog>`.
 * A template cannot name the type of the value it closes with, hence `any`.
 */
@Directive({
  selector: 'dialog[bsDialog]',
  exportAs: 'bsDialog',
  providers: [{ provide: BsActiveDialog, useExisting: BsDialog }],
  host: { class: 'dialog', '[class]': 'classes()' },
})
export class BsDialog<R = any> extends ɵDialogBase<R> implements BsActiveDialog<R> {
  readonly size = input<BsDialogSize>();
  readonly fullscreen = input(undefined, { transform: fullscreenAttribute });
  readonly scrollable = input(undefined, { transform: ɵoptionalBoolean });
  /** `false` leaves the rest of the page usable. */
  readonly modal = input(true, { transform: (value: unknown) => ɵoptionalBoolean(value) ?? true });

  protected readonly settings = ɵinjectBsConfig().dialog ?? {};
  protected readonly staticClass = 'dialog-static';

  protected readonly classes = computed(() => {
    const { settings } = this;
    const size = this.size() ?? settings.size;
    const fullscreen = this.fullscreen() ?? settings.fullscreen;
    return [
      size && `dialog-${size}`,
      fullscreen &&
        (fullscreen === true ? 'dialog-fullscreen' : `${fullscreen}-down:dialog-fullscreen`),
      (this.scrollable() ?? settings.scrollable) && 'dialog-scrollable',
      !this.backdropMode() && 'dialog-no-backdrop',
      !(this.animation() ?? settings.animation ?? true) && 'dialog-instant',
      !this.modal() && 'dialog-nonmodal',
    ]
      .filter(Boolean)
      .join(' ');
  });

  protected isModal(): boolean {
    return this.modal();
  }

  protected locksScroll(): boolean {
    return this.modal();
  }
}

/** Closes the dialog around it with a value. */
@Directive({
  selector: '[bsDialogClose]',
  host: { '(click)': 'dialog.close(value())' },
})
export class BsDialogClose {
  readonly value = input<unknown>(undefined, { alias: 'bsDialogClose' });
  protected readonly dialog = inject(BsActiveDialog);
}

/** Dismisses the dialog around it, with a reason if you give one. */
@Directive({
  selector: '[bsDialogDismiss]',
  host: { '[attr.type]': 'type', '(click)': 'dialog.dismiss(reason() || undefined)' },
})
export class BsDialogDismiss {
  readonly reason = input<unknown>(undefined, { alias: 'bsDialogDismiss' });
  protected readonly type = ɵbuttonType();
  protected readonly dialog = inject(BsActiveDialog);
}
