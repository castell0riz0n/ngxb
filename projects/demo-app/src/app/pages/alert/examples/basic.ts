import { Component } from '@angular/core';
import { BsAlert } from '@whiteink/ngxb/alert';

@Component({
  selector: 'app-basic-example',
  imports: [BsAlert],
  template: `
    <div bsAlert class="theme-info fg-body mb-3" role="status">
      <p>Prices include breakfast from April.</p>
    </div>
    <div bsAlert class="theme-danger">
      <div>
        <h4 class="alert-heading fs-md">Payment failed</h4>
        <p class="mb-0">
          Your bank refused the card. Try another one, or
          <a class="alert-link" href="/alert">pay later</a>.
        </p>
      </div>
    </div>
  `,
})
export class BasicExample {}
