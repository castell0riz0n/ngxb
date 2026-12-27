import { Component, inject } from '@angular/core';
import { BsPrintService } from '@whiteink/ngxb/services';

@Component({
  selector: 'app-print-example',
  template: `
    <div #invoice class="card mb-3">
      <div class="card-body">
        <h3 class="h5">Invoice 2026-118</h3>
        <p>Two nights with breakfast</p>
        <label class="form-label" for="services-print-note">Note</label>
        <input class="form-control" id="services-print-note" value="Paid in cash" />
      </div>
    </div>
    <button
      type="button"
      class="btn-solid theme-primary"
      (click)="printer.print(invoice, { title: 'Invoice 2026-118' })"
    >
      Print the invoice
    </button>
  `,
})
export class PrintExample {
  protected readonly printer = inject(BsPrintService);
}
