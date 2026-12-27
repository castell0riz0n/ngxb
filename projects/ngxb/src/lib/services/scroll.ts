import { computed, DestroyRef, inject, Service, signal } from '@angular/core';
import { ɵBsBrowser, ɵlockScroll } from '@whiteink/ngxb';

export interface BsScrollOptions {
  /** How much stays free above it, in pixels, such as for a header that stays. Default 0. */
  offset?: number;
  /** Default `'smooth'`, or at once for people who asked for less motion. */
  behavior?: ScrollBehavior;
  /** What scrolls, if it is not the page itself. */
  container?: HTMLElement;
}

/** Scrolls, and keeps the page from scrolling. */
@Service()
export class BsScrollService {
  private readonly browser = inject(ɵBsBrowser);
  private readonly locks = signal<readonly { key: string; end: () => void }[]>([]);
  readonly isLocked = computed(() => this.locks().length > 0);

  constructor() {
    inject(DestroyRef).onDestroy(() => this.locks().forEach(({ end }) => end()));
  }

  scrollToTop(behavior?: ScrollBehavior, container?: HTMLElement): void {
    this.scroll(0, behavior, container);
  }

  /** `target` is an element, or a selector. Gives `false` when there is none. */
  scrollToElement(
    target: string | Element,
    { offset = 0, behavior, container }: BsScrollOptions = {},
  ): boolean {
    const { window, document } = this.browser;
    const element = typeof target === 'string' ? document.querySelector(target) : target;
    if (!window || !element) return false;
    const { top } = element.getBoundingClientRect();
    const from = container
      ? container.scrollTop - container.getBoundingClientRect().top - container.clientTop
      : window.scrollY;
    this.scroll(top + from - offset, behavior, container);
    return true;
  }

  /**
   * Keeps the page from scrolling until each `lock` has had its `unlock`, as open dialogs do. The
   * space of the scrollbar is filled, so that nothing moves.
   */
  lock(key = ''): void {
    if (!this.browser.window) return;
    const end = ɵlockScroll(this.browser.document);
    this.locks.update((locks) => [...locks, { key, end }]);
  }

  /** Takes back one `lock` with the same key. */
  unlock(key = ''): void {
    const lock = this.locks().find((it) => it.key === key);
    if (!lock) return;
    lock.end();
    this.locks.update((locks) => locks.filter((it) => it !== lock));
  }

  private scroll(top: number, behavior?: ScrollBehavior, container?: HTMLElement): void {
    const { window } = this.browser;
    if (!window) return;
    const isCalm = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    (container ?? window).scrollTo({ top, behavior: behavior ?? (isCalm ? 'instant' : 'smooth') });
  }
}
