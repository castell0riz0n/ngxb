import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BsRange } from '@whiteink/ngxb/range';
import { DemoSettings } from '../../../core/settings';

@Component({
  selector: 'app-bubble-example',
  imports: [BsRange, FormsModule],
  template: `
    <label class="form-label" for="price">Highest price for a night</label>
    <div class="form-range theme-success mt-7">
      <input
        id="price"
        type="range"
        min="20"
        max="300"
        step="10"
        bsRange
        bubble
        [formatter]="formatter()"
        [(ngModel)]="price"
      />
    </div>
  `,
})
export class BubbleExample {
  private readonly settings = inject(DemoSettings);
  protected readonly price = signal(120);
  protected readonly formatter = computed(() => {
    const format = new Intl.NumberFormat(this.settings.locale(), {
      style: 'currency',
      currency: 'EUR',
      maximumFractionDigits: 0,
    });
    return (value: number) => format.format(value);
  });
}
