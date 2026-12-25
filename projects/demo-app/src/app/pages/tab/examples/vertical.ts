import { Component } from '@angular/core';
import { BsTab, BsTabList, BsTabPanel } from '@whiteink/ngxb/tab';

@Component({
  selector: 'app-vertical-example',
  imports: [BsTab, BsTabList, BsTabPanel],
  template: `
    <div class="d-flex gap-4">
      <div
        class="nav nav-pills flex-column"
        bsTabList
        #tabs="bsTabList"
        aria-label="Day"
        aria-orientation="vertical"
      >
        @for (day of days; track day.name) {
          <button class="nav-link" [bsTab]="day.name">{{ day.name }}</button>
        }
      </div>
      <div class="tab-content">
        @for (day of days; track day.name) {
          <div [bsTabPanel]="day.name" [tabList]="tabs" tabindex="0">{{ day.text }}</div>
        }
      </div>
    </div>
  `,
})
export class VerticalExample {
  protected readonly days = [
    { name: 'Day 1', text: 'Train at 9:00, then the old town.' },
    { name: 'Day 2', text: 'The bazaar, and a walk along the river.' },
    { name: 'Day 3', text: 'Free until the train back at 16:30.' },
  ];
}
