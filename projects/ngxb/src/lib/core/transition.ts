/** Resolves once an element's own CSS transitions are over, at once when it has none. */
export async function ɵtransitionsEnd(element: Element): Promise<void> {
  const transitions = element
    .getAnimations()
    .filter((animation) => animation instanceof CSSTransition);
  if (!transitions.length) return;
  const ends = transitions.map(({ effect }) => Number(effect?.getComputedTiming().endTime ?? 0));
  await Promise.race([
    Promise.allSettled(transitions.map((transition) => transition.finished)),
    // They stand still while the page is hidden, but what waits for them must go on.
    new Promise((resolve) => setTimeout(resolve, Math.max(...ends) + 250)),
  ]);
}
