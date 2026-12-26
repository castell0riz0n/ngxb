import {
  afterRenderEffect,
  computed,
  Directive,
  inject,
  input,
  linkedSignal,
  untracked,
} from '@angular/core';
import {
  BsDialogBehavior,
  ɵaddHandle,
  ɵbuttonType,
  ɵDialogBase,
  ɵdragSheet,
  ɵinjectBsConfig,
  ɵinjectSheetStyles,
  ɵoptionalBoolean,
} from '@whiteink/ngxb';

/** As high as its contents, half of the window, or all of it. */
export type BsBottomSheetSnap = 'auto' | 'half' | 'full';

export interface BsBottomSheetConfig extends BsDialogBehavior {
  /** Default `'auto'`. */
  snap?: BsBottomSheetSnap;
  /** Shows the bar by which it is dragged. Default true. */
  handle?: boolean;
  /** Classes to add to the `<dialog>` of the service. */
  sheetClass?: string;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    bottomSheet?: BsBottomSheetConfig;
  }
}

/** The sheet around some content. Inject it to close the sheet from inside. */
export abstract class BsActiveBottomSheet<R = unknown> {
  abstract close(value: R): void;
  abstract dismiss(reason?: unknown): void;
}

/**
 * A sheet that comes up from the bottom of the window, on a native `<dialog>`.
 * A template cannot name the type of the value it closes with, hence `any`.
 */
@Directive({
  selector: 'dialog[bsBottomSheet]',
  exportAs: 'bsBottomSheet',
  providers: [{ provide: BsActiveBottomSheet, useExisting: BsBottomSheet }],
  host: {
    class: 'drawer drawer-bottom drawer-sheet',
    '[class.dialog-no-backdrop]': '!backdropMode()',
    '[class.drawer-instant]': '!isAnimated()',
    '[style.block-size]': 'height()',
    '[style.max-block-size]': 'isFull() ? "none" : "90dvh"',
    '[style.padding-block-start]': 'isFull() ? "env(safe-area-inset-top)" : null',
    '[style.--bs-drawer-transition-property]': '"transform, visibility, translate, block-size"',
  },
})
export class BsBottomSheet<R = any> extends ɵDialogBase<R> implements BsActiveBottomSheet<R> {
  /** `'half'` can be dragged up to the whole window, and back. */
  readonly snap = input<BsBottomSheetSnap>();
  readonly handle = input(undefined, { transform: ɵoptionalBoolean });

  protected readonly settings = ɵinjectBsConfig().bottomSheet ?? {};
  protected readonly staticClass = 'drawer-static';
  protected readonly isAnimated = computed(
    () => this.animation() ?? this.settings.animation ?? true,
  );
  private readonly start = computed(() => this.snap() ?? this.settings.snap ?? 'auto');
  /** Starts anew each time it opens. */
  protected readonly isFull = linkedSignal<unknown, boolean>({
    source: () => [this.open(), this.start()],
    computation: () => this.start() === 'full',
  });
  protected readonly height = computed(() => {
    if (this.isFull()) return '100dvh';
    return this.start() === 'half' ? '50dvh' : 'auto';
  });

  constructor() {
    super();
    ɵinjectSheetStyles();
    afterRenderEffect((onCleanup) => {
      if (!(this.handle() ?? this.settings.handle ?? true)) return;
      const handle = ɵaddHandle(this.element);
      const stop = untracked(() => this.drag(handle));
      onCleanup(() => {
        stop();
        handle.remove();
      });
    });
  }

  protected isModal(): boolean {
    return true;
  }

  protected locksScroll(): boolean {
    return true;
  }

  private drag(handle: HTMLElement): () => void {
    const { element } = this;
    const { style } = element;
    const innerHeight = () => element.ownerDocument.defaultView!.innerHeight;
    return ɵdragSheet(element, handle, {
      onMove: (distance) => {
        if (this.start() !== 'half') {
          style.translate = `0 ${Math.max(0, distance)}px`;
          return;
        }
        const half = innerHeight() / 2;
        const height = (this.isFull() ? 2 : 1) * half - distance;
        style.blockSize = `${Math.min(2 * half, Math.max(half, height))}px`;
        style.translate = `0 ${Math.max(0, half - height)}px`;
      },
      onEnd: (swipe, distance) => {
        const canShrink = this.start() === 'half' && this.isFull();
        // Past the half, by as much as it takes to dismiss one that is there.
        const isFar = distance > innerHeight() * (0.5 + 0.125);
        if (swipe === 'up' && this.start() === 'half') this.isFull.set(true);
        else if (swipe === 'down' && canShrink && !isFar) this.isFull.set(false);
        else if (swipe === 'down') this.dismissBySwipe();
        // Also when it stays the same, which Angular would not write again.
        style.blockSize = this.height();
      },
    });
  }
}

/** Closes the sheet around it with a value. */
@Directive({
  selector: '[bsBottomSheetClose]',
  host: { '(click)': 'sheet.close(value())' },
})
export class BsBottomSheetClose {
  readonly value = input<unknown>(undefined, { alias: 'bsBottomSheetClose' });
  protected readonly sheet = inject(BsActiveBottomSheet);
}

/** Dismisses the sheet around it, with a reason if you give one. */
@Directive({
  selector: '[bsBottomSheetDismiss]',
  host: { '[attr.type]': 'type', '(click)': 'sheet.dismiss(reason() || undefined)' },
})
export class BsBottomSheetDismiss {
  readonly reason = input<unknown>(undefined, { alias: 'bsBottomSheetDismiss' });
  protected readonly type = ɵbuttonType();
  protected readonly sheet = inject(BsActiveBottomSheet);
}
