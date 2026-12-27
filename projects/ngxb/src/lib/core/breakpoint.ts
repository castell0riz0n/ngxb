export type BsBreakpoint = 'sm' | 'md' | 'lg' | 'xl' | '2xl';

/** Bootstrap's own, for when its styles are not there yet. */
const WIDTHS = { sm: '576px', md: '768px', lg: '1024px', xl: '1280px', '2xl': '1536px' };

/** Where a breakpoint begins, such as `768px`. */
export function ɵbreakpointWidth(window: Window, breakpoint: BsBreakpoint): string {
  const root = window.getComputedStyle(window.document.documentElement);
  return root.getPropertyValue(`--bs-breakpoint-${breakpoint}`).trim() || WIDTHS[breakpoint];
}
