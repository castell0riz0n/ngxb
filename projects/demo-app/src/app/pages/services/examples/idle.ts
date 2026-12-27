import { Component, DestroyRef, inject } from '@angular/core';
import { BsIdleService } from '@whiteink/ngxb/services';

@Component({
  selector: 'app-idle-example',
  template: `
    <button type="button" class="btn-solid theme-primary" (click)="toggle()">
      {{ idle.isRunning() ? 'Stop' : 'Wait for three quiet seconds' }}
    </button>
    <p class="mt-3 mb-0">
      @if (idle.isIdle()) {
        Nothing for {{ (idle.idleDurationMs() / 1000).toFixed() }} seconds. Are you still there?
      } @else if (idle.isRunning()) {
        Keep your hands off the mouse.
      }
    </p>
  `,
})
export class IdleExample {
  protected readonly idle = inject(BsIdleService);

  constructor() {
    inject(DestroyRef).onDestroy(() => this.idle.stop());
  }

  protected toggle(): void {
    if (this.idle.isRunning()) this.idle.stop();
    else this.idle.start({ timeoutMs: 3000 });
  }
}
