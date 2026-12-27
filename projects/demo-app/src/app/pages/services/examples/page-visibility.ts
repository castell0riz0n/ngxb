import { Component, inject } from '@angular/core';
import { BsPageVisibilityService } from '@whiteink/ngxb/services';

@Component({
  selector: 'app-page-visibility-example',
  template: `
    <p class="mb-0" role="status">
      @if (page.lastVisibleAt()) {
        You were away for {{ (page.hiddenDurationMs() / 1000).toFixed(1) }} seconds.
      } @else {
        You have been here all the time.
      }
    </p>
  `,
})
export class PageVisibilityExample {
  protected readonly page = inject(BsPageVisibilityService);
}
