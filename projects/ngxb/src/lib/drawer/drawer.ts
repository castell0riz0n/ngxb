import {
  afterNextRender,
  computed,
  DestroyRef,
  Directive,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';
import {
  BsDialogBehavior,
  ɵbuttonType,
  ɵDialogBase,
  ɵinjectBsConfig,
  ɵoptionalBoolean,
} from '@whiteink/ngxb';

export type BsDrawerPlacement = 'start' | 'end' | 'top' | 'bottom';
export type BsDrawerBreakpoint = 'sm' | 'md' | 'lg' | 'xl' | '2xl';

export interface BsDrawerConfig extends BsDialogBehavior {
  /** Default `'start'`. */
  placement?: BsDrawerPlacement;
  /** The page behind it scrolls. Without a backdrop, it can also be used. Default false. */
  scroll?: boolean;
  /** Classes to add to the `<dialog>` of the service. */
  drawerClass?: string;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    drawer?: BsDrawerConfig;
  }
}

/** The drawer around some content. Inject it to close the drawer from inside. */
export abstract class BsActiveDrawer<R = unknown> {
  abstract close(value: R): void;
  abstract dismiss(reason?: unknown): void;
}

/** What makes the element a dialog. Wrong for one that is a part of the page. */
const SEMANTICS = ['role', 'aria-label', 'aria-labelledby', 'aria-describedby', 'aria-modal'];
const SWIPE_LENGTH = 40;

/**
 * A Bootstrap drawer, on a native `<dialog>`.
 * A template cannot name the type of the value it closes with, hence `any`.
 */
@Directive({
  selector: 'dialog[bsDrawer]',
  exportAs: 'bsDrawer',
  providers: [{ provide: BsActiveDrawer, useExisting: BsDrawer }],
  host: {
    '[class]': 'classes()',
    '(pointerdown)': 'onSwipeStart($event)',
    '(pointerup)': 'onSwipeEnd($event)',
  },
})
export class BsDrawer<R = any> extends ɵDialogBase<R> implements BsActiveDrawer<R> {
  readonly placement = input<BsDrawerPlacement>();
  /** Only a drawer below this width. Above it, its contents are a part of the page. */
  readonly responsive = input<BsDrawerBreakpoint>();
  readonly scroll = input(undefined, { transform: ɵoptionalBoolean });

  private readonly inline = signal(false);
  /** Whether its contents are now a part of the page. */
  readonly isInline = this.inline.asReadonly();

  protected readonly settings = ɵinjectBsConfig().drawer ?? {};
  protected readonly staticClass = 'drawer-static';
  private readonly side = computed(() => this.placement() ?? this.settings.placement ?? 'start');
  private swipeStart: PointerEvent | null = null;

  protected readonly classes = computed(() => {
    const responsive = this.responsive();
    return [
      responsive ? `${responsive}:drawer` : 'drawer',
      `drawer-${this.side()}`,
      this.hasBackdrop() || 'dialog-no-backdrop',
      (this.animation() ?? this.settings.animation ?? true) || 'drawer-instant',
    ]
      .filter((name) => name !== true)
      .join(' ');
  });

  constructor() {
    super();
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      // Not in a simulated browser, such as the one of unit tests.
      if (typeof ResizeObserver === 'undefined') return;
      // The width of the window decides, or that of a navbar. Either way its own size changes.
      const observer = new ResizeObserver(() => this.inline.set(!this.canShow()));
      observer.observe(this.element);
      destroyRef.onDestroy(() => observer.disconnect());
    });
    effect((onCleanup) => {
      if (!this.inline()) return;
      untracked(() => this.open.set(false));
      const attributes = SEMANTICS.map((name) => [name, this.element.getAttribute(name)] as const);
      for (const [name] of attributes) this.element.removeAttribute(name);
      this.element.role = 'presentation';
      onCleanup(() => {
        this.element.removeAttribute('role');
        for (const [name, value] of attributes) {
          // The app may have written a new one meanwhile.
          if (value !== null && !this.element.hasAttribute(name))
            this.element.setAttribute(name, value);
        }
      });
    });
  }

  protected isModal(): boolean {
    return this.hasBackdrop() || !this.scrolls();
  }

  protected locksScroll(): boolean {
    return !this.scrolls();
  }

  /** Bootstrap fixes a drawer to the window, unless it is a part of the page. */
  protected override canShow(): boolean {
    return getComputedStyle(this.element).position === 'fixed';
  }

  protected onSwipeStart(event: PointerEvent): void {
    const header = this.element.querySelector('.drawer-header') ?? this.element;
    const starts = event.pointerType !== 'mouse' && header.contains(event.target as Node);
    this.swipeStart = starts ? event : null;
  }

  protected onSwipeEnd(event: PointerEvent): void {
    const start = this.swipeStart;
    this.swipeStart = null;
    if (start?.pointerId !== event.pointerId) return;
    const x = event.clientX - start.clientX;
    const y = event.clientY - start.clientY;
    const isSideways = Math.abs(x) > Math.abs(y);
    const outward = this.element.matches(':dir(rtl)') ? -1 : 1;
    const length = {
      start: isSideways ? -x * outward : 0,
      end: isSideways ? x * outward : 0,
      top: isSideways ? 0 : -y,
      bottom: isSideways ? 0 : y,
    }[this.side()];
    if (length > SWIPE_LENGTH) this.dismissBySwipe();
  }

  private hasBackdrop(): boolean {
    return this.backdropMode() !== false;
  }

  private scrolls(): boolean {
    return this.scroll() ?? this.settings.scroll ?? false;
  }
}

/** Closes the drawer around it with a value. */
@Directive({
  selector: '[bsDrawerClose]',
  host: { '(click)': 'drawer.close(value())' },
})
export class BsDrawerClose {
  readonly value = input<unknown>(undefined, { alias: 'bsDrawerClose' });
  protected readonly drawer = inject(BsActiveDrawer);
}

/** Dismisses the drawer around it, with a reason if you give one. */
@Directive({
  selector: '[bsDrawerDismiss]',
  host: { '[attr.type]': 'type', '(click)': 'drawer.dismiss(reason() || undefined)' },
})
export class BsDrawerDismiss {
  readonly reason = input<unknown>(undefined, { alias: 'bsDrawerDismiss' });
  protected readonly type = ɵbuttonType();
  protected readonly drawer = inject(BsActiveDrawer);
}
