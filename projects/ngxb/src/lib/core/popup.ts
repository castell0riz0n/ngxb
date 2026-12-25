import { BsOverlayStackService } from './overlay-stack';
import { BsPlacement, ɵPosition, ɵtrackPosition } from './position';
import { ɵclearSheet, ɵopenSheet } from './sheet';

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
  onPressOutside?: (event: Pick<Event, 'target'>) => void;
  /** At the bottom of the window, whatever the placement. */
  isSheet?: boolean;
}

/**
 * Shows an element beside another one, over everything else. Returns the function that stops all
 * that goes on meanwhile. The element then stays visible, so that it can fade out.
 */
export function ɵopenPopup(options: ɵPopupOptions): () => void {
  const { anchor, element, stack, placement, gap, onEscape, onPressOutside } = options;
  const document = element.ownerDocument;
  ɵclearSheet(element);
  // Bootstrap puts some in the flow of the page on small windows, where nothing can cover them.
  const isInFlow = getComputedStyle(element).position === 'static';
  if (options.isSheet && !isInFlow) {
    const leaveStack = stack.add({ element, dismiss: onEscape });
    const closeSheet = ɵopenSheet(element, {
      onDismiss: onEscape,
      // Even a press on what it belongs to, which is behind the backdrop.
      onPressOutside: () => onPressOutside?.({ target: document }),
    });
    return () => {
      leaveStack();
      closeSheet();
    };
  }
  const onPress = (event: PointerEvent) => {
    if (!element.contains(event.target as Node)) onPressOutside?.(event);
  };
  document.addEventListener('pointerdown', onPress);
  const stops = [
    () => document.removeEventListener('pointerdown', onPress),
    stack.add({ element, dismiss: onEscape }),
  ];
  if (!isInFlow) {
    if (!element.matches(':popover-open')) element.showPopover();
    stops.push(ɵtrackPosition(anchor, element, placement, options.onPlaced ?? (() => {}), gap));
  }
  return () => stops.forEach((stop) => stop());
}
