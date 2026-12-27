import { Component, inject } from '@angular/core';
import { BsBreakpointService } from '@whiteink/ngxb/services';

@Component({
  selector: 'app-breakpoint-example',
  template: `
    <dl class="row mb-0">
      <dt class="col-6">currentBreakpoint</dt>
      <dd class="col-6">{{ size.currentBreakpoint() }}</dd>
      <dt class="col-6">Kind</dt>
      <dd class="col-6">
        {{ size.isMobile() ? 'mobile' : size.isTablet() ? 'tablet' : 'desktop' }}
      </dd>
      <dt class="col-6">viewportSize</dt>
      <dd class="col-6">{{ size.viewportSize().width }} × {{ size.viewportSize().height }}</dd>
      <dt class="col-6">Upright</dt>
      <dd class="col-6 mb-0">{{ isUpright() ? 'yes' : 'no' }}</dd>
    </dl>
  `,
})
export class BreakpointExample {
  protected readonly size = inject(BsBreakpointService);
  protected readonly isUpright = this.size.matches('(orientation: portrait)');
}
