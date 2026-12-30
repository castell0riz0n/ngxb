import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BsFileUpload } from '@whiteink/ngxb/file-upload';
import { BsPagination } from '@whiteink/ngxb/pagination';
import { BsScheduler } from '@whiteink/ngxb/scheduler';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import { providePersian } from './public-api';

@Component({
  imports: [BsFileUpload, BsPagination, BsScheduler],
  template: `
    <bs-pagination summary [page]="3" [total]="248" />
    <bs-file-upload aria-label="مدارک" [maxFiles]="1" multiple />
    <bs-scheduler date="2027-01-01" style="block-size: 600px" />
  `,
})
class App {}

describe('providePersian', () => {
  afterEach(() => document.documentElement.removeAttribute('dir'));

  it('has all components in Persian', async () => {
    TestBed.configureTestingModule({ providers: [providePersian()] });
    await Page.open(App);
    expect(document.documentElement.dir).toBe('rtl');
    expect(el('bs-pagination').textContent).toContain('نمایش ۲۱ تا ۳۰ از ۲۴۸ مورد');
    expect(document.querySelector('bs-pagination [aria-label="صفحهٔ بعد"]')).not.toBeNull();
    expect(el('bs-scheduler').textContent).toContain('دی ۱۴۰۵');
    // Not one word of English is left, seen or read out.
    const names = [...document.querySelectorAll('[aria-label], [title], [placeholder]')].flatMap(
      (it) => ['aria-label', 'title', 'placeholder'].map((name) => it.getAttribute(name) ?? ''),
    );
    const page = document.querySelector('bs-pagination')!.parentElement!;
    expect([page.textContent, ...names].join(' ')).not.toMatch(/[A-Za-z]{2}/);
    await expectAccessible();
  });
});
