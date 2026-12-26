import { Component, ElementRef, inject } from '@angular/core';
import { CalendarView } from './calendar-view';
import { BsDatepickerBase, provideDatepicker } from './datepicker-base';

/** A calendar that is always visible. */
@Component({
  selector: 'bs-datepicker',
  imports: [CalendarView],
  template: `<bs-calendar-view />`,
  styles: `
    :host {
      display: block;
      inline-size: fit-content;
    }
  `,
  providers: [provideDatepicker(() => BsDatepicker)],
  host: {
    role: 'group',
    '[attr.aria-disabled]': 'isDisabled() || null',
    '(focusout)': 'onFocusOut($event)',
    '(keydown.escape)': 'onEscape($event)',
  },
})
export class BsDatepicker<V, D> extends BsDatepickerBase<V, D> {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected override isInUse(): boolean {
    return super.isInUse() || this.host.contains(this.host.ownerDocument.activeElement);
  }

  protected onFocusOut({ relatedTarget }: FocusEvent): void {
    if (!this.host.contains(relatedTarget as Node | null)) this.touch();
  }

  protected onEscape(event: Event): void {
    if (this.selection().pending === null) return;
    // A surrounding dialog should stay open.
    event.preventDefault();
    event.stopPropagation();
    this.cancelPending();
  }
}
