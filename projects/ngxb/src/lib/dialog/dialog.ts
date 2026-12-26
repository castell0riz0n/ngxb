import { afterRenderEffect, computed, Directive, input, inject } from '@angular/core';
import {
  BsDialogBehavior,
  BsSheetOnMobile,
  ɵaddHandle,
  ɵbuttonType,
  ɵDialogBase,
  ɵdragSheet,
  ɵinjectBsConfig,
  ɵinjectSheetMode,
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
  /** A sheet at the bottom of a small window. `'auto'` does what `mobileSheet` says. Default false. */
  sheetOnMobile?: BsSheetOnMobile;
  /** Classes to add to the `<dialog>` of the service. */
  dialogClass?: string;
}

/** Classes for the parts of `BsDialogService.confirm`. */
export interface BsConfirmClasses {
  headerClass?: string;
  bodyClass?: string;
  footerClass?: string;
}

/** The buttons of `BsDialogService.confirm`. */
export interface BsDialogLabels {
  confirm: string;
  cancel: string;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    dialog?: BsDialogConfig & BsConfirmClasses & { labels?: Partial<BsDialogLabels> };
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
  /** A modal one only. Then `size` and `fullscreen` do nothing on a small window. */
  readonly sheetOnMobile = input<BsSheetOnMobile | undefined, unknown>(undefined, {
    transform: (value) => (value === 'auto' ? value : ɵoptionalBoolean(value)),
  });
  /** `false` leaves the rest of the page usable. */
  readonly modal = input(true, { transform: (value: unknown) => ɵoptionalBoolean(value) ?? true });

  protected readonly settings = ɵinjectBsConfig().dialog ?? {};
  protected readonly staticClass = 'dialog-static';
  private readonly isSmall = ɵinjectSheetMode(
    computed(() => this.sheetOnMobile() ?? this.settings.sheetOnMobile ?? false),
  );
  private readonly isSheet = computed(() => this.isSmall() && this.modal());

  protected readonly classes = computed(() => {
    const { settings } = this;
    const isSheet = this.isSheet();
    const size = this.size() ?? settings.size;
    const fullscreen = this.fullscreen() ?? settings.fullscreen;
    return [
      isSheet && 'bs-sheet',
      size && `dialog-${size}`,
      fullscreen &&
        !isSheet &&
        (fullscreen === true ? 'dialog-fullscreen' : `${fullscreen}-down:dialog-fullscreen`),
      (this.scrollable() ?? settings.scrollable) && 'dialog-scrollable',
      !this.backdropMode() && 'dialog-no-backdrop',
      !(this.animation() ?? settings.animation ?? true) && 'dialog-instant',
      !this.modal() && 'dialog-nonmodal',
    ]
      .filter(Boolean)
      .join(' ');
  });

  constructor() {
    super();
    afterRenderEffect((onCleanup) => {
      if (!this.isSheet()) return;
      const handle = ɵaddHandle(this.element);
      const stop = ɵdragSheet(this.element, handle, {
        onEnd: (swipe) => {
          if (swipe === 'down') this.dismissBySwipe();
        },
      });
      onCleanup(() => {
        stop();
        handle.remove();
      });
    });
  }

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
