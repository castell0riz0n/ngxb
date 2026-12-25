import { Component } from '@angular/core';
import { BsTooltip } from '@whiteink/ngxb/tooltip';

@Component({
  selector: 'app-manual-example',
  imports: [BsTooltip],
  template: `
    <label class="form-label" for="tooltip-code">Code</label>
    <div class="d-flex gap-2">
      <input
        class="form-control"
        id="tooltip-code"
        value="TRIP-204"
        readonly
        bsTooltip="Copied"
        triggers="manual"
        #tip="bsTooltip"
        #field
      />
      <button type="button" class="btn-solid theme-primary" (click)="copy(field.value, tip)">
        Copy
      </button>
    </div>
  `,
})
export class ManualExample {
  protected async copy(code: string, tip: BsTooltip): Promise<void> {
    await navigator.clipboard.writeText(code);
    tip.open();
    setTimeout(() => tip.close(), 1500);
  }
}
