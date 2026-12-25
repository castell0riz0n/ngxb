import { Component } from '@angular/core';
import { BsAccordionItem } from '@whiteink/ngxb/accordion';

@Component({
  selector: 'app-basic-example',
  imports: [BsAccordionItem],
  template: `
    <div class="accordion">
      @for (item of items; track item.title) {
        <details bsAccordionItem name="questions" [open]="$first">
          <summary class="accordion-header">
            {{ item.title }}
            <svg
              class="accordion-icon"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="m2 5 6 6 6-6" />
            </svg>
          </summary>
          <div class="accordion-body">{{ item.text }}</div>
        </details>
      }
    </div>
  `,
})
export class BasicExample {
  protected readonly items = [
    { title: 'Can I change the date?', text: 'Yes, free of charge until a week before.' },
    { title: 'Are meals included?', text: 'Breakfast is. Other meals are up to you.' },
    { title: 'Who do I call on the way?', text: 'The number on your ticket, day and night.' },
  ];
}
