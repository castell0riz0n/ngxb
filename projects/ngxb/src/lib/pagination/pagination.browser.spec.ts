import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideBsConfig } from '@whiteink/ngxb';
import { page as view, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import { BsPagination } from './public-api';

@Component({
  imports: [BsPagination],
  template: `
    <form (submit)="submits = submits + 1; $event.preventDefault()">
      <bs-pagination
        [(page)]="page"
        [(pageSize)]="pageSize"
        [total]="total()"
        [pageSizeOptions]="options()"
        [maxPages]="maxPages()"
        [disabled]="disabled()"
        [locale]="locale()"
        goToPage
        summary
      />
    </form>
  `,
})
class Host {
  readonly page = signal(1);
  readonly pageSize = signal(10);
  readonly total = signal(200);
  readonly options = signal<readonly number[]>([10, 25, 50]);
  readonly maxPages = signal(7);
  readonly disabled = signal(false);
  readonly locale = signal<string | undefined>(undefined);
  submits = 0;
}

const buttons = () => [...document.querySelectorAll<HTMLButtonElement>('button.page-link')];
const arrow = (name: string) => el<HTMLButtonElement>(`button[aria-label="${name}"]`);
/** What stands between the arrows. */
const numbers = () =>
  [...document.querySelectorAll('.page-link')]
    .slice(2, -2)
    .map((link) => link.textContent!.trim())
    .join(' ');
const current = () => el('[aria-current=page]').textContent!.trim();
const isOff = (button: Element) => button.ariaDisabled === 'true';

describe('bs-pagination', () => {
  afterEach(async () => {
    document.documentElement.dir = '';
    document.documentElement.removeAttribute('data-bs-theme');
    await view.viewport(1280, 800);
  });

  it.each([
    [1, 200, 7, '1 2 3 4 5 … 20'],
    [4, 200, 7, '1 2 3 4 5 … 20'],
    [5, 200, 7, '1 … 4 5 6 … 20'],
    [16, 200, 7, '1 … 15 16 17 … 20'],
    [17, 200, 7, '1 … 16 17 18 19 20'],
    [20, 200, 7, '1 … 16 17 18 19 20'],
    [10, 200, 9, '1 … 8 9 10 11 12 … 20'],
    [1, 70, 7, '1 2 3 4 5 6 7'],
    [1, 71, 7, '1 2 3 4 5 … 8'],
    [1, 200, 1, '1 2 3 4 5 … 20'],
    [1, 0, 7, '1'],
    [99, 200, 7, '1 … 16 17 18 19 20'],
  ])('on page %i of %i items with %i places shows %s', async (page, total, max, wanted) => {
    await Page.open(Host, (host) => {
      host.page.set(page);
      host.total.set(total);
      host.maxPages.set(max);
    });
    expect(numbers()).toBe(wanted);
    expect(document.querySelectorAll('[aria-current]')).toHaveLength(1);
    expect(buttons().filter((button) => button.querySelector('svg'))).toHaveLength(4);
  });

  it('goes to a page, and one further or back, or to an end', async () => {
    const page = await Page.open(Host);
    const seen: number[] = [];
    for (const name of ['Page 3', 'Next page', 'Last page', 'Previous page', 'First page']) {
      await page.click(arrow(name));
      seen.push(page.host.page());
      expect(current()).toBe(String(page.host.page()));
    }
    expect(seen).toEqual([3, 4, 20, 19, 1]);
  });

  it('keeps focus on an arrow at the end, where it does nothing', async () => {
    const page = await Page.open(Host, (host) => host.page.set(19));
    expect(isOff(arrow('Next page'))).toBe(false);
    arrow('Next page').focus();
    await page.press('{Enter}');
    expect(page.host.page()).toBe(20);
    expect(document.activeElement).toBe(arrow('Next page'));
    expect([isOff(arrow('Next page')), isOff(arrow('Last page'))]).toEqual([true, true]);
    await page.press('{Enter}');
    expect(page.host.page()).toBe(20);
    expect([isOff(arrow('First page')), isOff(arrow('Previous page'))]).toEqual([false, false]);
  });

  it('says what it shows', async () => {
    const page = await Page.open(Host, (host) => {
      host.total.set(1234);
      host.page.set(124);
    });
    const text = () => el('[aria-live=polite]').textContent;
    expect(text()).toBe('Showing 1,231–1,234 of 1,234 items');
    page.host.total.set(0);
    await page.settle();
    expect(text()).toBe('No items');
  });

  it('begins at the first page with another size', async () => {
    const page = await Page.open(Host, (host) => host.page.set(4));
    const select = el<HTMLSelectElement>('select');
    expect(select.labels![0].textContent).toContain('Items per page');
    await userEvent.selectOptions(select, '50');
    await page.settle();
    expect([page.host.pageSize(), page.host.page()]).toEqual([50, 1]);
    expect(numbers()).toBe('1 2 3 4');
  });

  it('offers a size that is not among the others, or none at all', async () => {
    const page = await Page.open(Host, (host) => host.pageSize.set(15));
    const select = el<HTMLSelectElement>('select');
    expect([...select.options].map((option) => option.text)).toEqual(['10', '15', '25', '50']);
    expect(select.value).toBe('15');
    page.host.options.set([]);
    await page.settle();
    expect(document.querySelector('select')).toBeNull();
  });

  it('goes to a page that someone writes, and leaves a form alone', async () => {
    const page = await Page.open(Host);
    const field = el<HTMLInputElement>('input');
    for (const [text, wanted] of [
      ['12', 12],
      ['500', 20],
      ['0', 1],
      ['', 1],
      ['۷', 7],
    ] as const) {
      field.focus();
      if (text) await userEvent.keyboard(text);
      await page.press('{Enter}');
      expect(page.host.page()).toBe(wanted);
      expect(field.value).toBe('');
    }
    expect(page.host.submits).toBe(0);
  });

  it('does nothing while it is disabled', async () => {
    const page = await Page.open(Host, (host) => {
      host.page.set(5);
      host.disabled.set(true);
    });
    expect(
      buttons()
        .filter((button) => !isOff(button))
        .map((button) => button.ariaCurrent),
    ).toEqual(['page']);
    for (const button of buttons()) button.click();
    await page.settle();
    expect(page.host.page()).toBe(5);
    expect(
      [el<HTMLSelectElement>('select'), el<HTMLInputElement>('input')].every((e) => e.disabled),
    ).toBe(true);
  });

  it('writes numbers and texts as in the settings', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideBsConfig({
          pagination: {
            locale: 'fa-IR',
            labels: {
              page: (page) => `صفحه ${page}`,
              summary: (from, to, total) => `${from} تا ${to} از ${total}`,
            },
          },
        }),
      ],
    });
    const page = await Page.open(Host);
    expect(numbers()).toBe('۱ ۲ ۳ ۴ ۵ … ۲۰');
    expect(el('[aria-live=polite]').textContent).toBe('۱ تا ۱۰ از ۲۰۰');
    expect(arrow('صفحه ۳')).not.toBeNull();
    page.host.locale.set('en');
    await page.settle();
    expect(numbers()).toBe('1 2 3 4 5 … 20');
  });

  it.each(['ltr', 'rtl'] as const)('has the first page at the start in %s', async (dir) => {
    document.documentElement.dir = dir;
    await Page.open(Host);
    const [first, last] = [arrow('First page'), arrow('Last page')].map(
      (button) => button.getBoundingClientRect().x,
    );
    expect(first < last).toBe(dir === 'ltr');
    expect(getComputedStyle(arrow('Next page').querySelector('svg')!).scale).toBe(
      dir === 'ltr' ? 'none' : '-1 1',
    );
    expect(getComputedStyle(el('select')).backgroundPositionX).toMatch(
      dir === 'ltr' ? /^(right|calc|100%)/ : /^(left|0\.75rem|12px)/,
    );
  });

  it('only has arrows and the page itself where there is little room', async () => {
    await view.viewport(360, 700);
    await Page.open(Host, (host) => host.page.set(10));
    const visible = buttons().filter((button) => button.getClientRects().length);
    expect(visible.map((button) => button.ariaLabel)).toEqual([
      'First page',
      'Previous page',
      'Page 10',
      'Next page',
      'Last page',
    ]);
    expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth);
  });

  it.each(['light', 'dark'])('is accessible in %s', async (theme) => {
    document.documentElement.setAttribute('data-bs-theme', theme);
    await Page.open(Host, (host) => host.page.set(10));
    await expectAccessible();
  });
});
