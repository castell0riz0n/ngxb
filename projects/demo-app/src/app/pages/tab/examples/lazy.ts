import { Component } from '@angular/core';
import { BsTab, BsTabContent, BsTabList, BsTabPanel } from '@whiteink/ngxb/tab';

@Component({ selector: 'app-opened-at', template: 'Made at {{ time }}.' })
class OpenedAt {
  protected readonly time = new Date().toLocaleTimeString('en');
}

@Component({
  selector: 'app-lazy-example',
  imports: [BsTab, BsTabContent, BsTabList, BsTabPanel, OpenedAt],
  template: `
    <div class="nav nav-underline" bsTabList #tabs="bsTabList" aria-label="Lazy">
      <button class="nav-link" bsTab="now">Now</button>
      <button class="nav-link" bsTab="later">Later</button>
    </div>
    <div class="tab-content pt-3">
      <div bsTabPanel="now" [tabList]="tabs" tabindex="0"><app-opened-at /></div>
      <div bsTabPanel="later" [tabList]="tabs" tabindex="0">
        <app-opened-at *bsTabContent />
      </div>
    </div>
  `,
})
export class LazyExample {}
