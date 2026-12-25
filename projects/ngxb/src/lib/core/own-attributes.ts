import { afterRenderEffect, ElementRef, HostAttributeToken, inject } from '@angular/core';

/** The `type` of what is pressed. A button without one would submit a form around it. */
export function ɵbuttonType(): string | null {
  const own = inject(new HostAttributeToken('type'), { optional: true });
  const { tagName } = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  return own ?? (tagName === 'BUTTON' ? 'button' : null);
}

/**
 * Names the element, unless the app does. Not in `host`, which would win over an
 * `[attr.aria-label]` of the app.
 */
export function ɵdefaultLabel(label: () => string): void {
  const { nativeElement } = inject<ElementRef<HTMLElement>>(ElementRef);
  let written: string | null = null;
  afterRenderEffect(() => {
    const next = label();
    if (nativeElement.getAttribute('aria-label') !== written) return;
    nativeElement.setAttribute('aria-label', next);
    written = next;
  });
}
