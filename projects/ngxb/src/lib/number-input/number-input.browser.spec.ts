import { JsonPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { form, FormField, max } from '@angular/forms/signals';
import { provideBsConfig } from '@whiteink/ngxb';
import { userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import { BsNumberField, BsNumberInput, BsNumberStep } from './public-api';

@Component({
  imports: [BsNumberInput, BsNumberStep],
  template: `
    <div [dir]="dir()">
      <input
        bsNumberInput
        id="number"
        class="form-control"
        aria-label="Number"
        #number="bsNumberInput"
        [(value)]="value"
        [min]="min()"
        [max]="max()"
        [step]="step()"
        [decimals]="decimals()"
        [fixedDecimals]="fixedDecimals()"
        [allowNegative]="allowNegative()"
        [locale]="locale()"
        [disabled]="disabled()"
        [readonly]="readonly()"
      />
      <button id="less" class="btn-outline" [bsNumberStep]="-1" [for]="number">-</button>
      <button id="more" class="btn-outline" [bsNumberStep]="1" [for]="number">+</button>
    </div>
    <button id="after" class="btn-outline">After</button>
  `,
})
class Host {
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly value = signal<number | null>(null);
  readonly min = signal<number | undefined>(undefined);
  readonly max = signal<number | undefined>(undefined);
  readonly step = signal(1);
  readonly decimals = signal<number | undefined>(undefined);
  readonly fixedDecimals = signal(false);
  readonly allowNegative = signal(true);
  readonly locale = signal('en-US');
  readonly disabled = signal(false);
  readonly readonly = signal(false);
}

const input = () => el<HTMLInputElement>('#number');
/** The text, with the caret as a bar. */
const shown = () => {
  const { value, selectionStart } = input();
  return `${value.slice(0, selectionStart!)}|${value.slice(selectionStart!)}`;
};

/** Types with the caret where the bar is. */
async function open(text: string, setup: (host: Host) => void = () => {}) {
  const page = await Page.open(Host, setup);
  input().focus();
  await enter(page, text);
  return page;
}

async function enter(page: Page<Host>, text: string) {
  await userEvent.clear(input());
  const [before, after = ''] = text.split('|');
  if (before + after) await userEvent.type(input(), before + after);
  // One that is a group sign is not typed.
  let digits = [...before].filter((sign) => /[\d.-]/.test(sign)).length;
  const { value } = input();
  let place = 0;
  for (; digits && place < value.length; place++) if (/[\d.-]/.test(value[place])) digits--;
  if (before.endsWith(',')) place++;
  input().setSelectionRange(place, place);
  await page.settle();
}

describe('input[bsNumberInput]', () => {
  it('writes groups while someone types, and gives a number', async () => {
    const page = await open('');
    const seen: string[] = [];
    for (const key of '1234567.80') {
      await page.press(key);
      seen.push(input().value);
    }
    expect(seen.slice(2)).toEqual([
      '123',
      '1,234',
      '12,345',
      '123,456',
      '1,234,567',
      '1,234,567.',
      '1,234,567.8',
      '1,234,567.80',
    ]);
    expect(page.host.value()).toBe(1234567.8);
    await page.click('#after');
    expect(input().value).toBe('1,234,567.8');
    expect(page.host.value()).toBe(1234567.8);
  });

  it.each([
    ['1|,234', '9', '19|,234'],
    ['12|3', '4', '1,24|3'],
    ['|1,234', '9', '9|1,234'],
    ['1,234|', '{Backspace}', '123|'],
    // Beside a group sign, the digit goes.
    ['1,|234', '{Backspace}', '|234'],
    ['1|,234', '{Delete}', '1|34'],
    ['12,3|45', '{Backspace}', '1,2|45'],
    ['1|00', '{Backspace}', '|0'],
    ['1,234|.5', '{Backspace}', '123|.5'],
    ['|5', '-', '-|5'],
    ['1.5|', '.', '1.5|'],
    ['12|', 'a', '12|'],
  ])('%s and %s give %s', async (text, key, expected) => {
    const page = await open(text);
    expect(shown()).toBe(text);
    await page.press(key);
    expect(shown()).toBe(expected);
  });

  it('takes a selection as a whole', async () => {
    const page = await open('1,234,567|');
    input().setSelectionRange(2, 5);
    await page.press('9');
    expect(shown()).toBe('19|,567');
  });

  it('is null when it is empty or only a sign', async () => {
    const page = await open('5');
    expect(page.host.value()).toBe(5);
    await page.press('{Backspace}');
    expect(page.host.value()).toBeNull();
    await page.press('-');
    expect(input().value).toBe('-');
    expect(page.host.value()).toBeNull();
    await page.click('#after');
    expect(input().value).toBe('');
  });

  it('takes no more digits than decimals', async () => {
    const page = await open('1.25', (host) => host.decimals.set(2));
    await page.press('9');
    expect(input().value).toBe('1.25');
    page.host.decimals.set(0);
    page.host.value.set(7);
    await page.settle();
    await page.press('{End}.5');
    expect(input().value).toBe('75');
  });

  it('takes no minus without allowNegative', async () => {
    const page = await open('', (host) => host.allowNegative.set(false));
    await page.press('-5');
    expect(page.host.value()).toBe(5);
    page.host.value.set(-5);
    await page.settle();
    expect(input().value).toBe('-5');
  });

  it.each([
    ['de-DE', '1.234.567,89'],
    ['fa-IR', '۱٬۲۳۴٬۵۶۷٫۸۹'],
    ['ar-SA', '١٬٢٣٤٬٥٦٧٫٨٩'],
  ])('writes as %s', async (locale, text) => {
    const page = await open('', (host) => host.locale.set(locale));
    const point = locale === 'de-DE' ? ',' : '.';
    await page.press(`1234567${point}89`);
    expect(input().value).toBe(text);
    expect(page.host.value()).toBe(1234567.89);
    page.host.locale.set('en-US');
    await page.settle();
    expect(input().value).toBe('1,234,567.89');
  });

  it.each([
    ['1,250.50', 1250.5, '1,250.50'],
    ['۱٬۲۵۰٫۵۰', 1250.5, '1,250.50'],
    ['$ 99.999', 100, '100.00'],
    ['12 apples 3', null, ''],
  ])('pastes %s', async (text, value, shownText) => {
    const page = await open('', (host) => host.decimals.set(2));
    // What a browser does with a paste, without the clipboard, which belongs to the whole computer.
    input().dispatchEvent(
      new InputEvent('beforeinput', { inputType: 'insertFromPaste', bubbles: true }),
    );
    input().value = text;
    input().dispatchEvent(new InputEvent('input', { inputType: 'insertFromPaste', bubbles: true }));
    await page.settle();
    expect(page.host.value()).toBe(value);
    expect(input().value).toBe(shownText);
  });

  it('waits for a keyboard that composes', async () => {
    const page = await open('12');
    const send = (type: string, isComposing: boolean) =>
      input().dispatchEvent(new InputEvent(type, { isComposing, bubbles: true }));
    send('beforeinput', true);
    input().value = '12345';
    send('input', true);
    await page.settle();
    expect(input().value).toBe('12345');
    expect(page.host.value()).toBe(12);
    input().dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
    await page.settle();
    expect(input().value).toBe('12,345');
    expect(page.host.value()).toBe(12345);
  });

  it('shows its value again when a keyboard composes no number', async () => {
    const page = await Page.open(Host, (host) => host.value.set(1234));
    input().focus();
    const send = (type: string, isComposing: boolean) =>
      input().dispatchEvent(new InputEvent(type, { isComposing, bubbles: true }));
    send('beforeinput', true);
    input().value = '1,234か';
    send('input', true);
    input().dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
    await page.settle();
    expect(shown()).toBe('1,234|');
    expect(page.host.value()).toBe(1234);
  });

  it('can be typed in the digits of any language', async () => {
    const page = await open('', (host) => host.locale.set('bn-BD'));
    await page.press('1250');
    expect(input().value).toBe('১,২৫০');
    await page.press('{Backspace}');
    expect(page.host.value()).toBe(125);
  });

  it('fills with zeros once someone leaves', async () => {
    const page = await open('1.5', (host) => {
      host.fixedDecimals.set(true);
      host.decimals.set(2);
    });
    expect(input().value).toBe('1.5');
    await page.click('#after');
    expect(input().value).toBe('1.50');
    page.host.value.set(1250);
    await page.settle();
    expect(input().value).toBe('1,250.00');
  });

  it('steps with the arrows, but not past the limits', async () => {
    const page = await open('', (host) => {
      host.min.set(0);
      host.max.set(1);
      host.step.set(0.1);
    });
    await page.press('{ArrowUp}{ArrowUp}{ArrowUp}');
    expect(page.host.value()).toBe(0.3);
    expect(input().value).toBe('0.3');
    page.host.value.set(0.95);
    await page.settle();
    await page.press('{ArrowUp}{ArrowUp}');
    expect(page.host.value()).toBe(1);
    // What someone types is not changed.
    await enter(page, '7');
    expect(page.host.value()).toBe(7);
    await page.press('{ArrowUp}');
    expect(page.host.value()).toBe(7);
    await page.press('{ArrowDown}');
    expect(page.host.value()).toBe(1);
    await page.press('{Shift>}{ArrowDown}{/Shift}');
    expect(page.host.value()).toBe(1);
  });

  it('steps with a button, again and again while it is held', async () => {
    const page = await Page.open(Host, (host) => {
      host.value.set(5);
      host.max.set(8);
    });
    input().focus();
    await page.click('#more');
    expect(page.host.value()).toBe(6);
    expect(document.activeElement).toBe(input());
    expect(el('#more').ariaLabel).toBe('Increase');
    el('#less').click();
    await page.settle();
    expect(page.host.value()).toBe(5);
    const send = (target: EventTarget, type: string) =>
      target.dispatchEvent(new PointerEvent(type, { bubbles: true }));
    send(el('#more'), 'pointerdown');
    expect(page.host.value()).toBe(6);
    await vi.waitFor(() => expect(page.host.value()).toBe(8));
    await page.settle();
    expect(el<HTMLButtonElement>('#more').disabled).toBe(true);
    // Phones open a menu when something is held.
    const menu = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
    el('#less').dispatchEvent(menu);
    expect(menu.defaultPrevented).toBe(false);
    send(el('#less'), 'pointerdown');
    el('#less').dispatchEvent(menu);
    expect(menu.defaultPrevented).toBe(true);
    page.host.value.set(8);
    send(document, 'pointerup');
    page.host.max.set(100);
    await new Promise((resolve) => setTimeout(resolve, 150));
    expect(page.host.value()).toBe(8);
  });

  it('has no steps while it is read-only', async () => {
    const page = await Page.open(Host, (host) => {
      host.value.set(5);
      host.readonly.set(true);
    });
    expect(input().readOnly).toBe(true);
    for (const id of ['#less', '#more']) {
      expect(el<HTMLButtonElement>(id).disabled).toBe(true);
    }
    input().focus();
    await page.press('{ArrowUp}');
    expect(page.host.value()).toBe(5);
  });

  it('does not step when a finger only scrolls', async () => {
    const page = await Page.open(Host, (host) => host.value.set(5));
    const send = (type: string) =>
      el('#more').dispatchEvent(new PointerEvent(type, { bubbles: true, pointerType: 'touch' }));
    const click = () =>
      el('#more').dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    send('pointerdown');
    send('pointercancel');
    expect(page.host.value()).toBe(5);
    send('pointerdown');
    send('pointerup');
    click();
    expect(page.host.value()).toBe(6);
    // Held, it goes on and on, and the click at the end is not one more.
    send('pointerdown');
    await vi.waitFor(() => expect(page.host.value()).toBeGreaterThan(7));
    send('pointerup');
    const value = page.host.value();
    click();
    expect(page.host.value()).toBe(value);
  });

  it('works in a form by itself', async () => {
    @Component({
      imports: [BsNumberInput, ReactiveFormsModule],
      template: `<input
        bsNumberInput
        id="number"
        aria-label="A"
        [max]="max()"
        [formControl]="control"
      />`,
    })
    class Forms {
      readonly max = signal(10);
      readonly control = new FormControl<number | null>(5);
    }
    const seen: (number | null)[] = [];
    const page = await Page.open(Forms, ({ control }) =>
      control.valueChanges.subscribe((value) => seen.push(value)),
    );
    const { control } = page.host;
    // Nobody has changed anything yet.
    expect(seen).toEqual([]);
    input().focus();
    await page.press('{End}0.');
    expect(seen).toEqual([50]);
    expect(control.errors).toEqual({ max: { max: 10, actual: 50 } });
    page.host.max.set(100);
    await page.settle();
    expect(control.valid).toBe(true);
    expect(control.touched).toBe(false);
    input().blur();
    await page.settle();
    expect(control.touched).toBe(true);
    expect(input().value).toBe('50');
    control.disable();
    expect((await page.settle(), input().disabled)).toBe(true);
  });

  it('stands at the start in both directions, but reads from left to right', async () => {
    const page = await open('5');
    expect(getComputedStyle(input()).textAlign).toBe('left');
    page.host.dir.set('rtl');
    await page.settle();
    expect(getComputedStyle(input()).direction).toBe('ltr');
    expect(getComputedStyle(input()).textAlign).toBe('right');
  });

  it('asks a phone for the keyboard that has what is needed', async () => {
    const page = await Page.open(Host);
    // Not all number keyboards have a minus.
    expect(input().inputMode).toBe('text');
    page.host.min.set(0);
    await page.settle();
    expect(input().inputMode).toBe('decimal');
    page.host.decimals.set(0);
    await page.settle();
    expect(input().inputMode).toBe('numeric');
  });
});

@Component({
  imports: [BsNumberField, FormsModule, ReactiveFormsModule, FormField],
  template: `
    <h1>Text</h1>
    <div [dir]="dir()">
      <label for="field">Amount</label>
      <bs-number-input
        inputId="field"
        aria-describedby="help"
        clearable
        showSteppers
        [min]="1"
        [max]="100"
        [formControl]="control"
      >
        <span bsFieldEnd class="form-adorn-text">kg</span>
        <p id="help">Help</p>
      </bs-number-input>
    </div>
    <bs-number-input aria-label="Model" [(ngModel)]="model" [allowDecimal]="false" />
    <bs-number-input aria-label="Signal" [formField]="signalForm.amount" />
  `,
})
class FieldHost {
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly control = new FormControl<number | null>(1250.5);
  model: number | null = 3;
  readonly data = signal({ amount: 5 as number | null });
  readonly signalForm = form(this.data, (path) => max(path.amount, 9));
}

describe('bs-number-input', () => {
  const field = () => el<HTMLInputElement>('#field');
  afterEach(() => document.documentElement.removeAttribute('data-bs-theme'));

  it('works in a reactive form', async () => {
    const page = await Page.open(FieldHost);
    const { control } = page.host;
    expect(field().value).toBe('1,250.5');
    expect(control.errors).toEqual({ max: { max: 100, actual: 1250.5 } });
    await userEvent.clear(field());
    await page.press('12');
    expect(control.value).toBe(12);
    expect(control.valid).toBe(true);
    expect(control.touched).toBe(false);
    await page.click('h1');
    expect(control.touched).toBe(true);
    control.disable();
    await page.settle();
    expect(field().disabled).toBe(true);
    expect(document.querySelector('.btn-close')).toBeNull();
    control.enable();
    control.reset();
    await page.settle();
    expect(field().value).toBe('');
    expect(control.errors).toBeNull();
  });

  it.each([
    ['ltr', 'left'],
    ['rtl', 'right'],
  ] as const)('stands at the start in %s', async (dir, side) => {
    await Page.open(FieldHost, (host) => host.dir.set(dir));
    expect(getComputedStyle(field()).textAlign).toBe(side);
  });

  it('works with ngModel and signal forms', async () => {
    const page = await Page.open(FieldHost);
    const [, model, inSignals] = document.querySelectorAll<HTMLInputElement>('input');
    expect([model.value, inSignals.value]).toEqual(['3', '5']);
    model.focus();
    await page.press('{End}.4');
    expect(page.host.model).toBe(34);
    inSignals.focus();
    await page.press('{End}0');
    expect(page.host.data()).toEqual({ amount: 50 });
    expect(page.host.signalForm.amount().valid()).toBe(false);
  });

  it('shows its value again after a form has been reset', async () => {
    @Component({
      imports: [BsNumberField, BsNumberInput, ReactiveFormsModule],
      template: `
        <form [formGroup]="form">
          <bs-number-input inputId="field" formControlName="amount" />
          <input id="number" bsNumberInput [value]="7" />
          <button type="reset" class="btn-outline">Reset</button>
        </form>
      `,
    })
    class Forms {
      readonly form = new FormGroup({ amount: new FormControl(5, { nonNullable: true }) });
    }
    const page = await Page.open(Forms);
    await page.click('[type=reset]');
    await new Promise((resolve) => setTimeout(resolve));
    expect([field().value, input().value]).toEqual(['5', '7']);
    field().focus();
    await page.press('{End}5');
    expect(page.host.form.value).toEqual({ amount: 55 });
    await page.click('[type=reset]');
    await new Promise((resolve) => setTimeout(resolve));
    expect(field().value).toBe('5');
  });

  it('shows the errors of a new limit at once, and counts a negative one', async () => {
    @Component({
      imports: [BsNumberField, JsonPipe, ReactiveFormsModule],
      changeDetection: ChangeDetectionStrategy.OnPush,
      template: `
        <output>{{ control.errors | json }}</output>
        <bs-number-input [formControl]="control" [max]="max()" [allowNegative]="false" clearable />
      `,
    })
    class Forms {
      readonly max = signal(10);
      readonly control = new FormControl<number | null | undefined>(5);
    }
    const page = await Page.open(Forms);
    page.host.max.set(3);
    await page.settle();
    expect(JSON.parse(el('output').textContent)).toEqual({ max: { max: 3, actual: 5 } });
    page.host.control.setValue(-5);
    expect(page.host.control.errors).toEqual({ min: { min: 0, actual: -5 } });
    page.host.control.setValue(undefined);
    await page.settle();
    expect(document.querySelector('.btn-close')).toBeNull();
  });

  it('empties the field with its button', async () => {
    const page = await Page.open(FieldHost);
    await page.click('.btn-close');
    expect(page.host.control.value).toBeNull();
    expect(document.activeElement).toBe(field());
    expect(document.querySelector('.btn-close')).toBeNull();
  });

  it('says the number after a step', async () => {
    const page = await Page.open(FieldHost);
    page.host.control.setValue(9);
    await page.settle();
    await page.click('[aria-label=Increase]');
    expect(page.host.control.value).toBe(10);
    expect(el('[role=status]').textContent).toBe('10');
  });

  it('passes labels on and keeps none', async () => {
    await Page.open(FieldHost);
    expect(field().getAttribute('aria-describedby')).toBe('help');
    expect(el('bs-number-input').hasAttribute('aria-describedby')).toBe(false);
    expect(field().labels![0].textContent).toBe('Amount');
  });

  it('has its own words from the settings', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideBsConfig({
          numberInput: {
            locale: 'fa-IR',
            labels: { increase: 'بیشتر', decrease: 'کمتر', clear: 'پاک' },
          },
        }),
      ],
    });
    await Page.open(FieldHost);
    expect(field().value).toBe('۱٬۲۵۰٫۵');
    const names = [...document.querySelectorAll('button')].map((button) => button.ariaLabel);
    expect(names).toEqual(['پاک', 'کمتر', 'بیشتر']);
  });

  it.each(['light', 'dark'])('has no problems that axe can find, %s', async (theme) => {
    document.documentElement.dataset['bsTheme'] = theme;
    const page = await Page.open(FieldHost);
    await expectAccessible();
    page.host.dir.set('rtl');
    page.host.control.disable();
    await page.settle();
    await expectAccessible();
  });
});
