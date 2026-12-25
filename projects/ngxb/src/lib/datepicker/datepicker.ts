import { Component } from '@angular/core';
import { CalendarView } from './calendar-view';
import { BsDatepickerBase } from './datepicker-base';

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
  providers: [{ provide: BsDatepickerBase, useExisting: BsDatepicker }],
  host: {
    role: 'group',
    '[attr.aria-disabled]': 'disabled() || null',
    '(keydown.escape)': 'onEscape($event)',
  },
})
export class BsDatepicker<V, D> extends BsDatepickerBase<V, D> {
  protected onEscape(event: Event): void {
    if (this.selection().pending === null) return;
    // A surrounding dialog should stay open.
    event.preventDefault();
    event.stopPropagation();
    this.cancelPending();
  }
}
