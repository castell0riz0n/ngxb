const FIXED = '.fixed-top, .fixed-bottom, .is-fixed';

let owners = 0;
let restore = () => {};

/**
 * Keeps the page from scrolling until every owner has called the function it got. Fills the space
 * of the scrollbar, so nothing moves. After Bootstrap's `util/scroll-lock.ts`.
 */
export function ɵlockScroll(document: Document): () => void {
  if (owners++ === 0) restore = lock(document);
  let isLocked = true;
  return () => {
    if (!isLocked) return;
    isLocked = false;
    if (--owners === 0) restore();
  };
}

function lock(document: Document): () => void {
  const root = document.documentElement;
  const wasLocked = root.classList.contains('dialog-open');
  const left = () => root.getBoundingClientRect().left;
  const [width, start] = [root.offsetWidth, left()];
  const fixed = [...document.querySelectorAll<HTMLElement>(FIXED)]
    .filter(
      (element) =>
        !element.closest('dialog') &&
        getComputedStyle(element).position === 'fixed' &&
        element.clientWidth >= root.clientWidth,
    )
    .map((element) => ({ element, width: element.offsetWidth }));

  root.classList.add('dialog-open');
  // Physical, because the scrollbar of a right-to-left page may be on either side.
  const side = start > left() ? 'left' : 'right';
  const gaps = [
    { element: root, property: `padding-${side}`, gap: root.offsetWidth - width },
    ...fixed.map(({ element, width }) => ({
      element,
      property: `margin-${side}`,
      gap: element.offsetWidth - width,
    })),
  ].filter(({ gap }) => gap > 0);

  const undo = gaps.map(({ element, property, gap }) => {
    const { style } = element;
    const old = [style.getPropertyValue(property), style.getPropertyPriority(property)] as const;
    const current = parseFloat(getComputedStyle(element).getPropertyValue(property)) || 0;
    style.setProperty(property, `${current + gap}px`, 'important');
    return () => style.setProperty(property, ...old);
  });
  return () => {
    undo.forEach((step) => step());
    if (!wasLocked) root.classList.remove('dialog-open');
  };
}
