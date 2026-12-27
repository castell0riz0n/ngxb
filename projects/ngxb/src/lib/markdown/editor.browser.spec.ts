import { Component, LOCALE_ID, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { provideBsConfig } from '@whiteink/ngxb';
import { userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { clipboardEvent, el, Page } from '../../../testing/dom';
import {
  BsMarkdownDir,
  BsMarkdownEditor,
  BsMarkdownEditorConfig,
  BsMarkdownMode,
  BsMarkdownToolbar,
  BsMarkdownTools,
} from './public-api';

@Component({
  imports: [BsMarkdownEditor, BsMarkdownTools, ReactiveFormsModule],
  template: `
    <div [style.width.px]="width()" [dir]="page()">
      <button id="before">before</button>
      <label for="text">Text</label>
      <bs-markdown-editor
        inputId="text"
        [formControl]="control"
        [(mode)]="mode"
        [(dir)]="dir"
        [(fullscreen)]="fullscreen"
        [toolbar]="toolbar()"
        [readonly]="readonly()"
        [autoResize]="autoResize()"
        [statusBar]="statusBar()"
        [maxLength]="maxLength()"
        [showInvalid]="control.invalid"
        maxHeight="15rem"
      >
        @if (hasTools()) {
          <ng-template bsMarkdownTools let-editor>
            <button id="own" (click)="editor.insert('☺')">Smile</button>
          </ng-template>
        }
      </bs-markdown-editor>
      <button id="after">after</button>
    </div>
  `,
})
class Host {
  readonly control = new FormControl('');
  readonly width = signal(900);
  readonly page = signal<'ltr' | 'rtl'>('ltr');
  readonly mode = signal<BsMarkdownMode>('write');
  readonly dir = signal<BsMarkdownDir>('auto');
  readonly fullscreen = signal(false);
  readonly toolbar = signal<BsMarkdownToolbar | false>('full');
  readonly readonly = signal(false);
  readonly autoResize = signal(false);
  readonly statusBar = signal(true);
  readonly maxLength = signal<number | undefined>(undefined);
  readonly hasTools = signal(false);
  readonly editor = viewChild.required(BsMarkdownEditor);
}

const open = (value = '', setup: (host: Host) => void = () => {}) =>
  Page.open(Host, (host) => {
    host.control.setValue(value);
    setup(host);
  });
const configure = (editor: BsMarkdownEditorConfig) =>
  TestBed.configureTestingModule({ providers: [provideBsConfig({ markdown: { editor } })] });
const field = () => el<HTMLTextAreaElement>('#text');
const select = (start: number, end = start) => {
  field().focus();
  field().setSelectionRange(start, end);
};
const button = (label: string) => el(`[role="toolbar"] button[aria-label^="${label}"]`);
const isOff = (label: string) => button(label).getAttribute('aria-disabled') === 'true';
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const selected = () => field().value.slice(field().selectionStart, field().selectionEnd);

describe('BsMarkdownEditor', () => {
  it('is a field of a form', async () => {
    const page = await open('a');
    const { control } = page.host;
    expect(field().value).toBe('a');
    expect(control.dirty).toBe(false);
    await page.click('#text');
    await page.press('{Control>}{End}{/Control}b');
    expect(control.value).toBe('ab');
    expect([control.dirty, control.touched]).toEqual([true, false]);
    await page.click('#after');
    expect(control.touched).toBe(true);
    control.setValue(null);
    await page.settle();
    expect(field().value).toBe('');
    control.disable();
    await page.settle();
    expect(field().disabled).toBe(true);
    expect(isOff('Bold')).toBe(true);
  });

  it('works with ngModel, and empties with its form', async () => {
    @Component({
      imports: [BsMarkdownEditor, FormsModule],
      template: `<form>
        <bs-markdown-editor name="text" aria-label="Text" inputId="text" [(ngModel)]="text" />
        <button type="reset">Reset</button>
      </form>`,
    })
    class Form {
      readonly text = signal<string | null>('a');
    }
    const page = await Page.open(Form);
    expect(field().value).toBe('a');
    expect(field().getAttribute('aria-label')).toBe('Text');
    expect(el('bs-markdown-editor').hasAttribute('aria-label')).toBe(false);
    page.host.text.set('b');
    await page.settle();
    expect(field().value).toBe('b');
    await page.click('[type=reset]');
    await wait(10);
    await page.settle();
    expect(page.host.text()).toBeNull();
    expect(field().value).toBe('');
  });

  it('does not change a value by showing it', async () => {
    const page = await open('a\r\nb');
    expect(page.host.control.value).toBe('a\r\nb');
    expect(page.host.control.dirty).toBe(false);
    select(0, 1);
    await page.click(button('Bold'));
    expect(page.host.control.value).toBe('**a**\nb');
  });

  it('formats what is selected, and keeps the selection', async () => {
    const page = await open('one two');
    select(4, 7);
    await page.click(button('Bold'));
    expect(page.host.control.value).toBe('one **two**');
    expect(selected()).toBe('two');
    expect(document.activeElement).toBe(field());
    await page.press('{Control>}i{/Control}');
    expect(page.host.control.value).toBe('one ***two***');
    await page.press('{Control>}b{/Control}');
    expect(page.host.control.value).toBe('one *two*');
    await page.press('{Control>}k{/Control}');
    expect(page.host.control.value).toBe('one *[two](url)*');
    expect(selected()).toBe('url');
  });

  it('makes headings and tables', async () => {
    const page = await open('one');
    select(1);
    await page.click(button('Heading'));
    await page.click([...document.querySelectorAll<HTMLElement>('.menu-item')][1]);
    expect(page.host.control.value).toBe('## one');
    expect(document.activeElement).toBe(field());
    await page.click(button('Table'));
    await expect.poll(() => document.activeElement?.matches('bs-table-picker input')).toBe(true);
    await expectAccessible();
    await userEvent.fill(document.activeElement!, '1');
    await page.press('{Enter}');
    expect(page.host.control.value).toBe(
      '## one\n\n|   |   |   |\n| --- | --- | --- |\n|   |   |   |\n',
    );
    expect(document.activeElement).toBe(field());
    page.host.editor().undo();
    await expect.poll(() => document.querySelector('bs-table-picker')).toBeNull();
    await page.click(button('Table'));
    // The second row, the third column.
    await page.click(document.querySelectorAll<HTMLElement>('.squares span')[10]);
    expect(page.host.control.value).toBe(
      '## one\n\n|   |   |   |\n| --- | --- | --- |\n|   |   |   |\n|   |   |   |\n',
    );
  });

  it('undoes what was typed and what buttons did', async () => {
    const page = await open('a');
    expect([isOff('Undo'), isOff('Redo')]).toEqual([true, true]);
    select(1);
    await page.press(' b');
    await page.press('{Shift>}{ArrowLeft}{/Shift}');
    await page.click(button('Bold'));
    expect(field().value).toBe('a **b**');
    await page.press('{Control>}z{/Control}');
    expect([field().value, selected()]).toEqual(['a b', 'b']);
    await page.click(button('Undo'));
    expect(page.host.control.value).toBe('a');
    expect(isOff('Undo')).toBe(true);
    await page.press('{Control>}{Shift>}z{/Shift}{/Control}');
    expect(page.host.control.value).toBe('a b');
    await page.press('{Control>}y{/Control}');
    expect(page.host.control.value).toBe('a **b**');
    // A text from the app is the beginning of a new history.
    page.host.control.setValue('new');
    await page.settle();
    expect([isOff('Undo'), isOff('Redo')]).toEqual([true, true]);
    await page.press('{Control>}z{/Control}');
    expect(field().value).toBe('new');
  });

  it('undoes for the browser, too', async () => {
    const page = await open('a');
    select(1);
    await page.press('b');
    const event = new InputEvent('beforeinput', { inputType: 'historyUndo', cancelable: true });
    field().dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(page.host.control.value).toBe('a');
  });

  it('goes on with a list, and lets Tab out of the field', async () => {
    const page = await open('- a');
    select(3);
    await page.press('{Enter}b{Tab}');
    expect(field().value).toBe('- a\n    - b');
    await page.press('{Shift>}{Tab}{/Shift}{Enter}{Enter}c');
    expect(field().value).toBe('- a\n- b\nc');
    await page.press('{Tab}');
    expect(document.activeElement!.id).toBe('after');
    select(2);
    await page.press('{Escape}{Tab}');
    expect(document.activeElement!.id).toBe('after');
    select(2);
    await page.press('{Escape}{Shift>}{Tab}{/Shift}');
    expect(document.activeElement!.closest('[role=toolbar]')).toBeTruthy();
    expect(field().value).toBe('- a\n- b\nc');
    const hint = field().getAttribute('aria-describedby')!;
    expect(document.getElementById(hint)!.textContent).toContain('Escape');
  });

  it('leaves the keys to a method of input', async () => {
    const page = await open('- a');
    select(3);
    for (const init of [{ isComposing: true }, { keyCode: 229 }]) {
      const event = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true, ...init });
      field().dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    }
    expect(page.host.control.value).toBe('- a');
  });

  it('makes a link of an address that is pasted over a text', async () => {
    const page = await open('see this');
    select(4, 8);
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/plain', 'https://a.test');
    field().dispatchEvent(clipboardEvent('paste', clipboardData));
    expect(page.host.control.value).toBe('see [this](https://a.test)');
  });

  it('has a toolbar that is one stop', async () => {
    const page = await open('a');
    await page.click('#before');
    await page.press('{Tab}{Tab}');
    expect(document.activeElement).toBe(field());
    await page.press('{Alt>}{F10}{/Alt}');
    expect(document.activeElement).toBe(button('Undo'));
    await page.press('{ArrowRight}{ArrowRight}{ArrowRight}');
    expect(document.activeElement).toBe(button('Bold'));
    expect(button('Bold').title).toMatch(/^Bold \(.+B\)$/);
    expect(button('Bold').getAttribute('aria-keyshortcuts')).toMatch(/\+B$/i);
    await page.press('{Enter}');
    expect(document.activeElement).toBe(field());
    await page.press('{Alt>}{F10}{/Alt}');
    await page.press('{Escape}');
    expect(document.activeElement).toBe(field());
    // A menu closes first.
    await page.click(button('Heading'));
    await page.press('{Escape}');
    expect(button('Heading').getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(button('Heading'));
    // In full screen too, one key does one thing.
    page.host.fullscreen.set(true);
    await page.settle();
    button('Bold').focus();
    await page.press('{Escape}');
    expect(document.activeElement).toBe(field());
    expect(page.host.fullscreen()).toBe(true);
  });

  it('shows a preview a moment later', async () => {
    const page = await open('**a**', (host) => host.mode.set('split'));
    expect(el('.preview strong').textContent).toBe('a');
    select(5);
    await page.press(' b');
    expect(el('.preview').textContent!.trim()).toBe('a');
    await expect.poll(() => el('.preview').textContent!.trim()).toBe('a b');
    expect(field().getBoundingClientRect().height).toBe(
      el('.preview').getBoundingClientRect().height,
    );
    await page.click(button('Preview'));
    expect(page.host.mode()).toBe('preview');
    expect(field().checkVisibility()).toBe(false);
    expect(isOff('Bold')).toBe(true);
    expect(button('Preview').getAttribute('aria-pressed')).toBe('true');
    page.host.control.setValue(' ');
    await page.settle();
    expect(el('.preview').textContent!.trim()).toBe('Nothing to show yet.');
  });

  it('shows one of the two where there is no room for both', async () => {
    const page = await open('a', (host) => {
      host.mode.set('split');
      host.width.set(400);
    });
    await expect.poll(() => document.querySelector('.preview')).toBeNull();
    expect(document.querySelector('[aria-label="Side by side"]')).toBeNull();
    expect(page.host.mode()).toBe('split');
    page.host.width.set(900);
    await expect.poll(() => document.querySelector('.preview')).toBeTruthy();
  });

  it('scrolls both together', async () => {
    const page = await open('line\n\n'.repeat(100), (host) => host.mode.set('split'));
    const preview = el('.preview');
    const end = (pane: HTMLElement) => pane.scrollHeight - pane.clientHeight;
    field().scrollTop = end(field());
    await expect.poll(() => Math.abs(preview.scrollTop - end(preview))).toBeLessThan(2);
    await wait(50);
    preview.scrollTop = 0;
    await expect.poll(() => field().scrollTop).toBeLessThan(2);
    await page.settle();
  });

  it('counts, and says where the caret is', async () => {
    const page = await open('می‌روم خانه\nb');
    const status = () => el('.status').textContent!.replace(/\s+/g, ' ');
    expect(status()).toContain('3 words');
    expect(status()).toContain('12 characters');
    select(field().value.length);
    await expect.poll(status).toContain('Line 2, column 2');
    expect(status()).toContain('By the text');
    page.host.statusBar.set(false);
    await page.settle();
    expect(document.querySelector('.status')).toBeNull();
  });

  it('writes numbers as the app does', async () => {
    TestBed.configureTestingModule({ providers: [{ provide: LOCALE_ID, useValue: 'fa' }] });
    await open('یک دو');
    expect(el('.status').textContent).toContain('۲ words');
  });

  it('says when the text is too long', async () => {
    const page = await open('abcd', (host) => host.maxLength.set(3));
    const { control } = page.host;
    expect(control.errors).toEqual({ maxlength: { requiredLength: 3, actualLength: 4 } });
    // The errors are no signals: the template of the test has to be drawn again.
    page.host.width.set(901);
    await page.settle();
    expect(field().getAttribute('aria-invalid')).toBe('true');
    expect(el('.is-over').textContent).toBe('4 of 3 characters');
    page.host.maxLength.set(4);
    await page.settle();
    expect(control.errors).toBeNull();
    control.setValue('👨‍👩‍👧é👍🏽ab'.slice(0, -1));
    expect(control.errors).toBeNull();
  });

  it('can only be read', async () => {
    const page = await open('- a', (host) => host.readonly.set(true));
    select(3);
    await page.press('{Enter}{Control>}b{/Control}x');
    button('Italic').click();
    page.host.editor().insert('x');
    expect(page.host.control.value).toBe('- a');
    await page.click(button('Preview'));
    expect(el('.preview li').textContent!.trim()).toBe('a');
  });

  it('has a direction of its own', async () => {
    const page = await open('سلام');
    expect(field().matches(':dir(rtl)')).toBe(true);
    await page.click(button('Direction'));
    await page.click([...document.querySelectorAll<HTMLElement>('.menu.show .menu-item')][1]);
    expect(page.host.dir()).toBe('ltr');
    expect(field().dir).toBe('ltr');
    expect(button('Direction').ariaLabel).toBe('Direction: Left to right');
    const key = (type: string, key: string, code: string, ctrlKey = true) =>
      field().dispatchEvent(new KeyboardEvent(type, { key, code, ctrlKey }));
    const pair = async (code: string, between = '') => {
      key('keydown', 'Shift', code);
      if (between) key('keydown', between, between);
      key('keyup', 'Shift', code);
      await page.settle();
    };
    await pair('ShiftRight');
    expect(page.host.dir()).toBe('rtl');
    await pair('ShiftLeft', 'X');
    expect(page.host.dir()).toBe('rtl');
    await pair('ShiftLeft');
    expect(page.host.dir()).toBe('ltr');
  });

  it('fills the window, and gives it back', async () => {
    const page = await open('a');
    select(1);
    await page.press('{Control>}{Shift>}f{/Shift}{/Control}');
    expect(page.host.fullscreen()).toBe(true);
    const box = el('bs-markdown-editor').getBoundingClientRect();
    expect([box.top, box.left, box.width, box.height]).toEqual([
      0,
      0,
      document.documentElement.clientWidth,
      window.innerHeight,
    ]);
    expect(el('.frame').getBoundingClientRect().height).toBe(window.innerHeight);
    expect(field().getBoundingClientRect().height).toBeGreaterThan(window.innerHeight / 2);
    expect(document.activeElement).toBe(field());
    expect(el('#after').inert).toBe(true);
    await expectAccessible();
    // First the menu, then the editor.
    await page.click(button('Heading'));
    expect(el('.menu.show').checkVisibility()).toBe(true);
    await page.press('{Escape}');
    expect(page.host.fullscreen()).toBe(true);
    // From the toolbar to the text, and only then out.
    await page.press('{Escape}');
    expect(document.activeElement).toBe(field());
    await page.press('{Escape}');
    expect(page.host.fullscreen()).toBe(false);
    expect(el('#after').inert).toBe(false);
    expect(el('bs-markdown-editor').popover).toBeNull();
    expect(el('bs-markdown-editor').getBoundingClientRect().width).toBe(900);
  });

  it('gives the page back when it goes while it fills the window', async () => {
    const page = await open('a', (host) => host.fullscreen.set(true));
    expect(el('#after').inert).toBe(true);
    page.fixture.destroy();
    expect(getComputedStyle(document.documentElement).overflowY).not.toBe('hidden');
    expect([...document.querySelectorAll<HTMLElement>('*')].some(({ inert }) => inert)).toBe(false);
  });

  it('grows with its text up to a height', async () => {
    const page = await open('a', (host) => host.autoResize.set(true));
    const height = () => Math.round(field().getBoundingClientRect().height);
    expect(height()).toBe(192);
    page.host.control.setValue('a\n'.repeat(8));
    await page.settle();
    expect(height()).toBeGreaterThan(192);
    page.host.control.setValue('a\n'.repeat(80));
    await page.settle();
    expect(height()).toBe(240);
  });

  it('has the tools that an app wants', async () => {
    configure({
      toolbar: [['bold'], ['mode']],
      labels: { tools: { bold: 'Fett' } as never },
      icons: { bold: 'bi bi-type-bold' },
    });
    const page = await Page.open(Default);
    const labels = [...document.querySelectorAll('[role=toolbar] button')].map((b) => b.ariaLabel);
    expect(labels).toEqual(['Fett', 'Write', 'Side by side', 'Preview']);
    expect(button('Fett').querySelector('i')!.className).toContain('bi-type-bold');
    await page.settle();
  });

  it('takes tools of an app, and has none', async () => {
    const page = await open('ab', (host) => host.hasTools.set(true));
    select(1);
    await page.click('#own');
    expect(page.host.control.value).toBe('a☺b');
    page.host.toolbar.set('minimal');
    await page.settle();
    expect(document.querySelectorAll('[role=toolbar] button').length).toBe(9);
    page.host.toolbar.set(false);
    await page.settle();
    expect(document.querySelector('[role=toolbar]')).toBeNull();
  });

  it.each(['ltr', 'rtl'] as const)('is accessible in %s', async (dir) => {
    const page = await open('# a\n\nb', (host) => {
      host.page.set(dir);
      host.mode.set('split');
    });
    await expectAccessible();
    const [text, preview] = [field(), el('.preview')].map((e) => e.getBoundingClientRect().left);
    expect(text < preview).toBe(dir === 'ltr');
    page.host.control.disable();
    await page.settle();
    await expectAccessible();
  });
});

@Component({
  imports: [BsMarkdownEditor],
  template: `<bs-markdown-editor aria-label="Text" />`,
})
class Default {}
