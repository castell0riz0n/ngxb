import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BsSpinner, BsSpinnerOptions } from '@whiteink/ngxb/spinner';

@Component({
  selector: 'app-spinner-looks-example',
  imports: [BsSpinner, FormsModule],
  template: `
    <div class="d-flex flex-wrap align-items-end gap-4 mb-4">
      <div>
        <label class="form-label" for="spinner-type">Type</label>
        <select class="form-control" id="spinner-type" [(ngModel)]="type">
          @for (type of types; track type) {
            <option [value]="type">{{ type }}</option>
          }
        </select>
      </div>
      <label class="d-flex gap-2 mb-2">
        <input name="isLoading" type="checkbox" class="check" [(ngModel)]="isLoading" />
        Loading
      </label>
    </div>
    <div class="p-6 border rounded-5" [bsSpinner]="isLoading()" [spinnerOptions]="options()">
      <p>The night train leaves at 21:40 and arrives at 7:15.</p>
      <button type="button" class="btn-outline theme-primary">Book a bed</button>
    </div>
  `,
})
export class LooksExample {
  protected readonly types = ['border', 'grow', 'dots', 'bars'] as const;
  protected readonly type = signal<(typeof this.types)[number]>('bars');
  protected readonly isLoading = signal(true);
  protected readonly options = computed<BsSpinnerOptions>(() => ({
    type: this.type(),
    size: 'lg',
    variant: 'success',
  }));
}
