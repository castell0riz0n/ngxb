import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { form, FormField } from '@angular/forms/signals';
import { userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import { BsMask } from './public-api';

@Component({
  imports: [BsMask],
  template: `
    <div [dir]="dir()">
      <label for="field">Number</label>
      <input
        id="field"
        class="form-control"
        #mask="bsMask"
        [bsMask]="pattern()"
        [(value)]="value"
        (valueChange)="log.push($event)"
      />
      <output>{{ mask.isComplete() }}</output>
    </div>
  `,
})
class Host {
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly pattern = signal('0000 0000');
  readonly value = signal('');
  readonly log: string[] = [];
}

const input = () => el<HTMLInputElement>('#field');
/** The text, with the caret as a bar. */
const shown = () => {
  const { value, selectionStart } = input();
  return `${value.slice(0, selectionStart!)}|${value.slice(selectionStart!)}`;
};

/** With the caret where the bar is. */
async function open(pattern: string, text = '|') {
  const [before, after] = text.split('|');
  const page = await Page.open(Host, (host) => {
    host.pattern.set(pattern);
    host.value.set(before + after);
  });
  input().focus();
  input().setSelectionRange(before.length, before.length);
  return page;
}

/** As the browser does it, without the clipboard, which tests share. */
async function paste(page: Page<Host>, text: string) {
  const { selectionStart, selectionEnd } = input();
  input().setRangeText(text, selectionStart!, selectionEnd!, 'end');
  input().dispatchEvent(new InputEvent('input', { inputType: 'insertFromPaste', bubbles: true }));
  await page.settle();
}

describe('input[bsMask]', () => {
  it('writes the pattern while someone types, and gives only what was typed', async () => {
    const page = await open('0000 0000');
    await page.press('1234');
    expect(shown()).toBe('1234|');
    await page.press('5x-6');
    expect(shown()).toBe('1234 56|');
    expect(page.host.value()).toBe('123456');
    expect(el('output').textContent).toBe('false');
    await page.press('789');
    expect(shown()).toBe('1234 5678|');
    expect(el('output').textContent).toBe('true');
    expect(page.host.log.at(-1)).toBe('12345678');
  });

  it.each([
    ['1234 5|678', '{Backspace}', '1234| 678', '1234678'],
    // Over the space.
    ['1234 |5678', '{Backspace}', '123|5 678', '1235678'],
    ['1234| 5678', '{Delete}', '1234| 678', '1234678'],
    ['12|34 5678', '{Delete}', '12|45 678', '1245678'],
    ['12|34 567', '9', '129|3 4567', '12934567'],
    // Nothing is pushed out at the end.
    ['12|34 5678', '9', '12|34 5678', '12345678'],
    ['1234 5678|', '9', '1234 5678|', '12345678'],
    ['|', '{Backspace}', '|', ''],
  ])('edits %s with %s', async (text, keys, result, value) => {
    const page = await open('0000 0000', text);
    await page.press(keys);
    const [first, second] = result.split('|');
    expect(input().value).toBe(first + second);
    expect(page.host.value()).toBe(value);
    expect(new Set([result, `${first} |${second.trimStart()}`])).toContain(shown());
  });

  it('replaces what is selected', async () => {
    const page = await open('0000 0000', '1234 5678|');
    input().setSelectionRange(2, 7);
    await page.press('9');
    expect(shown()).toBe('129|7 8');
    input().select();
    await page.press('{Backspace}');
    expect(page.host.value()).toBe('');
  });

  it('writes the first signs of the pattern with the first digit', async () => {
    const page = await open('+98 000 000 0000');
    expect(input().value).toBe('');
    await page.press('9');
    expect(shown()).toBe('+98 9|');
    await page.press('{Backspace}');
    expect(shown()).toBe('|');
  });

  it('takes digits that the pattern also begins with', async () => {
    const page = await open('48 000 000 000');
    await page.press('481');
    expect(shown()).toBe('48 481|');
    expect(page.host.value()).toBe('481');
  });

  it('takes a text that is pasted, with or without the pattern', async () => {
    const page = await open('+98 000 000 0000');
    for (const text of ['+98 912 345 6789', '۹۱۲۳۴۵۶۷۸۹', '98-912-345-6789']) {
      input().select();
      await paste(page, text);
      expect(shown()).toBe('+98 912 345 6789|');
      expect(page.host.value()).toBe('9123456789');
    }
  });

  it('understands letters, and other digits', async () => {
    const page = await open('AA00 ****');
    await page.press('1gb2x9n1');
    expect(shown()).toBe('gb29 n1|');
    page.host.pattern.set('0000');
    page.host.value.set('');
    await page.settle();
    await userEvent.type(input(), '۱٢3');
    expect(page.host.value()).toBe('123');
  });

  it('waits for the end of what a keyboard on the screen composes', async () => {
    const page = await open('0000 0000', '1234|');
    const send = (type: string, isComposing: boolean) =>
      input().dispatchEvent(
        new InputEvent(type, { inputType: 'insertCompositionText', isComposing, bubbles: true }),
      );
    input().setRangeText('56', 4, 4, 'end');
    send('input', true);
    await page.settle();
    expect(input().value).toBe('123456');
    input().dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
    await page.settle();
    expect(shown()).toBe('1234 56|');
    expect(page.host.value()).toBe('123456');
  });

  it('shows the number keys of a phone where only digits go in, unless you say otherwise', async () => {
    const page = await open('0000');
    expect(input().inputMode).toBe('numeric');
    page.host.pattern.set('AA00');
    await page.settle();
    expect(input().hasAttribute('inputmode')).toBe(false);

    @Component({ imports: [BsMask], template: `<input bsMask="+98 000" inputmode="tel" />` })
    class Phone {}
    await Page.open(Phone);
    expect(document.querySelector<HTMLElement>('[inputmode=tel]')).not.toBeNull();
  });

  it('reads from left to right, on the side of its label', async () => {
    const page = await open('0000 0000', '1234 5678|');
    for (const [dir, side] of [
      ['ltr', 'left'],
      ['rtl', 'right'],
    ] as const) {
      page.host.dir.set(dir);
      await page.settle();
      const { direction, textAlign } = getComputedStyle(input());
      expect([direction, textAlign]).toEqual(['ltr', side]);
    }
  });

  it('works in a form', async () => {
    @Component({
      imports: [BsMask, ReactiveFormsModule],
      template: `<input id="field" aria-label="Card" [bsMask]="mask()" [formControl]="control" />`,
    })
    class Reactive {
      readonly mask = signal('00-00');
      readonly control = new FormControl('1234');
    }
    const page = await Page.open(Reactive);
    const { control } = page.host;
    expect(input().value).toBe('12-34');
    expect(control.valid).toBe(true);
    page.host.mask.set('00-00-00');
    await page.settle();
    expect(control.valid).toBe(false);
    page.host.mask.set('00-00');
    await page.settle();
    input().focus();
    input().setSelectionRange(5, 5);
    await page.press('{Backspace}');
    expect(control.value).toBe('123');
    expect(control.errors).toEqual({ bsMask: true });
    expect(control.touched).toBe(false);
    input().blur();
    expect(control.touched).toBe(true);
    control.reset();
    await page.settle();
    expect(input().value).toBe('');
    expect(control.valid).toBe(true);
    control.disable();
    expect(input().disabled).toBe(true);
  });

  it('does not mind a reset of something that is not a form', async () => {
    await open('0000');
    const errors = vi.fn((event: Event) => event.preventDefault());
    window.addEventListener('error', errors);
    document.body.dispatchEvent(new CustomEvent('reset', { bubbles: true }));
    window.removeEventListener('error', errors);
    expect(errors).not.toHaveBeenCalled();
  });

  it('shows its value again after a form has been reset', async () => {
    @Component({
      imports: [BsMask],
      template: `<form>
        <input id="field" bsMask="00-00" [value]="'1234'" />
        <button type="reset">Reset</button>
      </form>`,
    })
    class Forms {}
    const page = await Page.open(Forms);
    await page.click('[type=reset]');
    await new Promise((resolve) => setTimeout(resolve));
    expect(input().value).toBe('12-34');
  });

  it('works in a signal form', async () => {
    @Component({
      imports: [BsMask, FormField],
      template: `<input id="field" aria-label="Card" bsMask="00-00" [formField]="fields.card" />`,
    })
    class Signals {
      readonly model = signal({ card: '1234' });
      readonly fields = form(this.model);
    }
    const page = await Page.open(Signals);
    expect(input().value).toBe('12-34');
    input().focus();
    input().setSelectionRange(5, 5);
    await page.press('{Backspace}');
    expect(page.host.model()).toEqual({ card: '123' });
  });

  it('is accessible', async () => {
    await open('0000 0000', '1234|');
    await expectAccessible();
  });
});
