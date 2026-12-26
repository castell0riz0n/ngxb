import { ElementRef, inject, untracked } from '@angular/core';

/**
 * Lets no click through while something is so: none of the keyboard, of a link or of a form either.
 * Comes before all other listeners of the element. Call in an injection context.
 */
export function ɵblockClicks(isBlocked: () => boolean): void {
  inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.addEventListener(
    'click',
    (event) => {
      if (!untracked(isBlocked)) return;
      event.preventDefault();
      event.stopImmediatePropagation();
    },
    true,
  );
}
