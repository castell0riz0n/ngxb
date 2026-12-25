import { Component, signal } from '@angular/core';
import { BsTab, BsTabList, BsTabPanel } from '@whiteink/ngxb/tab';

@Component({
  selector: 'app-basic-example',
  imports: [BsTab, BsTabList, BsTabPanel],
  template: `
    <div class="nav nav-tabs" bsTabList #tabs="bsTabList" aria-label="Trip" [(active)]="active">
      <button class="nav-link" bsTab="plan">Plan</button>
      <button class="nav-link" bsTab="cost">Cost</button>
      <button class="nav-link" bsTab="guests" disabled>Guests</button>
    </div>
    <div class="tab-content pt-3">
      <div bsTabPanel="plan" [tabList]="tabs" tabindex="0">Three nights in Isfahan.</div>
      <div bsTabPanel="cost" [tabList]="tabs" tabindex="0">200 for each guest.</div>
      <div bsTabPanel="guests" [tabList]="tabs" tabindex="0"></div>
    </div>
  `,
})
export class BasicExample {
  protected readonly active = signal('plan');
}
