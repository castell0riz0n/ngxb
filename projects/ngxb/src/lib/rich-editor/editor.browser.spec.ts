import { Component, LOCALE_ID, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { provideBsConfig } from '@whiteink/ngxb';
import { userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { clipboardEvent, el, enter, Page } from '../../../testing/dom';
import {
  BsRichEditor,
  BsRichEditorConfig,
  BsRichEditorMode,
  BsRichEditorTool,
  BsRichEditorToolbar,
  BsRichEditorTools,
} from './public-api';

@Component({
  imports: [BsRichEditor, BsRichEditorTools, ReactiveFormsModule],
  template: `
    <div style="width: 900px" [dir]="page()">
      <button id="before">before</button>
      <label for="text">Text</label>
      <bs-rich-editor
        inputId="text"
        placeholder="Write …"
        maxHeight="20rem"
        [bubbleMenu]="menu"
        [formControl]="control"
        [(mode)]="mode"
        [(fullscreen)]="fullscreen"
        [toolbar]="toolbar()"
        [readonly]="readonly()"
        [maxLength]="maxLength()"
        [showInvalid]="control.touched && control.invalid"
      >
        @if (hasTools()) {
          <ng-template bsRichEditorTools let-editor>
            <button id="own" (click)="editor.insertHtml('<b>Ada</b>')">Name</button>
          </ng-template>
        }
      </bs-rich-editor>
      <button id="after">after</button>
    </div>
  `,
})
class Host {
  /** It has the same buttons, and in Firefox it comes in the middle of a test. */
  readonly menu = false;
  readonly control = new FormControl('');
  readonly page = signal<'ltr' | 'rtl'>('ltr');
  readonly mode = signal<BsRichEditorMode>('wysiwyg');
  readonly fullscreen = signal(false);
  readonly toolbar = signal<BsRichEditorToolbar | false>('full');
  readonly readonly = signal(false);
  readonly maxLength = signal<number | undefined>(undefined);
  readonly hasTools = signal(false);
  readonly editor = viewChild.required(BsRichEditor);
}

const open = (value = '', setup: (host: Host) => void = () => {}) =>
  Page.open(Host, (host) => {
    host.control.setValue(value);
    setup(host);
  });
const configure = (richEditor: BsRichEditorConfig) =>
  TestBed.configureTestingModule({ providers: [provideBsConfig({ richEditor })] });
const text = () => el('#text');
const button = (label: string) => el(`[role="toolbar"] button[aria-label="${label}"]`);
const isOn = (label: string) => button(label).getAttribute('aria-pressed') === 'true';
const isOff = (label: string) =>
  button(label).matches(':disabled') || button(label).getAttribute('aria-disabled') === 'true';
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Selects from the beginning of one text to the end of another one. */
async function select(page: Page<Host>, from: string, to = from): Promise<void> {
  await enter(text());
  const find = (wanted: string) => {
    const walker = document.createTreeWalker(text(), NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) {
      const at = (walker.currentNode as Text).data.indexOf(wanted);
      if (at >= 0) return { node: walker.currentNode, at };
    }
    throw new Error(`There is no ${wanted}.`);
  };
  const [start, end] = [find(from), find(to)];
  getSelection()!.setBaseAndExtent(start.node, start.at, end.node, end.at + to.length);
  // Firefox tells of it only later.
  await wait(30);
  await page.settle();
}
/** Behind a text. */
async function put(page: Page<Host>, after: string): Promise<void> {
  await select(page, after);
  getSelection()!.collapseToEnd();
  await wait(0);
  await page.settle();
}

describe('BsRichEditor', () => {
  it('is a field of a form', async () => {
    const page = await open('<p dir="auto">a</p>');
    const { control } = page.host;
    expect(text().textContent).toBe('a');
    expect([control.dirty, control.touched]).toEqual([false, false]);
    await put(page, 'a');
    await page.press('b');
    expect(control.value).toBe('<p dir="auto">ab</p>');
    expect([control.dirty, control.touched]).toEqual([true, false]);
    await page.click('#after');
    expect(control.touched).toBe(true);

    control.setValue('<h2>c</h2>');
    await page.settle();
    expect(text().querySelector('h2')!.textContent).toBe('c');
    control.reset();
    await page.settle();
    expect(text().textContent).toBe('');
  });

  it('sends nothing for a value that it only writes in another way', async () => {
    const page = await open();
    const seen = vi.fn();
    page.host.control.valueChanges.subscribe(seen);
    page.host.control.setValue('plain <b>text</b>');
    await page.settle();
    expect(seen.mock.calls).toEqual([['plain <b>text</b>']]);
    expect(page.host.control.dirty).toBe(false);
  });

  it('is empty when nothing is in it', async () => {
    const page = await open('<p dir="auto">a</p>');
    page.host.control.addValidators(Validators.required);
    await put(page, 'a');
    await page.press('{Backspace}');
    expect(page.host.control.value).toBe('');
    expect(page.host.control.errors).toEqual({ required: true });
    expect(page.host.editor().isEmpty()).toBe(true);
    expect(getComputedStyle(text().firstElementChild!, '::before').content).toBe('"Write …"');
  });

  it.each<[BsRichEditorTool, string, string]>([
    ['bold', 'Bold', '<p dir="auto"><strong>word</strong></p>'],
    ['italic', 'Italic', '<p dir="auto"><em>word</em></p>'],
    ['underline', 'Underline', '<p dir="auto"><u>word</u></p>'],
    ['strike', 'Strikethrough', '<p dir="auto"><s>word</s></p>'],
    ['sub', 'Subscript', '<p dir="auto"><sub>word</sub></p>'],
    ['sup', 'Superscript', '<p dir="auto"><sup>word</sup></p>'],
    ['code', 'Code', '<p dir="auto"><code dir="ltr">word</code></p>'],
    ['bulletList', 'Bullet list', '<ul dir="auto"><li>word</li></ul>'],
    ['orderedList', 'Numbered list', '<ol dir="auto"><li>word</li></ol>'],
    ['taskList', 'Task list', '<ul dir="auto" class="ngxb-tasks"><li>word</li></ul>'],
    ['quote', 'Quote', '<blockquote dir="auto"><p>word</p></blockquote>'],
    ['alignCenter', 'Centre', '<p dir="auto" class="text-center">word</p>'],
    ['alignEnd', 'Align to the end', '<p dir="auto" class="text-end">word</p>'],
    ['alignJustify', 'Justify', '<p dir="auto" class="ngxb-justify">word</p>'],
    ['dirLtr', 'Paragraph left to right', '<p dir="ltr">word</p>'],
    ['dirRtl', 'Paragraph right to left', '<p dir="rtl">word</p>'],
    ['inlineLtr', 'Words left to right', '<p dir="auto"><span dir="ltr">word</span></p>'],
    ['inlineRtl', 'Words right to left', '<p dir="auto"><span dir="rtl">word</span></p>'],
    ['bdi', 'Words on their own', '<p dir="auto"><bdi>word</bdi></p>'],
  ])('puts %s on and shows it', async (_, label, html) => {
    const page = await open('word');
    const { control } = page.host;
    await select(page, 'word');
    expect(isOn(label)).toBe(false);
    await page.click(button(label));
    expect(control.value).toBe(html);
    expect(isOn(label)).toBe(true);
    expect(document.activeElement).toBe(text());
    if (/^(Align|Centre|Justify|Paragraph)/.test(label)) return;
    await page.click(button(label));
    expect(control.value).toBe('<p dir="auto">word</p>');
    expect(isOn(label)).toBe(false);
  });

  it('begins at the edge of its box, also when it is empty', async () => {
    await open('');
    const width = (selector: string) => el(selector).getBoundingClientRect().width;
    expect(width('.ProseMirror')).toBeCloseTo(el('.box').clientWidth, 0);
  });

  it('has menus for what has several values', async () => {
    const page = await open('word');
    const { control } = page.host;
    const choose = async (label: string, choice: string) => {
      await page.click(button(label));
      const menu = button(label).getAttribute('aria-controls')!;
      const items = [...document.querySelectorAll<HTMLElement>(`#${menu} button`)];
      await page.click(items.find((item) => item.textContent!.trim() === choice)!);
    };
    await select(page, 'word');
    await choose('Heading', 'Heading 2');
    expect(control.value).toBe('<h2 dir="auto">word</h2>');
    await page.click(button('Heading'));
    expect(el('.menu:popover-open [aria-checked="true"]').textContent!.trim()).toBe('Heading 2');
    await page.press('{Escape}');
    await choose('Heading', 'Paragraph');
    await choose('Text colour', 'Danger');
    await choose('Highlight', 'Marker');
    expect(control.value).toBe(
      '<p dir="auto"><mark><span class="fg-emphasis-danger">word</span></mark></p>',
    );
    await choose('Text colour', 'No colour');
    await choose('Highlight', 'No colour');
    await choose('Code block', 'TypeScript');
    expect(control.value).toBe('<pre dir="ltr"><code class="language-ts">word</code></pre>');
    await choose('Code block', 'Plain text');
    expect(control.value).toBe('<pre dir="ltr"><code>word</code></pre>');
    page.host.editor().run('codeBlock');
    await page.settle();
    await put(page, 'wo');
    await choose('Invisible signs', 'Half-space');
    expect(control.value).toBe('<p dir="auto">wo\u200crd</p>');
  });

  it('clears the formatting, and leaves the links', async () => {
    const page = await open(
      '<h2 dir="rtl" class="text-center"><b>a</b> <a href="/b"><i>b</i></a></h2>',
    );
    await select(page, 'a', 'b');
    await page.click(button('Clear the formatting'));
    expect(page.host.control.value).toBe('<p dir="rtl">a <a href="/b">b</a></p>');
  });

  it('gives a whole list or quote one direction, and keeps it', async () => {
    const page = await open('<p dir="rtl">یک</p>');
    const { control } = page.host;
    await put(page, 'یک');
    await page.click(button('Bullet list'));
    expect(control.value).toBe('<ul dir="rtl"><li>یک</li></ul>');
    await page.press('{Enter}دو');
    await page.click(button('Paragraph left to right'));
    expect(control.value).toBe('<ul dir="ltr"><li>یک</li><li>دو</li></ul>');
    await page.click(button('Numbered list'));
    expect(control.value).toBe('<ol dir="ltr"><li>یک</li><li>دو</li></ol>');
    await page.click(button('Task list'));
    await page.press('{Control>}{Enter}{/Control}');
    expect(control.value).toBe(
      '<ul dir="ltr" class="ngxb-tasks"><li>یک</li><li class="ngxb-done">دو</li></ul>',
    );
    await page.press('{Enter}{Enter}سه');
    expect(control.value).toContain('</ul><p dir="ltr">سه</p>');
  });

  it('goes on in the direction of the line before', async () => {
    const page = await open('<p dir="rtl" class="text-center">یک</p>');
    await put(page, 'یک');
    await page.press('{Enter}دو');
    expect(page.host.control.value).toBe(
      '<p dir="rtl" class="text-center">یک</p><p dir="rtl" class="text-center">دو</p>',
    );
    page.host.control.setValue('<h2 dir="auto">سلام</h2>');
    await page.settle();
    await put(page, 'سلام');
    await page.press('{Enter}');
    // Nothing is in it yet that could tell.
    expect(getComputedStyle(text().lastElementChild!).direction).toBe('rtl');
    await page.press('a');
    expect(getComputedStyle(text().lastElementChild!).direction).toBe('ltr');
    expect(page.host.control.value).toBe('<h2 dir="auto">سلام</h2><p dir="auto">a</p>');
  });

  it('keeps the half-space and the direction marks', async () => {
    const page = await open('<p dir="rtl">می‌روم\u200f!</p>');
    await put(page, '!');
    await page.press('!');
    expect(page.host.control.value).toBe('<p dir="rtl">می‌روم\u200f!!</p>');
  });

  it('knows its keys', async () => {
    const page = await open('word');
    const { control } = page.host;
    await select(page, 'word');
    await page.press('{Control>}b{/Control}');
    expect(control.value).toContain('<strong>');
    await page.press('{Control>}z{/Control}');
    expect(control.value).toBe('<p dir="auto">word</p>');
    await page.press('{Control>}y{/Control}');
    expect(control.value).toContain('<strong>');
    await page.press('{Control>}{ShiftRight>}{/ShiftRight}{/Control}');
    expect(control.value).toContain('dir="rtl"');
    await page.press('{Control>}{Shift>}f{/Shift}{/Control}');
    expect(page.host.fullscreen()).toBe(true);
    await page.press('{Escape}');
    expect(page.host.fullscreen()).toBe(false);
    await page.press('{Alt>}{F10}{/Alt}');
    expect(document.activeElement!.closest('[role="toolbar"]')).not.toBeNull();
    // A menu closes first.
    await page.click(button('Heading'));
    expect(button('Heading').getAttribute('aria-expanded')).toBe('true');
    await page.press('{Escape}');
    expect(button('Heading').getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(button('Heading'));
    await page.press('{Enter}');
    await page.press('{Escape}');
    expect(document.activeElement).toBe(button('Heading'));
    await page.press('{Escape}');
    expect(document.activeElement).toBe(text());
    // Also there, one key does one thing.
    page.host.fullscreen.set(true);
    await page.settle();
    button('Bold').focus();
    await page.press('{Escape}');
    expect(document.activeElement).toBe(text());
    expect(page.host.fullscreen()).toBe(true);
    await page.press('{Escape}');
    expect(page.host.fullscreen()).toBe(false);
  });

  it('moves items with Tab, and lets people leave', async () => {
    const page = await open('<ul dir="auto"><li>a</li><li>b</li></ul>');
    const { control } = page.host;
    await put(page, 'b');
    await page.press('{Tab}');
    expect(control.value).toBe('<ul dir="auto"><li>a<ul dir="auto"><li>b</li></ul></li></ul>');
    await page.press('{Shift>}{Tab}{/Shift}');
    expect(control.value).toBe('<ul dir="auto"><li>a</li><li>b</li></ul>');
    await page.press('{Escape}{Tab}');
    expect(document.activeElement!.id).toBe('after');
    control.setValue('c');
    await page.settle();
    await put(page, 'c');
    await page.press('{Tab}');
    expect(document.activeElement!.id).toBe('after');
  });

  it('makes, changes and removes links', async () => {
    const page = await open('one word');
    const { control } = page.host;
    await select(page, 'word');
    await page.press('{Control>}k{/Control}');
    await wait(20);
    const field = () => el<HTMLInputElement>('bs-link-form input');
    expect(document.activeElement).toBe(field());
    await page.press('javascript:alert(1){Enter}');
    expect(field().getAttribute('aria-invalid')).toBe('true');
    expect(control.value).toBe('one word');
    await expectAccessible();
    await userEvent.clear(field());
    await page.press('example.com{Enter}');
    expect(control.value).toBe('<p dir="auto">one <a href="https://example.com">word</a></p>');
    expect(document.activeElement).toBe(text());

    await put(page, 'wo');
    expect(button('Link').classList).toContain('active');
    await page.click(button('Link'));
    await wait(20);
    expect(field().value).toBe('https://example.com');
    // Not with the mouse: in Safari, a click gives a checkbox no focus.
    el('bs-link-form input[type="checkbox"]').focus();
    await page.press(' ');
    await page.press('{Enter}');
    expect(control.value).toBe(
      '<p dir="auto">one <a href="https://example.com" target="_blank" rel="noopener noreferrer">word</a></p>',
    );
    await page.click(button('Link'));
    await page.click('bs-link-form .theme-danger');
    expect(control.value).toBe('<p dir="auto">one word</p>');
    await page.click(button('Link'));
    await page.press('{Escape}');
    expect(document.querySelector('bs-link-form')).toBeNull();
    expect(document.activeElement).toBe(text());
  });

  it('makes a link of words when an address is pasted over them', async () => {
    const page = await open('one word');
    await select(page, 'word');
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/plain', 'https://a.test/b');
    text().dispatchEvent(clipboardEvent('paste', clipboardData));
    expect(page.host.control.value).toBe(
      '<p dir="auto">one <a href="https://a.test/b">word</a></p>',
    );
  });

  it('has a line to write on behind a rule', async () => {
    const page = await open('a');
    await put(page, 'a');
    await page.click(button('Line'));
    expect(page.host.control.value).toBe('<p dir="auto">a</p><hr>');
    await page.press('b');
    expect(page.host.control.value).toBe('<p dir="auto">a</p><hr><p dir="auto">b</p>');
  });

  it('shows the text as it will be, and its HTML', async () => {
    const page = await open('<ul dir="auto"><li>a</li></ul>');
    const { control, mode } = page.host;
    await page.click(button('Preview'));
    expect(el('.prose.text[role="region"]').innerHTML).toBe('<ul dir="auto"><li>a</li></ul>');
    expect(isOff('Bold')).toBe(true);
    await page.click(button('As wide as a phone'));
    expect(el('.prose.text[role="region"]').offsetWidth).toBe(390);
    await expectAccessible();

    await page.click(button('HTML'));
    const source = el<HTMLTextAreaElement>('textarea');
    expect(source.value).toBe('<ul dir="auto">\n  <li>a</li>\n</ul>');
    await expectAccessible();
    await userEvent.fill(source, '<p onclick="a()">b<script>c()</script></p>');
    await page.settle();
    expect(control.value).toBe('<p dir="auto">b</p>');
    expect(source.value).toContain('onclick');
    control.setValue('<p dir="auto">d</p>');
    await page.settle();
    expect(source.value).toBe('<p dir="auto">d</p>');
    mode.set('wysiwyg');
    await page.settle();
    expect(text().textContent).toBe('d');
  });

  it('counts the text and not the tags', async () => {
    const page = await open('<p><b>می‌روم</b> a</p><p>b</p>', (host) => host.maxLength.set(8));
    const { control, editor } = page.host;
    expect(editor().counts()).toEqual({ words: 3, characters: 8 });
    expect(control.valid).toBe(true);
    await put(page, 'b');
    await page.press('c');
    expect(control.errors).toEqual({ maxlength: { requiredLength: 8, actualLength: 9 } });
    await vi.waitFor(() => expect(el('.is-over').textContent).toBe('9 of 8 characters'));
    // From right to left, the number stays before its words, and both counts at the start.
    page.host.page.set('rtl');
    await page.settle();
    expect(getComputedStyle(el('.is-over bdi')).direction).toBe('ltr');
    const [words, characters, mode] = [...document.querySelectorAll('.status > *')].map(
      (part) => part.getBoundingClientRect().left,
    );
    expect(words - characters).toBeLessThan(characters - mode);
  });

  it('cannot be changed while it is read-only or off', async () => {
    const page = await open('word', (host) => host.readonly.set(true));
    expect(text().getAttribute('contenteditable')).toBe('false');
    expect(text().getAttribute('aria-readonly')).toBe('true');
    expect(text().tabIndex).toBe(0);
    page.host.editor().run('bold');
    page.host.editor().insertHtml('a');
    expect(page.host.control.value).toBe('word');
    expect(isOff('Bold') && isOff('Heading') && isOff('Undo')).toBe(true);

    page.host.readonly.set(false);
    page.host.control.disable();
    await page.settle();
    expect(text().getAttribute('aria-disabled')).toBe('true');
    expect(text().hasAttribute('tabindex')).toBe(false);
    page.host.control.enable();
    await page.settle();
    expect(text().getAttribute('contenteditable')).toBe('true');
  });

  it('has the name of its label, which leads to it', async () => {
    const page = await open();
    expect(text().getAttribute('aria-label')).toBe('Text');
    expect(text().getAttribute('role')).toBe('textbox');
    await page.click('label');
    expect(document.activeElement).toBe(text());
  });

  it('takes buttons of the app, and gives the text in other forms', async () => {
    const page = await open('Dear ', (host) => {
      host.hasTools.set(true);
      host.toolbar.set([['bold']]);
    });
    await put(page, 'Dear');
    await page.click('#own');
    expect(page.host.control.value).toBe('<p dir="auto">Dear<strong>Ada</strong></p>');
    expect(page.host.editor().getText()).toBe('DearAda');
    expect(page.host.editor().getJSON()!.content![0].type).toBe('paragraph');
    expect(document.querySelectorAll('[role="toolbar"] button')).toHaveLength(2);
    page.host.toolbar.set(false);
    await page.settle();
    expect(document.querySelector('[role="toolbar"]')).toBeNull();
  });

  it('takes its texts, colours and numbers from the app', async () => {
    TestBed.configureTestingModule({ providers: [{ provide: LOCALE_ID, useValue: 'fa' }] });
    configure({
      toolbar: [['bold', 'color']],
      defaultDir: 'rtl',
      colors: [{ label: 'سرخ', class: 'fg-danger' }],
      labels: { tools: { bold: 'پررنگ' } as never, words: (count) => `${count} واژه` },
      icons: { bold: 'bi bi-type-bold' },
    });
    const page = await open('<p><span class="fg-danger">یک</span> دو</p>', (host) =>
      host.toolbar.set([['bold', 'color']]),
    );
    expect(button('پررنگ').querySelector('i.bi-type-bold')).not.toBeNull();
    expect(el('.status').textContent).toContain('۲ واژه');
    expect(text().querySelector('p')!.dir).toBe('rtl');
    expect(text().querySelector('.fg-danger')).not.toBeNull();
    await expectAccessible();
  });

  it.each(['ltr', 'rtl'] as const)('is accessible in %s', async (dir) => {
    await open(
      `<h2 dir="${dir}">Title</h2><p>a <mark>b</mark> <mark class="bg-subtle-info">c</mark>
      <span class="fg-emphasis-warning">d</span> <a href="/">e</a></p>
      <ul class="ngxb-tasks"><li class="ngxb-done">f</li></ul>`,
      (host) => host.page.set(dir),
    );
    await expectAccessible();
  });

  it('works without a form', async () => {
    @Component({
      imports: [BsRichEditor, FormsModule],
      template: `<bs-rich-editor aria-label="A" inputId="text" [(value)]="value" />`,
    })
    class Plain {
      readonly value = signal('<p dir="auto">a</p>');
    }
    const page = await Page.open(Plain);
    page.host.value.set('b');
    await page.settle();
    expect(text().textContent).toBe('b');
    await userEvent.type(text(), 'c');
    expect(page.host.value()).toContain('c');
  });

  it('leaves nothing behind', async () => {
    const page = await open('a');
    await put(page, 'a');
    await page.press('b');
    page.fixture.destroy();
    await wait(200);
    expect(document.querySelector('.ProseMirror')).toBeNull();
  });
});
