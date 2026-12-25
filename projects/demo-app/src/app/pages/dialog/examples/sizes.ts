import { Component, signal } from '@angular/core';
import { BsDialog, BsDialogDismiss, BsDialogSize } from '@whiteink/ngxb/dialog';

@Component({
  selector: 'app-sizes-example',
  imports: [BsDialog, BsDialogDismiss],
  template: `
    <div class="d-flex flex-wrap gap-2">
      @for (choice of choices; track choice.name) {
        <button
          type="button"
          class="btn-outline theme-secondary"
          (click)="chosen.set(choice); open.set(true)"
        >
          {{ choice.name }}
        </button>
      }
    </div>

    <dialog
      bsDialog
      aria-labelledby="sizes-title"
      [(open)]="open"
      [size]="chosen().size"
      [fullscreen]="chosen().fullscreen"
    >
      <div class="dialog-header">
        <h3 class="dialog-title" id="sizes-title">{{ chosen().name }}</h3>
        <button type="button" class="btn-close" aria-label="Close" bsDialogDismiss></button>
      </div>
      <div class="dialog-body">It never grows wider than the window.</div>
    </dialog>
  `,
})
export class SizesExample {
  protected readonly choices: { name: string; size?: BsDialogSize; fullscreen?: true | 'md' }[] = [
    { name: 'Small', size: 'sm' },
    { name: 'Normal' },
    { name: 'Large', size: 'lg' },
    { name: 'Extra large', size: 'xl' },
    { name: 'Full screen', fullscreen: true },
    { name: 'Full screen on small windows', fullscreen: 'md' },
  ];
  protected readonly chosen = signal(this.choices[0]);
  protected readonly open = signal(false);
}
