import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BsRange } from '@whiteink/ngxb/range';

@Component({
  selector: 'app-basic-example',
  imports: [BsRange, FormsModule],
  template: `
    <label class="form-label" for="nights">Nights: {{ nights() }}</label>
    <div class="form-range">
      <input id="nights" type="range" min="1" max="14" bsRange [(ngModel)]="nights" />
    </div>
  `,
})
export class BasicExample {
  protected readonly nights = signal(3);
}
