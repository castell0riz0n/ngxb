import { Component, signal } from '@angular/core';
import { BsButtonToggle } from '@whiteink/ngxb/button';
import { BsToolbar, BsToolbarGroup, BsToolbarWidget } from '@whiteink/ngxb/toolbar';

@Component({
  selector: 'app-basic-example',
  imports: [BsButtonToggle, BsToolbar, BsToolbarGroup, BsToolbarWidget],
  template: `
    <div bsToolbar aria-label="Text">
      <div bsToolbarGroup aria-label="Style">
        <button
          class="btn-outline theme-secondary"
          bsToolbarWidget
          bsButtonToggle
          [(pressed)]="bold"
        >
          Bold
        </button>
        <button
          class="btn-outline theme-secondary"
          bsToolbarWidget
          bsButtonToggle
          [(pressed)]="italic"
        >
          Italic
        </button>
      </div>
      <button class="btn-outline theme-secondary" bsToolbarWidget (click)="clear()">
        Clear style
      </button>
    </div>
    <p class="mt-3 mb-0" [class.fw-bold]="bold()" [class.fst-italic]="italic()">
      The train leaves at nine.
    </p>
  `,
})
export class BasicExample {
  protected readonly bold = signal(true);
  protected readonly italic = signal(false);

  protected clear(): void {
    this.bold.set(false);
    this.italic.set(false);
  }
}
