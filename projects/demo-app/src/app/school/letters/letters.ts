import { Component, computed, inject, signal } from '@angular/core';
import { FormField, form, maxLength, required } from '@angular/forms/signals';
import { BsRichEditor } from '@whiteink/ngxb/rich-editor';
import { BsToastService } from '@whiteink/ngxb/toast';
import { GROUPS } from '../data';
import { School } from '../store';

const LETTER = `<h2 dir="ltr">Winter party</h2>
<p dir="ltr">Dear parents, we celebrate on <strong>Monday at 15:00</strong> in the hall. Please bring something to eat.</p>
<ul dir="ltr"><li>The choir sings at 15:30.</li><li>Questions? <a href="mailto:office@example.org">Write to us</a>.</li></ul>
<h2 dir="rtl">جشن زمستان</h2>
<p dir="rtl">پدران و مادران گرامی، <strong>دوشنبه ساعت ۱۵</strong> در سالن جشن می‌گیریم. لطفاً یک خوراکی بیاورید.</p>
<ul dir="rtl"><li>گروه کر ساعت ۱۵:۳۰ می‌خواند.</li><li>پرسشی دارید؟ به <span dir="ltr">office@example.org</span> بنویسید.</li></ul>`;

/** A letter to the parents of a class, in two languages. */
@Component({
  selector: 'app-school-letters',
  imports: [BsRichEditor, FormField],
  templateUrl: './letters.html',
  styleUrl: './letters.scss',
})
export class Letters {
  private readonly school = inject(School);
  private readonly toasts = inject(BsToastService);
  protected readonly groups = GROUPS;
  protected readonly letter = signal({ group: '7A', text: LETTER });
  protected readonly form = form(this.letter, (letter) => {
    required(letter.text, { message: 'Write something first.' });
    maxLength(letter.text, 20_000, { message: 'This is too long for a letter.' });
  });
  protected readonly count = computed(
    () => this.school.students().filter(({ group }) => group === this.letter().group).length,
  );

  protected send(event: Event): void {
    event.preventDefault();
    this.form().markAsTouched();
    if (this.form().invalid()) return;
    this.toasts.show(`Sent to the parents of ${this.count()} students of ${this.letter().group}.`);
  }
}
