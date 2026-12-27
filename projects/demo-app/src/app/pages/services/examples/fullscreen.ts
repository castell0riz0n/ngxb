import { Component, inject } from '@angular/core';
import { BsFullscreenService } from '@whiteink/ngxb/services';

@Component({
  selector: 'app-fullscreen-example',
  template: `
    <div #card class="card">
      <div class="card-body">
        <p>{{ screen.isFullscreen() ? 'Press Escape to go back.' : 'A map would stand here.' }}</p>
        <button
          type="button"
          class="btn-solid theme-primary"
          [disabled]="!screen.isSupported()"
          (click)="screen.toggle(card)"
        >
          {{ screen.isFullscreen() ? 'Smaller' : 'Fill the screen' }}
        </button>
      </div>
    </div>
  `,
})
export class FullscreenExample {
  protected readonly screen = inject(BsFullscreenService);
}
