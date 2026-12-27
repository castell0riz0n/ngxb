import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { form, FormField } from '@angular/forms/signals';
import { provideBsConfig } from '@whiteink/ngxb';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import { BsSearchField, BsSearchInput } from './public-api';

@Component({
  imports: [BsSearchField, BsSearchInput],
  template: `
    <h1>Trips</h1>
    <input
      id="plain"
      class="form-control"
      aria-label="Plain"
      bsSearchInput
      #plain="bsSearchInput"
      (searchChange)="plainLog.push($event)"
    />
    <output id="empty">{{ plain.isEmpty() }}</output>
    <bs-search-input
      inputId="field"
      aria-label="Trips"
      placeholder="Search"
      [(value)]="value"
      [debounce]="debounce()"
      [shortcut]="shortcut()"
      [loading]="loading()"
      [disabled]="disabled()"
      (searchChange)="log.push($event)"
    />
    <dialog id="dialog"><button id="ok" class="btn-outline">OK</button></dialog>
  `,
})
class Host {
  readonly value = signal('');
  readonly debounce = signal<number | undefined>(50);
  readonly shortcut = signal<string | undefined>(undefined);
  readonly loading = signal(false);
  readonly disabled = signal(false);
  readonly log: string[] = [];
  readonly plainLog: string[] = [];
}

const input = () => el<HTMLInputElement>('#field');
const clear = () => document.querySelector<HTMLElement>('.btn-close');
/** Whether the page took the key for itself. */
const press = (key: string, init: KeyboardEventInit = {}, target: Element = document.body) =>
  !target.dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }),
  );

afterEach(() => {
  vi.restoreAllMocks();
  document.documentElement.removeAttribute('data-bs-theme');
});

describe('bs-search-input', () => {
  it('tells what someone searches for once they stop', async () => {
    const page = await Page.open(Host, (host) => host.debounce.set(1000));
    await page.click('#field');
    await page.press('por');
    expect(page.host.value()).toBe('por');
    expect(page.host.log).toEqual([]);
    await vi.waitFor(() => expect(page.host.log).toEqual(['por']));
  });

  it('does not wait after Enter, and tells nothing twice', async () => {
    const page = await Page.open(Host, (host) => host.debounce.set(200));
    await page.click('#field');
    await page.press('a{Enter}{Enter}');
    expect(page.host.log).toEqual(['a']);
    // At once, which keys sent one by one are not in a busy browser.
    for (const text of ['ab', 'a']) {
      input().value = text;
      input().dispatchEvent(new Event('input', { bubbles: true }));
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(page.host.log).toEqual(['a']);
  });

  it('tells the same text again after the page has changed it', async () => {
    const page = await Page.open(Host, (host) => host.debounce.set(5000));
    await page.click('#field');
    await page.press('abc{Enter}');
    page.host.value.set('');
    await page.settle();
    await page.press('abc{Enter}');
    expect(page.host.log).toEqual(['abc', 'abc']);
  });

  it('tells when a text of the page is emptied', async () => {
    const page = await Page.open(Host);
    page.host.value.set('abc');
    await page.settle();
    expect(page.host.log).toEqual([]);
    await page.click(clear()!);
    expect(page.host.log).toEqual(['']);
  });

  it('tells what is typed also where the page writes it in its own way', async () => {
    @Component({
      imports: [BsSearchField],
      template: `<bs-search-input
        inputId="field"
        debounce="50"
        [value]="value()"
        (valueChange)="value.set($event.toUpperCase())"
        (searchChange)="log.push($event)"
      />`,
    })
    class Upper {
      readonly value = signal('');
      readonly log: string[] = [];
    }
    const page = await Page.open(Upper);
    await page.click('#field');
    await page.press('a');
    expect(input().value).toBe('A');
    await vi.waitFor(() => expect(page.host.log).toEqual(['A']));
  });

  it('is emptied by its button and by Escape, at once', async () => {
    const page = await Page.open(Host, (host) => host.debounce.set(5000));
    expect(clear()).toBeNull();
    await page.click('#field');
    await page.press('a{Enter}');
    await page.click(clear()!);
    expect(page.host.value()).toBe('');
    expect(page.host.log).toEqual(['a', '']);
    expect(document.activeElement).toBe(input());
    await page.press('b');
    // It ends what a keyboard on the screen composes. Safari only says so with the key code.
    expect(press('Escape', { keyCode: 229 }, input())).toBe(false);
    expect(input().value).toBe('b');
    expect(press('Escape', {}, input())).toBe(true);
    expect(input().value).toBe('');
    // An empty one leaves it to a dialog.
    expect(press('Escape', {}, input())).toBe(false);
  });

  it('tells nothing any more once it is gone', async () => {
    const page = await Page.open(Host, (host) => host.debounce.set(1000));
    await page.click('#field');
    await page.press('a');
    // Angular warns of an output that is used too late.
    const warn = vi.spyOn(console, 'warn');
    page.fixture.destroy();
    await new Promise((resolve) => setTimeout(resolve, 1100));
    expect(page.host.log).toEqual([]);
    expect(warn).not.toHaveBeenCalled();
  });

  it('can be a directive on an input of your own', async () => {
    const page = await Page.open(Host);
    expect(el('#empty').textContent).toBe('true');
    await page.click('#plain');
    await page.press('a');
    expect(el('#empty').textContent).toBe('false');
    await vi.waitFor(() => expect(page.host.plainLog).toEqual(['a']));
  });

  it('gets the focus with its shortcut, on a keyboard of any language', async () => {
    vi.spyOn(navigator, 'platform', 'get').mockReturnValue('Win32');
    const page = await Page.open(Host, (host) => {
      host.shortcut.set('Control+K');
      host.value.set('old');
    });
    expect(input().getAttribute('aria-keyshortcuts')).toBe('Control+K');
    for (const [key, init] of [
      ['k', {}],
      ['k', { ctrlKey: true, shiftKey: true }],
      ['k', { ctrlKey: true, altKey: true }],
      ['k', { metaKey: true }],
      ['j', { ctrlKey: true }],
    ] as const) {
      expect(press(key, init)).toBe(false);
      expect(document.activeElement).not.toBe(input());
    }
    expect(press('ن', { ctrlKey: true, code: 'KeyK' })).toBe(true);
    expect(document.activeElement).toBe(input());
    // Ready to be typed over.
    expect(input().selectionEnd! - input().selectionStart!).toBe(3);
    input().blur();
    expect(press('k', { ctrlKey: true }, el('#plain'))).toBe(true);
    input().blur();
    el<HTMLDialogElement>('#dialog').showModal();
    expect(press('k', { ctrlKey: true })).toBe(false);
    el<HTMLDialogElement>('#dialog').close();
    page.host.shortcut.set(undefined);
    await page.settle();
    expect(press('k', { ctrlKey: true })).toBe(false);
  });

  it('goes by the letter where the keyboard has Latin ones', async () => {
    await Page.open(Host, (host) => host.shortcut.set('Control+Y'));
    // Y and Z have changed places on a German keyboard.
    expect(press('z', { ctrlKey: true, code: 'KeyY' })).toBe(false);
    expect(press('y', { ctrlKey: true, code: 'KeyZ' })).toBe(true);
  });

  it('leaves a single key to someone who types in the shadow tree of something else', async () => {
    const page = await Page.open(Host, (host) => host.shortcut.set('/'));
    const editor = document.createElement('div');
    editor.attachShadow({ mode: 'open' }).append(document.createElement('textarea'));
    page.fixture.nativeElement.append(editor);
    const field = editor.shadowRoot!.querySelector('textarea')!;
    expect(press('/', { composed: true }, field)).toBe(false);
    expect(document.activeElement).not.toBe(input());
  });

  it('leaves a single key to someone who types', async () => {
    await Page.open(Host, (host) => host.shortcut.set('/'));
    expect(press('/', {}, el('#plain'))).toBe(false);
    // Shift and 7 on a German keyboard.
    expect(press('/', { shiftKey: true })).toBe(true);
    expect(document.activeElement).toBe(input());
  });

  it.each([
    ['Win32', 'Ctrl+K', 'Control+K'],
    ['MacIntel', '⌘K', 'Meta+K'],
  ])('shows its shortcut on %s', async (platform, label, aria) => {
    vi.spyOn(navigator, 'platform', 'get').mockReturnValue(platform);
    const page = await Page.open(Host, (host) => host.shortcut.set('Control+K'));
    expect(el('kbd').textContent).toBe(label);
    expect(input().getAttribute('aria-keyshortcuts')).toBe(aria);
    page.host.value.set('a');
    await page.settle();
    expect(el('kbd')).toBeNull();
  });

  it('shows that it is searching', async () => {
    const page = await Page.open(Host);
    expect(el('.spinner-border')).toBeNull();
    page.host.loading.set(true);
    await page.settle();
    expect(el('.spinner-border')).not.toBeNull();
    expect(el('[role=status]').textContent).toBe('Searching');
  });

  it('speaks the language of the page', async () => {
    const labels = { clear: 'پاک کردن' };
    TestBed.configureTestingModule({
      providers: [provideBsConfig({ searchInput: { labels, debounce: 10 } })],
    });
    const page = await Page.open(Host, (host) => {
      host.value.set('a');
      host.debounce.set(undefined);
    });
    expect(clear()!.ariaLabel).toBe('پاک کردن');
    await page.click('#field');
    const later = vi.spyOn(window, 'setTimeout');
    await page.press('b');
    expect(later).toHaveBeenCalledWith(expect.any(Function), 10);
    later.mockRestore();
    await vi.waitFor(() => expect(page.host.log).toHaveLength(1));
  });

  it('shows its value again after a form has been reset', async () => {
    @Component({
      imports: [BsSearchField],
      template: `<form>
        <bs-search-input inputId="field" value="a" />
        <button type="reset">Reset</button>
      </form>`,
    })
    class Forms {}
    const page = await Page.open(Forms);
    await page.click('[type=reset]');
    await new Promise((resolve) => setTimeout(resolve));
    expect(input().value).toBe('a');
  });

  it('works in forms', async () => {
    @Component({
      imports: [BsSearchField, ReactiveFormsModule, FormField],
      template: `
        <bs-search-input inputId="field" aria-label="A" [formControl]="control" />
        <bs-search-input inputId="other" aria-label="B" [formField]="fields.text" />
      `,
    })
    class Forms {
      readonly control = new FormControl<string | null>('a');
      readonly model = signal({ text: 'b' });
      readonly fields = form(this.model);
    }
    const page = await Page.open(Forms);
    const { control, model } = page.host;
    expect(input().value).toBe('a');
    expect(el<HTMLInputElement>('#other').value).toBe('b');
    await page.click('#field');
    await page.press('{End}c');
    expect(control.value).toBe('ac');
    await page.click('#other');
    expect(control.touched).toBe(true);
    await page.press('{End}d');
    expect(model()).toEqual({ text: 'bd' });
    control.reset();
    control.disable();
    await page.settle();
    expect(input().value).toBe('');
    expect(input().disabled).toBe(true);
  });

  it.each(['light', 'dark'])('is accessible in %s', async (theme) => {
    document.documentElement.dataset['bsTheme'] = theme;
    const page = await Page.open(Host, (host) => host.shortcut.set('Control+K'));
    await expectAccessible();
    page.host.value.set('a');
    page.host.loading.set(true);
    await page.settle();
    await expectAccessible();
  });
});
