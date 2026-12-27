import type { BsOverlayStackService } from './overlay-stack';
import { ɵlockScroll } from './scroll-lock';

/**
 * Lets an element fill the window, above everything else, until the function that it gives back is
 * called. Not the fullscreen of the browser: an iPhone has that only for videos. The rest of the
 * page cannot be used meanwhile. The element needs styles for `[popover]`.
 */
export function ɵmaximize(
  element: HTMLElement,
  stack: BsOverlayStackService,
  dismiss: () => void,
): () => void {
  const document = element.ownerDocument;
  const others: HTMLElement[] = [];
  const end = element.closest('dialog') ?? document.body;
  for (let inner = element; inner !== end && inner.parentElement; inner = inner.parentElement) {
    for (const other of inner.parentElement.children as HTMLCollectionOf<HTMLElement>) {
      // What screen readers are told stands beside the element.
      if (other === inner || other.inert || other.matches('[role="status"], [role="alert"]'))
        continue;
      others.push(other);
    }
  }
  const keepFocus = (move: () => void) => {
    const focused = document.activeElement as HTMLElement | null;
    move();
    if (focused && element.contains(focused)) focused.focus({ preventScroll: true });
  };
  const stops = [ɵlockScroll(document), stack.add({ element, dismiss })];
  for (const other of others) other.inert = true;
  keepFocus(() => {
    element.popover = 'manual';
    element.showPopover();
  });
  return () => {
    for (const other of others) other.inert = false;
    stops.forEach((stop) => stop());
    keepFocus(() => element.removeAttribute('popover'));
  };
}
