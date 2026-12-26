import { Component, signal } from '@angular/core';
import { BsButton } from '@whiteink/ngxb/button';

@Component({
  selector: 'app-disabled-reason-example',
  imports: [BsButton],
  template: `
    <label class="form-label" for="seats">Seats</label>
    <input
      class="form-control mb-3"
      id="seats"
      type="number"
      min="0"
      [value]="seats()"
      (input)="seats.set(+$any($event.target).value)"
    />
    <button
      class="btn-solid theme-primary"
      bsButton
      disabledReason="Choose at least one seat"
      [disabled]="seats() < 1"
    >
      Book
    </button>
  `,
})
export class DisabledReasonExample {
  protected readonly seats = signal(0);
}
