/** How near the pointer is to the end of what scrolls before it scrolls, in pixels. */
const EDGE = 48;

export interface ɵEdgeScroll {
  /** How far it has scrolled since the start. */
  by: () => number;
  /** Call with the place of the pointer in the window, along the way that it scrolls. */
  follow: (position: number) => void;
  stop: () => void;
}

/** Scrolls while something is held near an edge of what scrolls around the element. */
export function ɵedgeScroll(element: Element, onScroll: () => void, isAcross = false): ɵEdgeScroll {
  const document = element.ownerDocument;
  const box = scrollBox(element, isAcross);
  const scrolled = () => (isAcross ? box.scrollLeft : box.scrollTop);
  const first = scrolled();
  let position = 0;
  let frame = 0;

  const scroll = () => {
    frame = 0;
    const { left, right, top, bottom } =
      box === document.scrollingElement
        ? { left: 0, top: 0, right: innerWidth, bottom: innerHeight }
        : box.getBoundingClientRect();
    const [start, end] = isAcross ? [left, right] : [top, bottom];
    const speed = Math.min(0, position - start - EDGE) / 4 + Math.max(0, position - end + EDGE) / 4;
    const before = scrolled();
    if (speed) box.scrollBy(isAcross ? speed : 0, isAcross ? 0 : speed);
    if (scrolled() === before) return;
    onScroll();
    frame = requestAnimationFrame(scroll);
  };

  return {
    by: () => scrolled() - first,
    follow: (now) => {
      position = now;
      frame ||= requestAnimationFrame(scroll);
    },
    stop: () => cancelAnimationFrame(frame),
  };
}

/** The nearest part of the page that scrolls that way. */
function scrollBox(element: Element, isAcross: boolean): Element {
  for (let box: Element | null = element; box; box = box.parentElement) {
    const style = getComputedStyle(box);
    const canScroll = isAcross
      ? box.scrollWidth > box.clientWidth
      : box.scrollHeight > box.clientHeight;
    if (canScroll && /auto|scroll/.test(isAcross ? style.overflowX : style.overflowY)) return box;
  }
  const { scrollingElement, documentElement } = element.ownerDocument;
  return scrollingElement ?? documentElement;
}
