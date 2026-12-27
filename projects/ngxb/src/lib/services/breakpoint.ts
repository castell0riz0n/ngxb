import { computed, inject, Service, Signal } from '@angular/core';
import { BsBreakpoint, ɵBsBrowser, ɵbreakpointWidth, ɵlisten } from '@whiteink/ngxb';

const BREAKPOINTS: readonly BsBreakpoint[] = ['sm', 'md', 'lg', 'xl', '2xl'];

/**
 * How large the window is, and what people prefer, as signals. A server knows none of it: there,
 * the window is the smallest. What CSS can do alone is better done with CSS.
 */
@Service()
export class BsBreakpointService {
  private readonly browser = inject(ɵBsBrowser);
  private readonly queries = new Map<string, Signal<boolean>>();

  /** Whether the window is at least so wide, such as `up.md()`. The widths are Bootstrap’s. */
  readonly up = Object.fromEntries(
    BREAKPOINTS.map((name) => {
      const { window } = this.browser;
      const width = window ? ɵbreakpointWidth(window, name) : '';
      return [name, this.matches(`(width >= ${width})`)];
    }),
  ) as Readonly<Record<BsBreakpoint, Signal<boolean>>>;
  readonly currentBreakpoint: Signal<'xs' | BsBreakpoint> = computed(
    () => BREAKPOINTS.filter((name) => this.up[name]()).at(-1) ?? 'xs',
  );
  /** Below `md`. */
  readonly isMobile = computed(() => !this.up.md());
  /** From `md` to below `lg`. */
  readonly isTablet = computed(() => this.up.md() && !this.up.lg());
  /** From `lg` on. */
  readonly isDesktop = computed(() => this.up.lg());

  readonly prefersReducedMotion = this.matches('(prefers-reduced-motion: reduce)');
  private readonly prefersDark = this.matches('(prefers-color-scheme: dark)');
  readonly prefersColorScheme = computed(() => (this.prefersDark() ? 'dark' : 'light'));

  /** Without the scrollbar, in pixels. */
  readonly viewportSize = this.browser.watch(
    { width: 0, height: 0 },
    ({ document: { documentElement: root } }) => ({
      width: root.clientWidth,
      height: root.clientHeight,
    }),
    (update, window) => ɵlisten(window, ['resize'], update),
    (a, b) => a.width === b.width && a.height === b.height,
  );
  /** Of the page itself. From right to left, `x` is negative. */
  readonly scrollPosition = this.browser.watch(
    { x: 0, y: 0 },
    ({ scrollX, scrollY }) => ({ x: scrollX, y: scrollY }),
    (update, window) => ɵlisten(window, ['scroll'], update, { passive: true }),
    (a, b) => a.x === b.x && a.y === b.y,
  );

  /** Any media query, such as `(orientation: portrait)`. */
  matches(query: string): Signal<boolean> {
    let found = this.queries.get(query);
    if (!found) {
      // Simulated browsers have none.
      const list = this.browser.window?.matchMedia?.(query);
      found = this.browser.watch(
        false,
        () => !!list?.matches,
        (update) => (list ? ɵlisten(list, ['change'], update) : undefined),
      );
      this.queries.set(query, found);
    }
    return found;
  }
}
