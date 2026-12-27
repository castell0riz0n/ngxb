import { afterRenderEffect, Directive, ElementRef, inject, input, output } from '@angular/core';
import { BsOverlayStackService, BsPlacement, ɵopenPopup } from '@whiteink/ngxb';

/** Something small beside the selection, over everything else. */
@Directive({ selector: '[bsFloat]', host: { popover: 'manual', class: 'popover' } })
export class Float {
  /** What it stands beside, while it is open. */
  readonly anchor = input.required<HTMLElement | null>({ alias: 'bsFloat' });
  readonly placement = input<BsPlacement>('bottom');
  /** Escape, or a press outside. */
  readonly dismissed = output<'escape' | 'outside'>();

  constructor() {
    const { nativeElement: element } = inject<ElementRef<HTMLElement>>(ElementRef);
    const stack = inject(BsOverlayStackService);
    afterRenderEffect((onCleanup) => {
      const anchor = this.anchor();
      if (!anchor) return;
      const stop = ɵopenPopup({
        anchor,
        element,
        stack,
        placement: this.placement,
        gap: 8,
        onEscape: () => this.dismissed.emit('escape'),
        onPressOutside: () => this.dismissed.emit('outside'),
      });
      onCleanup(() => {
        stop();
        element.hidePopover();
      });
    });
  }
}
