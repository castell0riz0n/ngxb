import { Component, inject } from '@angular/core';
import { BsThemeService } from '@whiteink/ngxb/services';

@Component({
  selector: 'app-theme-example',
  template: `
    <div class="btn-group" role="group" aria-label="Colours">
      @for (mode of modes; track mode) {
        <button
          type="button"
          class="btn-outline theme-secondary"
          [class.active]="theme.mode() === mode"
          [attr.aria-pressed]="theme.mode() === mode"
          (click)="theme.mode.set(mode)"
        >
          {{ mode }}
        </button>
      }
    </div>
    <p class="mt-3 mb-0">Now it is {{ theme.current() }}.</p>
  `,
})
export class ThemeExample {
  protected readonly theme = inject(BsThemeService);
  protected readonly modes = ['light', 'dark', 'auto'] as const;
}
