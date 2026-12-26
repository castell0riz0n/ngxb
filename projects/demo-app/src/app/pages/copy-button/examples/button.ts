import { Component } from '@angular/core';
import { BsCopyButton } from '@whiteink/ngxb/copy-button';

@Component({
  selector: 'app-copy-button-example',
  imports: [BsCopyButton],
  template: `
    <dl class="mb-0">
      <dt>Booking</dt>
      <dd class="d-flex align-items-center gap-2">
        <code>{{ booking }}</code>
        <bs-copy-button size="sm" aria-label="Copy the booking" [text]="booking" />
      </dd>
      <dt>Door</dt>
      <dd class="d-flex align-items-center gap-2 mb-0">
        <code>{{ door }}</code>
        <bs-copy-button size="sm" aria-label="Copy the code of the door" [text]="door" />
      </dd>
    </dl>
  `,
})
export class ButtonExample {
  protected readonly booking = 'YZD-2041';
  protected readonly door = '7319#';
}
