import { Component, signal, viewChild } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import { BsRichEditor, BsRichEditorToolbar } from './public-api';

@Component({
  imports: [BsRichEditor, ReactiveFormsModule],
  template: `
    <div style="padding-top: 6rem" [dir]="dir()">
      <bs-rich-editor
        aria-label="Text"
        inputId="text"
        [toolbar]="toolbar()"
        [formControl]="control"
        [bubbleMenu]="hasMenu()"
        [dirBadges]="hasBadges()"
        [readonly]="readonly()"
      />
      <button type="button" id="after">After</button>
    </div>
  `,
})
class Host {
  readonly control = new FormControl('');
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly toolbar = signal<BsRichEditorToolbar | false>('standard');
  readonly hasMenu = signal(true);
  readonly hasBadges = signal(false);
  readonly readonly = signal(false);
  readonly editor = viewChild.required(BsRichEditor);
}

const open = (value: string, setup: (host: Host) => void = () => {}) =>
  Page.open(Host, (host) => {
    host.control.setValue(value);
    setup(host);
  });
const text = () => el('#text');
const menu = () => document.querySelector<HTMLElement>('[role="toolbar"][aria-label="Selection"]');
const isOpen = () => !!menu()?.checkVisibility({ opacityProperty: true });
const button = (label: string) => menu()!.querySelector<HTMLElement>(`[aria-label="${label}"]`)!;
const settle = async (page: Page<Host>) => {
  await new Promise((resolve) => setTimeout(resolve, 30));
  await page.settle();
};
const select = async (page: Page<Host>, node: Node = text().querySelector('p')!) => {
  text().focus();
  await settle(page);
  getSelection()!.selectAllChildren(node);
  await settle(page);
};

describe('The menu for selected words in BsRichEditor', () => {
  it.each(['ltr', 'rtl'] as const)('stands above them in %s, and changes them', async (dir) => {
    const words = dir === 'rtl' ? 'سلام دنیا' : 'hello world';
    const before = `<p dir="${dir}">1</p>`.repeat(3);
    const page = await open(`${before}<p dir="${dir}">${words}</p>`, (host) => host.dir.set(dir));
    text().focus();
    await settle(page);
    expect(isOpen()).toBe(false);
    await select(page, text().lastElementChild!);
    await expect.poll(isOpen).toBe(true);
    await expectAccessible();
    const box = menu()!.getBoundingClientRect();
    const range = getSelection()!.getRangeAt(0).getBoundingClientRect();
    expect(box.bottom).toBeLessThanOrEqual(range.top);
    expect(box.top).toBeGreaterThan(range.top - 100);
    await page.click(button('Bold'));
    expect(page.host.control.value).toBe(`${before}<p dir="${dir}"><strong>${words}</strong></p>`);
    // The words are still selected, so they can get more.
    expect(isOpen()).toBe(true);
    expect(button('Bold').getAttribute('aria-pressed')).toBe('true');
    getSelection()!.collapseToEnd();
    await settle(page);
    expect(isOpen()).toBe(false);
  });

  it('stands below the first line, so that it does not cover the toolbar', async () => {
    const page = await open('<p dir="ltr">hello</p>');
    await select(page);
    await expect.poll(isOpen).toBe(true);
    const { bottom } = getSelection()!.getRangeAt(0).getBoundingClientRect();
    expect(menu()!.getBoundingClientRect().top).toBeGreaterThanOrEqual(bottom);
  });

  it('can be reached and left with the keyboard', async () => {
    const page = await open('<p dir="ltr">hello</p>', (host) => host.toolbar.set(false));
    await select(page);
    await expect.poll(isOpen).toBe(true);
    await page.press('{Alt>}{F10}{/Alt}');
    expect(document.activeElement).toBe(button('Bold'));
    await page.press('{ArrowRight}{Enter}');
    expect(page.host.control.value).toBe('<p dir="ltr"><em>hello</em></p>');
    expect(document.activeElement).toBe(text());
    await page.press('{Alt>}{F10}{/Alt}');
    await page.press('{Escape}');
    expect(document.activeElement).toBe(text());
    expect(isOpen()).toBe(false);
    // It comes back for other words.
    getSelection()!.collapseToEnd();
    await settle(page);
    await select(page);
    await expect.poll(isOpen).toBe(true);
    await page.click('#after');
    expect(isOpen()).toBe(false);
  });

  it('makes room for the form of a link', async () => {
    const page = await open('<p dir="ltr">hello</p>');
    await select(page);
    await expect.poll(isOpen).toBe(true);
    await page.click(button('Link'));
    expect(document.querySelector('bs-link-form')).not.toBeNull();
    expect(isOpen()).toBe(false);
  });

  it('is not there in code, for people who cannot write, and if nobody wants it', async () => {
    const page = await open('<pre><code>let a</code></pre><p dir="ltr">b</p>');
    await select(page, text().querySelector('pre')!);
    expect(isOpen()).toBe(false);
    page.host.hasMenu.set(false);
    await select(page);
    expect(isOpen()).toBe(false);
    page.host.hasMenu.set(true);
    page.host.readonly.set(true);
    await page.settle();
    await select(page);
    expect(isOpen()).toBe(false);
  });
});

describe('The badges for directions in BsRichEditor', () => {
  it('names the direction of each block beside it, and never in the value', async () => {
    const value =
      '<h2 dir="ltr">a</h2><p dir="rtl">ب</p><ul dir="auto"><li>c</li></ul><div class="table-responsive"><table dir="rtl" class="table"><tbody><tr><td dir="auto">d</td></tr></tbody></table></div>';
    const page = await open(value, (host) => host.hasBadges.set(true));
    const badges = () =>
      [...text().querySelectorAll<HTMLElement>('[data-dir-badge]')].map(
        (block) => getComputedStyle(block, '::after').content.split('"')[1],
      );
    expect(badges()).toEqual(['LTR', 'RTL', 'Auto', 'RTL', 'Auto']);
    await expectAccessible();
    // They are small, and not cut off at the edge.
    const heading = text().querySelector('h2')!;
    const { fontSize, left } = getComputedStyle(heading, '::after');
    expect(fontSize).toBe('10px');
    expect(heading.getBoundingClientRect().left + Number.parseFloat(left)).toBeGreaterThan(
      text().getBoundingClientRect().left,
    );
    text().focus();
    page.host.editor().run('dirRtl');
    expect(badges()[0]).toBe('RTL');
    expect(page.host.control.value).toBe(value.replace('h2 dir="ltr"', 'h2 dir="rtl"'));
    page.host.hasBadges.set(false);
    await page.settle();
    expect(badges()).toEqual([]);
  });
});
