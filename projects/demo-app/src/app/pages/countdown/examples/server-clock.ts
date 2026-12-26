import { Component, signal } from '@angular/core';
import { BsCountdown } from '@whiteink/ngxb/countdown';

@Component({
  selector: 'app-server-clock-example',
  imports: [BsCountdown],
  template: `
    <p>
      The offer ends in
      <bs-countdown
        class="fw-semibold"
        aria-label="Until the offer ends"
        [until]="offer.until"
        [serverTimeOffsetMs]="ahead"
        (finished)="isOver.set(true)"
      />.
    </p>
    <button type="button" class="btn-solid theme-primary" [disabled]="isOver()">Buy</button>
  `,
})
export class ServerClockExample {
  // Stands in for the answer of a server, whose clock is two minutes ahead of this one.
  protected readonly offer = {
    now: new Date(Date.now() + 2 * 60_000).toISOString(),
    until: new Date(Date.now() + 12 * 60_000).toISOString(),
  };
  // Work it out as soon as the answer is there.
  protected readonly ahead = Date.parse(this.offer.now) - Date.now();
  protected readonly isOver = signal(false);
}
