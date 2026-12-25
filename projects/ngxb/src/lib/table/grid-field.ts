import { GridCellWidget } from '@angular/aria/grid';
import { afterEveryRender, afterRenderEffect, Directive, ElementRef, inject } from '@angular/core';
import { BsOverlayStackService } from '@whiteink/ngxb';

const STOPS = 'a[href], button, input, select, textarea, [tabindex]';

/**
 * Something with fields or buttons in a cell. The arrows go past it until Enter or typing goes in,
 * and Escape comes back. Only then is what it holds a stop for Tab: the table has one for all.
 */
@Directive({ selector: '[bsGridField]', host: { '(keydown)': 'onKeydown($event)' } })
export class GridField {
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly widget = inject(GridCellWidget);
  private readonly stack = inject(BsOverlayStackService);
  /** The own `tabindex` of what is no stop now. */
  private readonly taken = new Map<Element, string | null>();

  constructor() {
    this.widget.activated.subscribe(() => {
      const { activeElement } = this.element.ownerDocument;
      if (activeElement === this.element) this.enter();
    });
    afterEveryRender({ mixedReadWrite: () => this.setStops() });
    afterRenderEffect(() => {
      this.widget.isActivated();
      this.setStops();
    });
  }

  protected onKeydown(event: KeyboardEvent): void {
    const { key } = event;
    if (event.target === this.element) {
      const isTyping = key.length === 1 && key !== ' ';
      // Before the browser writes the letter, so that it stands in the field.
      if (isTyping && !event.ctrlKey && !event.metaKey && !event.altKey) this.textField()?.focus();
      return;
    }
    if (key !== 'Escape') return;
    // Someone inside has used it already, or something is open there. The next one leaves.
    if (!event.defaultPrevented && !this.stack.dismissInside(this.element)) return;
    event.preventDefault();
    event.stopPropagation();
  }

  private enter(): void {
    const first = this.textField() ?? this.element.querySelector<HTMLElement>(STOPS);
    first?.focus();
  }

  private textField(): HTMLElement | null {
    return this.element.querySelector<HTMLElement>('input:not([type=checkbox], [type=radio])');
  }

  private setStops(): void {
    if (this.widget.isActivated()) {
      for (const [stop, own] of this.taken) {
        if (own === null) stop.removeAttribute('tabindex');
        else stop.setAttribute('tabindex', own);
      }
      this.taken.clear();
      return;
    }
    for (const stop of this.element.querySelectorAll<HTMLElement>(STOPS)) {
      if (stop.tabIndex < 0) continue;
      this.taken.set(stop, stop.getAttribute('tabindex'));
      stop.tabIndex = -1;
    }
  }
}
