/** Less is a click. */
const THRESHOLD = 4;

export interface ɵDragHandlers {
  onMove: (event: PointerEvent) => void;
  /** Whether it was let go, and not given up with Escape or by the browser. */
  onEnd: (isDone: boolean, event?: PointerEvent) => void;
}

/**
 * Follows the pointer from a press on, wherever it goes. Returns the function that gives it up.
 * The click that comes after a drag is not heard by anybody.
 */
export function ɵtrackDrag(down: PointerEvent, { onMove, onEnd }: ɵDragHandlers): () => void {
  const document = (down.target as Element).ownerDocument;
  let isDragging = false;

  const move = (event: PointerEvent) => {
    if (event.pointerId !== down.pointerId) return;
    const way = Math.hypot(event.clientX - down.clientX, event.clientY - down.clientY);
    if (!isDragging && way < THRESHOLD) return;
    isDragging = true;
    event.preventDefault();
    onMove(event);
  };
  const up = (event: PointerEvent) => {
    if (event.pointerId !== down.pointerId) return;
    stop();
    if (!isDragging) return;
    // Giving up later, for one when the element is destroyed, must do nothing any more.
    isDragging = false;
    swallowClick(document);
    onEnd(event.type === 'pointerup', event);
  };
  const key = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || !isDragging) return;
    // It is for the drag only, not for a dialog around it.
    event.preventDefault();
    event.stopPropagation();
    cancel();
  };
  // Dragging would mark the text.
  const noSelection = (event: Event) => event.preventDefault();
  const stop = () => {
    document.removeEventListener('pointermove', move);
    document.removeEventListener('pointerup', up);
    document.removeEventListener('pointercancel', up);
    document.removeEventListener('keydown', key, true);
    document.removeEventListener('selectstart', noSelection);
  };
  const cancel = () => {
    stop();
    if (!isDragging) return;
    isDragging = false;
    swallowClick(document);
    onEnd(false);
  };
  document.addEventListener('pointermove', move);
  document.addEventListener('pointerup', up);
  document.addEventListener('pointercancel', up);
  document.addEventListener('keydown', key, true);
  document.addEventListener('selectstart', noSelection);
  return cancel;
}

/** Until the next press. */
function swallowClick(document: Document): void {
  const swallow = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
    stop();
  };
  const stop = () => {
    document.removeEventListener('click', swallow, true);
    document.removeEventListener('pointerdown', stop, true);
    document.removeEventListener('keydown', stop, true);
  };
  document.addEventListener('click', swallow, true);
  document.addEventListener('pointerdown', stop, true);
  document.addEventListener('keydown', stop, true);
}
