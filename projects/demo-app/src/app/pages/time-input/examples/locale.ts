import { Component, signal } from '@angular/core';
import { BsTimeField } from '@whiteink/ngxb/time-input';

@Component({
  selector: 'app-locale-example',
  imports: [BsTimeField],
  template: `
    @for (language of languages; track language.code) {
      <label class="form-label" [for]="'time-' + language.code">{{ language.name }}</label>
      <bs-time-input
        class="mb-3"
        [inputId]="'time-' + language.code"
        [locale]="language.code"
        [(value)]="value"
      />
    }
    <p class="mb-0">Value: {{ value() ?? 'null' }}</p>
  `,
})
export class LocaleExample {
  protected readonly value = signal<string | null>('21:30');
  protected readonly languages = [
    { code: 'en-US', name: 'English, United States' },
    { code: 'de-DE', name: 'Deutsch' },
    { code: 'fa-IR', name: 'فارسی' },
  ];
}
