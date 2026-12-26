import { Component, signal } from '@angular/core';
import { BsCopy } from '@whiteink/ngxb/copy-button';
import { BsTooltip } from '@whiteink/ngxb/tooltip';

@Component({
  selector: 'app-copy-directive-example',
  imports: [BsCopy, BsTooltip],
  template: `
    <label class="form-label" for="copy-link">Link to the trip</label>
    <div class="input-group mb-3">
      <input class="form-control" id="copy-link" readonly [value]="link" />
      <button
        type="button"
        class="btn-outline theme-secondary"
        #copy="bsCopy"
        [bsCopy]="link"
        [bsTooltip]="copy.copied() ? 'Copied!' : 'For someone who travels with you'"
        (copyError)="failed.set(true)"
      >
        {{ copy.copied() ? 'Copied' : 'Copy' }}
      </button>
    </div>
    @if (failed()) {
      <p class="mb-0" role="alert">Your browser does not allow it. Select the link instead.</p>
    }
  `,
})
export class DirectiveExample {
  protected readonly link = 'https://example.com/trips/2041';
  protected readonly failed = signal(false);
}
