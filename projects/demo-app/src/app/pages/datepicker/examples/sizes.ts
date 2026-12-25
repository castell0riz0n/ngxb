import { Component, inject } from '@angular/core';
import { BsInputDatepicker } from '@whiteink/ngxb/datepicker';
import { DemoSettings } from '../../../core/settings';

@Component({
  selector: 'app-sizes-example',
  imports: [BsInputDatepicker],
  template: `
    <label class="form-label" for="small">Small</label>
    <input class="form-control form-control-sm" id="small" bsDatepicker [calendar]="calendar()" />
    <label class="form-label mt-3" for="default">Default</label>
    <input class="form-control" id="default" bsDatepicker [calendar]="calendar()" />
    <label class="form-label mt-3" for="large">Large</label>
    <input class="form-control form-control-lg" id="large" bsDatepicker [calendar]="calendar()" />
  `,
})
export class SizesExample {
  protected readonly calendar = inject(DemoSettings).calendar;
}
