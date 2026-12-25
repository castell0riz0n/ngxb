import { Component, signal } from '@angular/core';
import { BsButtonToggle } from '@whiteink/ngxb/button';

@Component({
  selector: 'app-group-example',
  imports: [BsButtonToggle],
  template: `
    <div class="btn-group" role="group" aria-label="Meals">
      <button class="btn-outline theme-secondary" bsButtonToggle [(pressed)]="breakfast">
        Breakfast
      </button>
      <button class="btn-outline theme-secondary" bsButtonToggle [(pressed)]="lunch">Lunch</button>
      <button class="btn-outline theme-secondary" bsButtonToggle [(pressed)]="dinner">
        Dinner
      </button>
    </div>
  `,
})
export class GroupExample {
  protected readonly breakfast = signal(true);
  protected readonly lunch = signal(false);
  protected readonly dinner = signal(false);
}
