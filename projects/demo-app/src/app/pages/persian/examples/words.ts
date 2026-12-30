import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BsNumberField } from '@whiteink/ngxb/number-input';
import { BsPersianWordsPipe, bsPersianWordsToNumber } from '@whiteink/ngxb/persian';

@Component({
  selector: 'app-words-example',
  imports: [BsNumberField, BsPersianWordsPipe, FormsModule],
  template: `
    <label class="form-label" for="words-amount">Amount in Toman</label>
    <bs-number-input
      inputId="words-amount"
      name="amount"
      [allowDecimal]="false"
      [(ngModel)]="amount"
    />
    <p class="mt-2" lang="fa" dir="rtl">{{ amount() | bsPersianWords }} تومان</p>
    <p lang="fa" dir="rtl">قسط {{ 3 | bsPersianWords: { ordinal: true } }}</p>
    <label class="form-label" for="words-text">In words</label>
    <input
      class="form-control"
      id="words-text"
      name="text"
      dir="auto"
      autocomplete="off"
      [(ngModel)]="text"
    />
    <p class="mt-2 mb-0" role="status">{{ number() ?? 'That is no number.' }}</p>
  `,
})
export class WordsExample {
  protected readonly amount = signal<number | null>(48_250_000);
  protected readonly text = signal('۲۵ هزار و سیصد');
  protected readonly number = computed(() => bsPersianWordsToNumber(this.text()));
}
