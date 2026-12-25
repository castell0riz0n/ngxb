/** Resolves once an element's own CSS transitions are over, at once when it has none. */
export async function ɵtransitionsEnd(element: Element): Promise<void> {
  // Simulated browsers, which many apps test with, have no animations.
  const transitions = (element.getAnimations?.() ?? []).filter(
    (animation) => animation instanceof CSSTransition,
  );
  if (!transitions.length) return;
  const ends = transitions.map(({ effect }) => Number(effect?.getComputedTiming().endTime ?? 0));
  await Promise.race([
    Promise.allSettled(transitions.map((transition) => transition.finished)),
    // They stand still while the page is hidden, but what waits for them must go on.
    new Promise((resolve) => setTimeout(resolve, Math.max(...ends) + 250)),
  ]);
}

/**
 * Keeps an element drawn while it fades out, which Firefox and Safari do not always do. Returns
 * the function that ends it.
 */
export function ɵholdDisplay(element: HTMLElement): () => void {
  const { style } = element;
  style.display = getComputedStyle(element).display;
  return () => {
    // Bootstrap also fades `display`, which would keep it drawn for as long again.
    style.transition = 'none';
    style.display = '';
    element.getBoundingClientRect();
    style.transition = '';
  };
}
