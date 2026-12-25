export type BsPlacement =
  'bottom-start' | 'bottom' | 'bottom-end' | 'top-start' | 'top' | 'top-end';

export interface ɵPositionInput {
  anchor: { x: number; y: number; width: number; height: number };
  popup: { width: number; height: number };
  viewport: { width: number; height: number };
  placement: BsPlacement;
  rtl: boolean;
}

export interface ɵPosition {
  x: number;
  y: number;
  side: 'top' | 'bottom';
  maxWidth: number;
  maxHeight: number;
}

const GAP = 4;
const PADDING = 8;

export function ɵcomputePosition(input: ɵPositionInput): ɵPosition {
  const { anchor, popup, viewport, placement, rtl } = input;
  const room = {
    top: Math.max(0, anchor.y - GAP - PADDING),
    bottom: Math.max(0, viewport.height - PADDING - (anchor.y + anchor.height + GAP)),
  };
  const wanted = placement.startsWith('top') ? 'top' : 'bottom';
  const other = wanted === 'top' ? 'bottom' : 'top';
  const side = popup.height > room[wanted] && room[other] > room[wanted] ? other : wanted;

  const maxWidth = viewport.width - 2 * PADDING;
  const maxHeight = room[side];
  const width = Math.min(popup.width, maxWidth);
  const height = Math.min(popup.height, maxHeight);

  const left = anchor.x;
  const right = anchor.x + anchor.width - width;
  let x = (left + right) / 2;
  if (placement.endsWith('-start')) x = rtl ? right : left;
  if (placement.endsWith('-end')) x = rtl ? left : right;

  return {
    x: Math.max(PADDING, Math.min(x, viewport.width - PADDING - width)),
    y: side === 'bottom' ? anchor.y + anchor.height + GAP : anchor.y - GAP - height,
    side,
    maxWidth,
    maxHeight,
  };
}

/** Places the popup now and whenever something moves. Returns the function that stops it. */
export function ɵtrackPosition(
  anchor: HTMLElement,
  popup: HTMLElement,
  placement: () => BsPlacement,
  onPlaced: (position: ɵPosition) => void,
): () => void {
  let frame = 0;

  const place = () => {
    frame = 0;
    const { style } = popup;
    style.position = 'fixed';
    style.overflow = 'auto';
    // The limits of the last run would hide the popup's natural size. Lifting them loses its scroll.
    const { scrollTop } = popup;
    style.maxInlineSize = style.maxBlockSize = 'none';
    const position = ɵcomputePosition({
      anchor: anchor.getBoundingClientRect(),
      popup: { width: popup.offsetWidth, height: popup.offsetHeight },
      viewport: {
        width: document.documentElement.clientWidth,
        height: document.documentElement.clientHeight,
      },
      placement: placement(),
      rtl: getComputedStyle(anchor).direction === 'rtl',
    });
    style.inset = `${position.y}px auto auto ${position.x}px`;
    style.maxInlineSize = `${position.maxWidth}px`;
    style.maxBlockSize = `${position.maxHeight}px`;
    popup.scrollTop = scrollTop;
    onPlaced(position);
  };
  const schedule = () => (frame ||= requestAnimationFrame(place));
  const onScroll = ({ target }: Event) => {
    if (!popup.contains(target as Node)) schedule();
  };

  const observer = new ResizeObserver(schedule);
  observer.observe(anchor);
  observer.observe(popup);
  window.addEventListener('scroll', onScroll, { capture: true, passive: true });
  window.addEventListener('resize', schedule);
  place();

  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    window.removeEventListener('scroll', onScroll, { capture: true });
    window.removeEventListener('resize', schedule);
  };
}
