import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { BsNumericOnly } from '@whiteink/ngxb/directives';
import { userEvent } from 'vitest/browser';
import { el, Page } from '../../../testing/dom';
import { BsBankNumberPipe, BsPersianText, BsPersianWordsPipe } from './public-api';

@Component({
  imports: [
    BsBankNumberPipe,
    BsNumericOnly,
    BsPersianText,
    BsPersianWordsPipe,
    ReactiveFormsModule,
  ],
  template: `
    <input id="name" aria-label="Name" bsPersianText [digits]="digits()" [formControl]="name" />
    <textarea id="note" aria-label="Note" bsPersianText></textarea>
    <input id="code" aria-label="Code" bsPersianText digits="latn" bsNumericOnly />
    <p id="words">{{ 12 | bsPersianWords }} {{ 3 | bsPersianWords: { ordinal: true } }}</p>
    <p id="card">{{ '6037701689095443' | bsBankNumber }}{{ null | bsBankNumber }}</p>
  `,
})
class Fields {
  readonly digits = signal<'latn' | 'arabext' | undefined>(undefined);
  readonly name = new FormControl('');
}

describe('bsPersianText', () => {
  const field = (id: string) => el<HTMLInputElement>(`#${id}`);

  it('changes the letters as people type, and tells the form', async () => {
    const { host } = await Page.open(Fields);
    await userEvent.type(field('name'), 'علي ك۱2');
    expect(field('name').value).toBe('علی ک۱2');
    expect(host.name.value).toBe('علی ک۱2');
    await userEvent.type(field('note'), 'كي');
    expect(field('note').value).toBe('کی');
  });

  it('keeps the caret, and changes what is pasted', async () => {
    const { host } = await Page.open(Fields, (it) => it.digits.set('latn'));
    await userEvent.type(field('name'), 'سلام');
    field('name').setSelectionRange(2, 2);
    // Two of these signs go away.
    document.execCommand('insertText', false, 'يـ۱ـ');
    expect([field('name').value, field('name').selectionStart]).toEqual(['سلی1ام', 4]);
    expect(host.name.value).toBe('سلی1ام');
  });

  it('works with bsNumericOnly', async () => {
    await Page.open(Fields);
    await userEvent.type(field('code'), '۱۲x٣');
    expect(field('code').value).toBe('123');
  });

  it('writes in a template', async () => {
    await Page.open(Fields);
    expect(el('#words').textContent).toBe('دوازده سوم');
    expect(el('#card').textContent).toBe('6037 7016 8909 5443');
  });
});
