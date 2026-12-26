import { Component, inject, signal } from '@angular/core';
import { BsSpinner, BsSpinnerService } from '@whiteink/ngxb/spinner';
import { map, timer } from 'rxjs';

@Component({
  selector: 'app-spinner-work-example',
  imports: [BsSpinner],
  template: `
    <div class="p-4 border rounded-5 mb-4" bsSpinner="search">
      <p class="mb-0" aria-live="polite">{{ found() }}</p>
    </div>
    <div class="d-flex flex-wrap gap-3">
      <button type="button" class="btn-outline theme-primary" (click)="search(100)">
        A quick search
      </button>
      <button type="button" class="btn-outline theme-primary" (click)="search(1500)">
        A slow search
      </button>
    </div>
  `,
})
export class WorkExample {
  private readonly spinner = inject(BsSpinnerService);
  protected readonly found = signal('Nothing found yet');

  protected search(ms: number): void {
    // In an app, this is a request of HttpClient.
    const request = timer(ms).pipe(map(() => `${ms / 100} rooms found`));
    this.spinner
      .withSpinner(request, { name: 'search', delay: 200, text: 'Looking for rooms' })
      .subscribe((found) => this.found.set(found));
  }
}
