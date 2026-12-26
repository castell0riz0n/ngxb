import { afterNextRender, DestroyRef, DOCUMENT, ElementRef, inject } from '@angular/core';

/**
 * Says something to screen readers from a place beside the element, since what changes inside of a
 * button is not read. An `alert` is read at once. Returns the function that says it. Call in an
 * injection context.
 */
export function ɵinjectStatus(role: 'status' | 'alert' = 'status'): (text: string) => void {
  const document = inject(DOCUMENT);
  const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** Has to be there before it says something. */
  let status: HTMLElement | undefined;
  afterNextRender(() => {
    status = document.createElement('span');
    status.className = 'visually-hidden';
    status.setAttribute('role', role);
    // As `absolute`, it would stick out of a box that scrolls.
    status.style.setProperty('position', 'fixed', 'important');
    // In a group, Bootstrap would no longer round the last button.
    const place = element.closest('.input-group, .btn-group') ?? element;
    place.after(status);
  });
  inject(DestroyRef).onDestroy(() => status?.remove());
  return (text) => {
    if (status) status.textContent = text;
  };
}
