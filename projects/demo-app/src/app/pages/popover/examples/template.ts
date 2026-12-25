import { Component, signal } from '@angular/core';
import { BsPopover } from '@whiteink/ngxb/popover';

@Component({
  selector: 'app-template-example',
  imports: [BsPopover],
  template: `
    <button
      type="button"
      class="btn-outline theme-secondary"
      popoverTitle="Guests"
      placement="bottom"
      [bsPopover]="contents"
      #guests="bsPopover"
    >
      Guests: {{ count() }}
    </button>
    <ng-template #contents>
      <div class="d-flex gap-2 align-items-center">
        <button
          type="button"
          class="btn-outline theme-secondary"
          aria-label="One less"
          [disabled]="count() === 1"
          (click)="count.set(count() - 1)"
        >
          −
        </button>
        <span role="status">{{ count() }}</span>
        <button
          type="button"
          class="btn-outline theme-secondary"
          aria-label="One more"
          (click)="count.set(count() + 1)"
        >
          +
        </button>
        <button type="button" class="btn-solid theme-primary" (click)="guests.close()">Done</button>
      </div>
    </ng-template>
  `,
})
export class TemplateExample {
  protected readonly count = signal(2);
}
