import { Component, signal } from '@angular/core';
import { BsTooltip } from '@whiteink/ngxb/tooltip';

@Component({
  selector: 'app-template-example',
  imports: [BsTooltip],
  template: `
    <button
      type="button"
      class="btn-outline theme-secondary"
      [bsTooltip]="saved"
      (click)="count.set(count() + 1)"
    >
      Add a guest
    </button>
    <ng-template #saved
      ><strong>{{ count() }}</strong> of 8 seats taken</ng-template
    >
  `,
})
export class TemplateExample {
  protected readonly count = signal(2);
}
