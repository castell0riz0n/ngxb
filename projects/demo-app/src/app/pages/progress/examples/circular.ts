import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BsCircularProgress } from '@whiteink/ngxb/progress';
import { DemoSettings } from '../../../core/settings';

@Component({
  selector: 'app-progress-circular-example',
  imports: [BsCircularProgress, FormsModule],
  template: `
    <div class="d-flex flex-wrap align-items-center gap-4 mb-4">
      <bs-circular-progress
        aria-label="Upload"
        [value]="value()"
        [status]="status()"
        [locale]="locale()"
      />
      <bs-circular-progress aria-label="Failed upload" [value]="40" status="error" />
      <bs-circular-progress
        aria-label="Canceled upload"
        [value]="40"
        status="muted"
        [locale]="locale()"
      />
      <bs-circular-progress aria-label="Storage" [value]="value()" [size]="96" [strokeWidth]="8">
        <span class="fs-sm">Storage</span>
      </bs-circular-progress>
    </div>
    <label class="form-label" for="ring">How far it is</label>
    <input class="form-range" id="ring" type="range" [(ngModel)]="value" />
  `,
})
export class CircularExample {
  protected readonly locale = inject(DemoSettings).locale;
  protected readonly value = signal(64);
  protected readonly status = computed(() => (this.value() === 100 ? 'success' : 'active'));
}
