import { BsOverlayStackService } from './overlay-stack';
import { BsPlacement, ɵPosition, ɵtrackPosition } from './position';

export interface ɵPopupOptions {
  anchor: HTMLElement;
  /** Must have `popover="manual"`. */
  element: HTMLElement;
  stack: BsOverlayStackService;
  placement: () => BsPlacement;
  gap?: number;
  onPlaced?: (position: ɵPosition) => void;
  onEscape: () => void;
  /** The mouse or a finger went down outside the popup. */
  onPressOutside?: (event: PointerEvent) => void;
}

/**
 * Shows an element beside another one, over everything else. Returns the function that stops all
 * that goes on meanwhile. The element then stays visible, so that it can fade out.
 */
export function ɵopenPopup(options: ɵPopupOptions): () => void {
  const { anchor, element, stack, placement, gap, onEscape, onPressOutside } = options;
  const document = element.ownerDocument;
  const onPress = (event: PointerEvent) => {
    if (!element.contains(event.target as Node)) onPressOutside?.(event);
  };
  document.addEventListener('pointerdown', onPress);
  const stops = [
    () => document.removeEventListener('pointerdown', onPress),
    stack.add({ element, dismiss: onEscape }),
  ];
  // Bootstrap puts some in the flow of the page on small windows, where nothing can cover them.
  if (getComputedStyle(element).position !== 'static') {
    if (!element.matches(':popover-open')) element.showPopover();
    stops.push(ɵtrackPosition(anchor, element, placement, options.onPlaced ?? (() => {}), gap));
  }
  return () => stops.forEach((stop) => stop());
}
