import { Component, signal } from '@angular/core';
import { BsCollapse, BsCollapseToggle } from '@whiteink/ngxb/collapse';

@Component({
  selector: 'app-horizontal-example',
  imports: [BsCollapse, BsCollapseToggle],
  template: `
    <div class="d-flex align-items-start gap-3" style="min-height: 6rem">
      <button type="button" class="btn-outline theme-secondary" [bsCollapseToggle]="filters">
        Filters
      </button>
      <div bsCollapse #filters="bsCollapse" horizontal [(open)]="open">
        <div style="width: 11rem">
          <div><input type="checkbox" id="direct" /> <label for="direct">Direct trains</label></div>
          <div><input type="checkbox" id="night" /> <label for="night">Night trains</label></div>
        </div>
      </div>
    </div>
  `,
})
export class HorizontalExample {
  protected readonly open = signal(true);
}
