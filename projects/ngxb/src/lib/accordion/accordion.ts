import { Directive, ElementRef, inject, model } from '@angular/core';

/** One item of an accordion. With the same `name`, the browser keeps only one of them open. */
@Directive({
  selector: 'details[bsAccordionItem]',
  host: {
    class: 'accordion-item',
    '[attr.open]': 'open() ? "" : null',
    '(toggle)': 'onToggle()',
  },
})
export class BsAccordionItem {
  readonly open = model(false);
  private readonly element = inject<ElementRef<HTMLDetailsElement>>(ElementRef).nativeElement;

  /** By a click, or because another one of the same name opened. */
  protected onToggle(): void {
    this.open.set(this.element.open);
  }
}
