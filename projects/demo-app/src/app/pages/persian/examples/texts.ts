import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { bsFixHalfSpaces, bsPersianSearchKey, BsPersianText } from '@whiteink/ngxb/persian';

const BOOKS = ['کتاب‌های کودکان', 'آشپزی ایرانی', 'يك فنجان چاي', 'فاطمه و گربه‌ها', 'سال ۱۴۰۵'];

@Component({
  selector: 'app-texts-example',
  imports: [BsPersianText, FormsModule],
  template: `
    <label class="form-label" for="texts-note"
      >Type or paste <bdi>علي</bdi> or <bdi>كتاب ها</bdi></label
    >
    <input
      class="form-control"
      id="texts-note"
      name="note"
      dir="auto"
      autocomplete="off"
      bsPersianText
      [(ngModel)]="note"
    />
    @if (better() !== note()) {
      <button
        type="button"
        class="d-block btn-outline btn-sm theme-primary mt-2"
        (click)="note.set(better())"
      >
        With half-spaces:&nbsp;<bdi lang="fa">{{ better() }}</bdi>
      </button>
    }
    <label class="form-label mt-4" for="texts-search"
      >Search, such as <bdi>كتابها</bdi>, <bdi>اشپزی</bdi> or 1405</label
    >
    <input
      class="form-control"
      id="texts-search"
      type="search"
      name="search"
      dir="auto"
      autocomplete="off"
      [(ngModel)]="query"
    />
    <ul class="mt-3 mb-0" lang="fa" dir="rtl" aria-label="Books">
      @for (book of found(); track book) {
        <li>{{ book }}</li>
      }
    </ul>
    <p class="mb-0" role="status">{{ found().length }} of {{ all }} books</p>
  `,
})
export class TextsExample {
  protected readonly note = signal('كتاب های من');
  protected readonly better = computed(() => bsFixHalfSpaces(this.note()));
  protected readonly query = signal('');
  protected readonly all = BOOKS.length;
  protected readonly found = computed(() => {
    const key = bsPersianSearchKey(this.query());
    return BOOKS.filter((book) => bsPersianSearchKey(book).includes(key));
  });
}
