import { Component, signal } from '@angular/core';
import { BsComboboxTrigger, BsMultiselect } from '@whiteink/ngxb/multiselect';

@Component({
  selector: 'app-trigger-example',
  imports: [BsMultiselect, BsComboboxTrigger],
  template: `
    <label class="form-label" for="status">Orders to show</label>
    <bs-multiselect inputId="status" placeholder="All orders" [options]="states" [(value)]="shown">
      <ng-template [bsComboboxTrigger]="states" let-chosen>
        {{ chosen.length === 1 ? chosen[0] : chosen.length + ' states' }}
      </ng-template>
    </bs-multiselect>
  `,
})
export class TriggerExample {
  protected readonly states = ['New', 'Paid', 'Packed', 'Sent', 'Returned'];
  protected readonly shown = signal(['New', 'Paid']);
}
