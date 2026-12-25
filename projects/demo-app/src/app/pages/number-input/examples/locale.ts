import { Component, signal } from '@angular/core';
import { BsNumberField } from '@whiteink/ngxb/number-input';

@Component({
  selector: 'app-locale-example',
  imports: [BsNumberField],
  template: `
    @for (language of languages; track language.code) {
      <label class="form-label" [class.mt-3]="!$first" [for]="language.code">{{
        language.name
      }}</label>
      <bs-number-input [inputId]="language.code" [locale]="language.code" [(value)]="value" />
    }
    <p class="mt-3 mb-0">Value: {{ value() ?? 'null' }}</p>
  `,
})
export class LocaleExample {
  protected readonly value = signal<number | null>(1234567.89);
  protected readonly languages = [
    { code: 'en-US', name: 'English' },
    { code: 'de-DE', name: 'German' },
    { code: 'fa-IR', name: 'Persian' },
    { code: 'ar-SA', name: 'Arabic' },
  ];
}
