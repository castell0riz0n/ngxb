import { Component } from '@angular/core';
import { BsRange } from '@whiteink/ngxb/range';

@Component({
  selector: 'app-ticks-example',
  imports: [BsRange],
  template: `
    <label class="form-label" for="heat">Heating</label>
    <div class="form-range">
      <input id="heat" type="range" min="0" max="5" value="2" list="heat-marks" bsRange />
    </div>
    <datalist id="heat-marks">
      <option value="0" label="Off"></option>
      <option value="1"></option>
      <option value="2"></option>
      <option value="3" label="Warm"></option>
      <option value="4"></option>
      <option value="5" label="Hot"></option>
    </datalist>
  `,
})
export class TicksExample {}
