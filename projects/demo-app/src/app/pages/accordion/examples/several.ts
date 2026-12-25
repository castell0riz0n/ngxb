import { Component, signal } from '@angular/core';
import { BsAccordionItem } from '@whiteink/ngxb/accordion';

@Component({
  selector: 'app-several-example',
  imports: [BsAccordionItem],
  template: `
    <div class="d-flex gap-2 mb-3">
      <button type="button" class="btn-outline theme-secondary" (click)="setAll(true)">
        Open all
      </button>
      <button type="button" class="btn-outline theme-secondary" (click)="setAll(false)">
        Close all
      </button>
    </div>
    <div class="accordion accordion-gap accordion-sm">
      <details bsAccordionItem [(open)]="morning">
        <summary class="accordion-header">Morning</summary>
        <div class="accordion-body">Naqsh-e Jahan Square and the bazaar.</div>
      </details>
      <details bsAccordionItem [(open)]="evening">
        <summary class="accordion-header">Evening</summary>
        <div class="accordion-body">A walk along the river to Khaju Bridge.</div>
      </details>
    </div>
  `,
})
export class SeveralExample {
  protected readonly morning = signal(true);
  protected readonly evening = signal(false);

  protected setAll(open: boolean): void {
    this.morning.set(open);
    this.evening.set(open);
  }
}
