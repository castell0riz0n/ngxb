import {
  afterNextRender,
  booleanAttribute,
  Component,
  computed,
  createComponent,
  DestroyRef,
  DOCUMENT,
  EnvironmentInjector,
  inject,
  Injector,
  Service,
  signal,
  Signal,
  ViewEncapsulation,
} from '@angular/core';
import { ɵinjectBsConfig } from '../config/config';
import { ɵlockScroll } from './scroll-lock';

export type BsBreakpoint = 'sm' | 'md' | 'lg' | 'xl' | '2xl';

export interface BsMobileSheetConfig {
  /** Whether menus, comboboxes and datepickers open as a sheet on small windows. Default false. */
  enabled?: boolean;
  /** The width below which a window is small. Default `'md'`. */
  breakpoint?: BsBreakpoint;
}

/** `'auto'` does what `mobileSheet.enabled` says. */
export type BsSheetOnMobile = boolean | 'auto';

/** The input `sheetOnMobile`. */
export const ɵsheetAttribute = (value: unknown): BsSheetOnMobile =>
  value == null || value === 'auto' ? 'auto' : booleanAttribute(value);

/** Bootstrap's own, for when its styles are not there yet. */
const WIDTHS = { sm: '576px', md: '768px', lg: '1024px', xl: '1280px', '2xl': '1536px' };
/** In pixels for each millisecond. */
const FAST = 0.5;

/** The styles are in the page for as long as this is, and only once something may be a sheet. */
@Component({
  selector: 'bs-sheet',
  template: '',
  encapsulation: ViewEncapsulation.None,
  styles: `
    .bs-sheet {
      position: fixed;
      inset-block: auto 0;
      inset-inline: 0;
      inline-size: auto !important;
      max-inline-size: none;
      max-block-size: 85dvh;
      padding-block-end: max(0.5rem, env(safe-area-inset-bottom)) !important;
      margin: 0;
      overflow-y: auto !important;
      overscroll-behavior: contain;
      border-end-start-radius: 0;
      border-end-end-radius: 0;
      border-inline-width: 0;
      border-block-end-width: 0;
      opacity: 1;
      transform: none;
      transition:
        translate 0.25s ease-out,
        display 0.25s allow-discrete;
    }
    .bs-sheet::backdrop {
      background-color: light-dark(rgb(0 0 0 / 50%), rgb(0 0 0 / 65%));
      transition: opacity 0.25s;
    }
    /* Whatever fades out cannot be used meanwhile. */
    .bs-sheet:is([inert], .hiding) {
      translate: 0 100%;
      &::backdrop {
        opacity: 0;
      }
    }
    /* A dialog hides itself at once without its own transition, which is not in use here. */
    .bs-sheet.hiding {
      visibility: visible;
    }
    .bs-sheet.dialog-static:not(.hiding) {
      transform: scale(1.02);
      transform-origin: bottom;
      transition: transform 0.25s;
    }
    /* Large enough for a finger. Not a smallest height: checks and icons keep to the first line. */
    .bs-sheet .menu-item {
      padding-block: calc((2.75rem - 1lh) / 2);
    }
    @starting-style {
      .bs-sheet {
        translate: 0 100%;
      }
      .bs-sheet::backdrop {
        opacity: 0;
      }
    }
    .bs-sheet-handle {
      position: sticky;
      inset-block-start: 0;
      z-index: 1;
      flex: none;
      block-size: 1.5rem;
      touch-action: none;
      cursor: grab;
      background-color: inherit;
    }
    /* Stays in view below the handle. */
    .bs-sheet > .bs-sheet-handle ~ .combobox-search {
      inset-block-start: 1.5rem;
    }
    .bs-sheet-handle::before {
      display: block;
      inline-size: 2.5rem;
      block-size: 0.25rem;
      margin: 0.625rem auto;
      content: '';
      background-color: var(--bs-fg-3);
      border-radius: 1rem;
    }
    @media (forced-colors: active) {
      .bs-sheet-handle::before {
        background-color: CanvasText;
      }
    }
    .bs-sheet > .popover-arrow {
      display: none;
    }
    @media (prefers-reduced-motion: reduce) {
      .bs-sheet,
      .bs-sheet::backdrop {
        transition: none;
      }
    }
  `,
})
class Styles {}

@Service()
class Sheets {
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly small = new Map<BsBreakpoint, Signal<boolean>>();

  constructor() {
    createComponent(Styles, { environmentInjector: inject(EnvironmentInjector) });
  }

  /** Not known before the first drawing, which has to be the same as on a server. */
  isSmaller(breakpoint: BsBreakpoint): Signal<boolean> {
    let isSmall = this.small.get(breakpoint);
    if (!isSmall) this.small.set(breakpoint, (isSmall = this.watch(breakpoint)));
    return isSmall;
  }

  private watch(breakpoint: BsBreakpoint): Signal<boolean> {
    const isSmall = signal(false);
    afterNextRender(
      () => {
        const window = this.document.defaultView!;
        const root = getComputedStyle(this.document.documentElement);
        const width = root.getPropertyValue(`--bs-breakpoint-${breakpoint}`).trim();
        // Simulated browsers have none.
        const query = window.matchMedia?.(`(width < ${width || WIDTHS[breakpoint]})`);
        if (!query) return;
        const read = () => isSmall.set(query.matches);
        read();
        query.addEventListener('change', read);
        this.destroyRef.onDestroy(() => query.removeEventListener('change', read));
      },
      { injector: this.injector },
    );
    return isSmall;
  }
}

/** Puts the styles into the page. Call in an injection context. */
export const ɵinjectSheetStyles = (): void => void inject(Sheets);

/** Whether something that opens now has to be a sheet. */
export function ɵinjectSheetMode(setting: Signal<BsSheetOnMobile>): Signal<boolean> {
  const { enabled = false, breakpoint = 'md' } = ɵinjectBsConfig().mobileSheet ?? {};
  const isSmall = inject(Sheets).isSmaller(breakpoint);
  return computed(() => {
    const value = setting();
    return (value === 'auto' ? enabled : value) && isSmall();
  });
}

export interface ɵDragOptions {
  /** The finger has let go. A swipe is a long way, or a fast one. Down is positive. */
  onEnd: (swipe: 'up' | 'down' | null, distance: number) => void;
  /** Follows the finger in place of the element. Negative is up. */
  onMove?: (distance: number) => void;
}

/** Lets a finger or the mouse pull a sheet down by its handle. Returns the function that ends it. */
export function ɵdragSheet(
  element: HTMLElement,
  handle: HTMLElement,
  { onEnd, onMove }: ɵDragOptions,
): () => void {
  let start: PointerEvent | null = null;
  let last: PointerEvent | null = null;
  let speed = 0;
  let height = 0;
  const distance = (event: PointerEvent) => event.clientY - start!.clientY;

  const onDown = (event: PointerEvent) => {
    if (start || event.button !== 0) return;
    start = last = event;
    speed = 0;
    height = element.offsetHeight;
    handle.setPointerCapture(event.pointerId);
    element.style.transition = 'none';
  };
  const onMoved = (event: PointerEvent) => {
    if (event.pointerId !== start?.pointerId) return;
    const time = event.timeStamp - last!.timeStamp;
    if (time > 0) speed = (event.clientY - last!.clientY) / time;
    last = event;
    if (onMove) onMove(distance(event));
    else element.style.translate = `0 ${Math.max(0, distance(event))}px`;
  };
  const onUp = (event: PointerEvent) => {
    if (event.pointerId !== start?.pointerId) return;
    const way = event.type === 'pointerup' ? distance(event) : 0;
    // A finger that rested before it let go was not fast.
    const isFast = speed * Math.sign(way) > FAST && event.timeStamp - last!.timeStamp < 100;
    start = null;
    element.style.transition = element.style.translate = '';
    const isSwipe = isFast || Math.abs(way) > height / 4;
    onEnd(isSwipe ? (way > 0 ? 'down' : 'up') : null, way);
  };
  const listeners = [
    ['pointerdown', onDown],
    ['pointermove', onMoved],
    ['pointerup', onUp],
    ['pointercancel', onUp],
  ] as const;
  for (const [type, listener] of listeners) handle.addEventListener(type, listener);
  return () => {
    for (const [type, listener] of listeners) handle.removeEventListener(type, listener);
    element.style.transition = element.style.translate = '';
  };
}

/** Puts the bar on top of a sheet by which it is dragged. */
export function ɵaddHandle(element: HTMLElement): HTMLElement {
  const handle = element.ownerDocument.createElement('div');
  handle.className = 'bs-sheet-handle';
  // Escape and a press outside do the same for those who cannot drag.
  handle.ariaHidden = 'true';
  element.prepend(handle);
  return handle;
}

/** Android's way to ask for "back". TypeScript does not know it yet. */
interface CloseWatcher extends EventTarget {
  destroy(): void;
}

export interface ɵSheetOptions {
  /** Back, or a swipe. */
  onDismiss: () => void;
  onPressOutside: () => void;
}

/**
 * Turns a popup, `popover="manual"`, into a sheet at the bottom of the window. Returns the function
 * that lets the page be used again. It stays a sheet, so that it can leave as one, until
 * `ɵclearSheet`.
 */
export function ɵopenSheet(element: HTMLElement, options: ɵSheetOptions): () => void {
  const document = element.ownerDocument;
  const window = document.defaultView! as Window & { CloseWatcher?: new () => CloseWatcher };
  const { style } = element;
  element.classList.add('bs-sheet');
  // Left over from when it was beside something.
  style.position = style.inset = style.overflow = '';
  style.maxInlineSize = style.maxBlockSize = '';
  const handle = ɵaddHandle(element);
  if (!element.matches(':popover-open')) element.showPopover();

  const stops = [
    ɵlockScroll(document),
    ɵdragSheet(element, handle, {
      onEnd: (swipe) => {
        if (swipe === 'down') options.onDismiss();
      },
    }),
  ];
  const listen = (target: EventTarget, type: string, listener: (event: Event) => void) => {
    target.addEventListener(type, listener, true);
    stops.push(() => target.removeEventListener(type, listener, true));
  };

  // Nothing behind the backdrop may be pressed, and the browser lets presses through it.
  let isPressed = false;
  const block = (event: Event) => {
    const target = event.target as Element;
    if (element.contains(target)) return;
    const modal = target.closest('dialog:modal');
    if (modal && !modal.contains(element)) return;
    // Of the press that opened it, which began before, or of Enter on what it belongs to.
    if (event.type === 'click' && !isPressed) return;
    isPressed = event.type === 'mousedown';
    event.preventDefault();
    event.stopPropagation();
    if (!isPressed) options.onPressOutside();
  };
  listen(document, 'mousedown', block);
  listen(document, 'click', block);

  // Keyboards on the screen cover the page without making it smaller.
  const viewport = window.visualViewport;
  if (viewport) {
    const fit = () => {
      const covered = window.innerHeight - viewport.offsetTop - viewport.height;
      style.insetBlockEnd = `${Math.max(0, covered)}px`;
      style.maxBlockSize = `${viewport.height * 0.85}px`;
    };
    fit();
    listen(viewport, 'resize', fit);
    listen(viewport, 'scroll', fit);
  }
  if (window.CloseWatcher) {
    const watcher = new window.CloseWatcher();
    watcher.addEventListener('close', () => options.onDismiss());
    stops.push(() => watcher.destroy());
  }
  return () => stops.forEach((stop) => stop());
}

/** Makes something that was a sheet the last time an ordinary popup again. */
export function ɵclearSheet(element: HTMLElement): void {
  if (!element.classList.contains('bs-sheet')) return;
  element.classList.remove('bs-sheet');
  element.querySelector(':scope > .bs-sheet-handle')?.remove();
  element.style.insetBlockEnd = element.style.maxBlockSize = '';
}
