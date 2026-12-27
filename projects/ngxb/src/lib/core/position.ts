type Side = 'top' | 'bottom' | 'left' | 'right';

/** `start` and `end` follow the direction of the text. */
export type BsPlacement = `${'bottom' | 'top' | 'start' | 'end'}${'' | '-start' | '-end'}`;

export interface ɵPositionInput {
  anchor: { x: number; y: number; width: number; height: number };
  popup: { width: number; height: number };
  viewport: { width: number; height: number };
  placement: BsPlacement;
  rtl: boolean;
  /** Between the anchor and the popup. */
  gap?: number;
}

export interface ɵPosition {
  x: number;
  y: number;
  side: Side;
  /** The side, with `-start` for the left or the top. Bootstrap's CSS reads it. */
  placement: string;
  /** The middle of the anchor along that side, from the left or the top of the popup. */
  center: number;
  maxWidth: number;
  maxHeight: number;
}

const GAP = 4;
const PADDING = 8;
const OPPOSITE = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' } as const;

export function ɵcomputePosition(input: ɵPositionInput): ɵPosition {
  const { anchor, popup, viewport, placement, rtl } = input;
  /** Where the mouse is, and not an element. */
  const isPoint = !anchor.width && !anchor.height;
  const gap = isPoint ? 0 : (input.gap ?? GAP);
  const [wanted, align] = placement.split('-') as ['bottom' | 'top' | 'start' | 'end', string?];
  const room = {
    top: Math.max(0, anchor.y - gap - PADDING),
    bottom: Math.max(0, viewport.height - PADDING - (anchor.y + anchor.height + gap)),
    left: Math.max(0, anchor.x - gap - PADDING),
    right: Math.max(0, viewport.width - PADDING - (anchor.x + anchor.width + gap)),
  };
  const isBeside = (side: Side) => side === 'left' || side === 'right';
  const fits = (side: Side) => room[side] >= (isBeside(side) ? popup.width : popup.height);
  /** The side itself, or the opposite one when that is better. */
  const best = (side: Side): Side =>
    !fits(side) && room[OPPOSITE[side]] > room[side] ? OPPOSITE[side] : side;

  let side: Side;
  if (wanted === 'top' || wanted === 'bottom') {
    side = best(wanted);
  } else {
    side = best((wanted === 'start') === rtl ? 'right' : 'left');
    if (!fits(side)) side = best('bottom');
  }
  const beside = isBeside(side);

  const maxWidth = beside ? room[side] : viewport.width - 2 * PADDING;
  const maxHeight = beside ? viewport.height - 2 * PADDING : room[side];
  const width = Math.min(popup.width, maxWidth);
  const height = Math.min(popup.height, maxHeight);

  /** Whether the edges on the left, or at the top, are in line. The other ones if false. */
  const atStart = align && (align === 'start') === (beside || !rtl);
  const along = (start: number, size: number, own: number, limit: number) => {
    const free = size - own;
    let wish = start + (align ? (atStart ? 0 : free) : free / 2);
    // To the other side of the point, so that the popup does not lie under the mouse.
    if (isPoint && align) {
      const isInside = (at: number) => at >= PADDING && at + own <= limit - PADDING;
      const other = start + (atStart ? free : 0);
      if (!isInside(wish) && isInside(other)) wish = other;
    }
    return Math.max(PADDING, Math.min(wish, limit - PADDING - own));
  };
  const x = beside
    ? side === 'right'
      ? anchor.x + anchor.width + gap
      : anchor.x - gap - width
    : along(anchor.x, anchor.width, width, viewport.width);
  const y = beside
    ? along(anchor.y, anchor.height, height, viewport.height)
    : side === 'bottom'
      ? anchor.y + anchor.height + gap
      : anchor.y - gap - height;
  return {
    x,
    y,
    side,
    center: beside ? anchor.y + anchor.height / 2 - y : anchor.x + anchor.width / 2 - x,
    placement: align ? `${side}-${atStart ? 'start' : 'end'}` : side,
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
  gap?: number,
): () => void {
  let frame = 0;
  const { overflow } = popup.style;

  const place = () => {
    frame = 0;
    const { style } = popup;
    style.position = 'fixed';
    style.overflow = overflow;
    // The limits of the last run would hide the popup's natural size. Lifting them loses its scroll.
    const { scrollTop } = popup;
    style.maxInlineSize = style.maxBlockSize = '';
    const size = { width: popup.offsetWidth, height: popup.offsetHeight };
    const position = ɵcomputePosition({
      anchor: anchor.getBoundingClientRect(),
      popup: size,
      viewport: {
        width: document.documentElement.clientWidth,
        height: document.documentElement.clientHeight,
      },
      placement: placement(),
      rtl: getComputedStyle(anchor).direction === 'rtl',
      gap,
    });
    style.inset = `${position.y}px auto auto ${position.x}px`;
    // Only when needed, so that smaller limits in a stylesheet still count.
    const isWide = size.width > position.maxWidth;
    const isHigh = size.height > position.maxHeight;
    if (isWide) style.maxInlineSize = `${position.maxWidth}px`;
    if (isHigh) style.maxBlockSize = `${position.maxHeight}px`;
    if (isWide || isHigh) style.overflow = 'auto';
    popup.scrollTop = scrollTop;
    onPlaced(position);
  };
  const schedule = () => (frame ||= requestAnimationFrame(place));
  const onScroll = ({ target }: Event) => {
    if (!popup.contains(target as Node)) schedule();
  };
  /** A submenu can open while the menu around it still grows. */
  const onTransitionEnd = ({ target }: Event) => {
    if ((target as Node).contains(anchor)) schedule();
  };

  const observer = new ResizeObserver(schedule);
  observer.observe(anchor);
  observer.observe(popup);
  window.addEventListener('scroll', onScroll, { capture: true, passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('transitionend', onTransitionEnd);
  place();

  return () => {
    cancelAnimationFrame(frame);
    observer.disconnect();
    window.removeEventListener('scroll', onScroll, { capture: true });
    window.removeEventListener('resize', schedule);
    window.removeEventListener('transitionend', onTransitionEnd);
  };
}
