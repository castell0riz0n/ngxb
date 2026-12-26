import { Component, signal } from '@angular/core';
import { BsFab, BsFabAction, BsFabIcon, BsFabMenu } from '@whiteink/ngxb/fab';

@Component({
  selector: 'app-icons-example',
  imports: [BsFab, BsFabAction, BsFabIcon, BsFabMenu],
  template: `
    <div class="box position-relative border rounded-3 p-3">
      <button type="button" class="btn-outline theme-primary" (click)="isOpen.set(!isOpen())">
        {{ isOpen() ? 'Close' : 'Open' }}
      </button>
      <bs-fab-menu scope="container" direction="start" [(open)]="isOpen">
        <button class="btn-solid theme-accent" aria-label="Weather" bsFab>
          <i class="bi bi-cloud-sun" bsFabIcon="closed" aria-hidden="true"></i>
          <i class="bi bi-chevron-double-down" bsFabIcon="open" aria-hidden="true"></i>
        </button>
        <button class="btn-solid theme-secondary" bsFabAction label="Rain">
          <i class="bi bi-cloud-rain" aria-hidden="true"></i>
        </button>
        <button class="btn-solid theme-secondary" bsFabAction label="Snow">
          <i class="bi bi-snow" aria-hidden="true"></i>
        </button>
      </bs-fab-menu>
    </div>
  `,
  styles: `
    .box {
      block-size: 12rem;
    }
  `,
})
export class IconsExample {
  protected readonly isOpen = signal(false);
}
