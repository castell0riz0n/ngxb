import { Component, signal } from '@angular/core';
import { BsButton, BsButtonState } from '@whiteink/ngxb/button';

@Component({
  selector: 'app-sign-example',
  imports: [BsButton],
  template: `
    <ng-template #sign let-state>
      {{ state === 'success' ? '🎉' : state === 'error' ? '🌧️' : '⏳' }}
    </ng-template>
    <div class="d-flex flex-wrap gap-2">
      <button class="btn-solid theme-primary" bsButton [signTemplate]="sign" [(state)]="state">
        The trip
      </button>
      @for (next of states; track next) {
        <button type="button" class="btn-outline theme-secondary" (click)="state.set(next)">
          {{ next }}
        </button>
      }
    </div>
  `,
})
export class SignExample {
  protected readonly state = signal<BsButtonState>('idle');
  protected readonly states: BsButtonState[] = ['busy', 'success', 'error'];
}
