import { Component, inject } from '@angular/core';
import { BsCountdown, BsCountdownService } from '@whiteink/ngxb/countdown';

@Component({
  selector: 'app-service-example',
  imports: [BsCountdown],
  template: `
    <div class="d-flex flex-wrap align-items-center gap-3 mb-3">
      <button
        type="button"
        class="btn-solid theme-primary font-tabular-nums"
        [disabled]="code.status() === 'running'"
        (click)="code.start()"
      >
        {{
          code.status() === 'running'
            ? 'Send it again in ' + code.parts().seconds + ' s'
            : 'Send a code'
        }}
      </button>
    </div>
    <div class="d-flex flex-wrap align-items-center gap-3">
      <span>You are signed in for <bs-countdown [timer]="session" />.</span>
      <button type="button" class="btn-outline theme-secondary" (click)="stay()">Stay</button>
    </div>
  `,
})
export class ServiceExample {
  private readonly countdowns = inject(BsCountdownService);
  protected readonly code = this.countdowns.create('demo-code', { duration: { seconds: 30 } });
  protected readonly session = this.countdowns.create('demo-session', {
    duration: { minutes: 15 },
    thresholds: [{ at: 60_000, level: 'danger' }],
    autoStart: true,
  });

  protected stay(): void {
    this.countdowns.reset('demo-session');
  }
}
