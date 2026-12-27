import { Component, inject } from '@angular/core';
import { BsBroadcastService } from '@whiteink/ngxb/services';

@Component({
  selector: 'app-broadcast-example',
  template: `
    <div class="d-flex flex-wrap gap-3">
      @for (word of ['Hello', 'Goodbye']; track word) {
        <button
          type="button"
          class="btn-outline theme-secondary"
          (click)="tabs.send('demo-chat', word)"
        >
          Send {{ word }}
        </button>
      }
    </div>
    <p class="mt-3 mb-0" role="status">From another tab: {{ last() }}</p>
  `,
})
export class BroadcastExample {
  protected readonly tabs = inject(BsBroadcastService);
  protected readonly last = this.tabs.toSignal('demo-chat', 'nothing yet');
}
