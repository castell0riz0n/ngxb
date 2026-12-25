import { Component, signal } from '@angular/core';
import {
  FormControl,
  FormGroup,
  FormsModule,
  NgForm,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { form, FormField, required } from '@angular/forms/signals';
import { userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page, styledClasses } from '../../../testing/dom';
import { BsOtpInput } from './public-api';

@Component({
  imports: [BsOtpInput],
  template: `
    <h1>Sign in</h1>
    <form>
      <input aria-label="Name" id="name" />
      <div class="otp">
        <input
          bsOtpInput
          aria-label="Code"
          id="code"
          [length]="length()"
          [groups]="groups()"
          [mask]="mask()"
          [characters]="characters()"
          [readonly]="readonly()"
          [placeholder]="placeholder()"
          [(value)]="code"
          (completed)="completed.push($event)"
        />
      </div>
      <button type="reset" class="btn-outline">Clear</button>
    </form>
  `,
})
class Host {
  readonly length = signal(4);
  readonly groups = signal<readonly number[]>([]);
  readonly mask = signal(false);
  readonly characters = signal<'numeric' | 'alphanumeric' | 'alpha'>('numeric');
  readonly readonly = signal(false);
  readonly placeholder = signal('');
  readonly code = signal('');
  readonly completed: string[] = [];
}

const input = () => el<HTMLInputElement>('#code');
const slots = () => [...document.querySelectorAll('.otp-slot')];
const drawn = () => slots().map((slot) => slot.textContent || '_');
const marked = () => slots().findIndex((slot) => slot.classList.contains('otp-slot-active'));

/** The mark is where it belongs a moment after the focus. */
const focus = () => {
  input().focus();
  return new Promise((resolve) => setTimeout(resolve, 20));
};

/** Pastes without the real clipboard, which all browsers that are being tested share. */
const paste = async <T>(page: Page<T>, text: string, selection?: [number, number]) => {
  await focus();
  if (selection) input().setSelectionRange(...selection);
  const clipboardData = new DataTransfer();
  clipboardData.setData('text/plain', text);
  // Not a `ClipboardEvent`: Firefox hides the data in one that a script has made.
  const event = new Event('paste', { bubbles: true, cancelable: true });
  input().dispatchEvent(Object.assign(event, { clipboardData }));
  await page.settle();
};

const retype = async <T>(page: Page<T>, text: string) => {
  await focus();
  input().select();
  await page.press(text);
};

afterEach(() => {
  document.documentElement.dir = '';
  document.documentElement.removeAttribute('data-bs-theme');
});

describe.each(['ltr', 'rtl'])('bsOtpInput in %s', (dir) => {
  beforeEach(() => {
    document.documentElement.dir = dir;
  });

  it('puts each character in its place, from left to right', async () => {
    const page = await Page.open(Host);
    input().focus();
    expect(marked()).toBe(0);
    await page.press('1');
    await page.press('x');
    await page.press('2');
    expect(drawn()).toEqual(['1', '2', '_', '_']);
    expect(marked()).toBe(2);
    expect(page.host.code()).toBe('12');
    const [first, second] = slots().map((slot) => slot.getBoundingClientRect().left);
    expect(first).toBeLessThan(second);
    expect(page.host.completed).toEqual([]);
    await page.press('3');
    await page.press('4');
    expect(page.host.completed).toEqual(['1234']);
    expect(marked()).toBe(3);
    input().blur();
    await page.settle();
    expect(marked()).toBe(-1);
  });

  it('can be corrected with the keyboard', async () => {
    const page = await Page.open(Host, (host) => host.code.set('1234'));
    await userEvent.click(el('#name'));
    await page.press('{Tab}');
    await vi.waitFor(() => expect(marked()).toBe(3));
    await page.press('{ArrowLeft}');
    await vi.waitFor(() => expect(marked()).toBe(2));
    await page.press('{ArrowLeft}');
    await vi.waitFor(() => expect(marked()).toBe(1));
    await page.press('9');
    expect(page.host.code()).toBe('1934');
    await vi.waitFor(() => expect(marked()).toBe(2));
    await page.press('{ArrowRight}');
    await vi.waitFor(() => expect(marked()).toBe(3));
    await page.press('5');
    expect(page.host.code()).toBe('1935');
    await page.press('{Backspace}');
    await page.press('{Backspace}');
    expect(page.host.code()).toBe('19');
    expect(marked()).toBe(2);
    expect(page.host.completed).toEqual(['1934', '1935']);
  });

  it('can be corrected with the mouse', async () => {
    const page = await Page.open(Host, (host) => host.code.set('123'));
    const clickSlot = async (index: number) => {
      const { left, top, width, height } = slots()[index].getBoundingClientRect();
      const field = input().getBoundingClientRect();
      const position = { x: left + width / 2 - field.left, y: top + height / 2 - field.top };
      await userEvent.click(input(), { position });
      await page.settle();
    };
    await clickSlot(1);
    expect(marked()).toBe(1);
    await page.press('8');
    expect(page.host.code()).toBe('183');
    await clickSlot(0);
    await vi.waitFor(() => expect(marked()).toBe(0));
    // Nothing can come after an empty one.
    input().value = '';
    await userEvent.fill(input(), '1');
    await clickSlot(3);
    await vi.waitFor(() => expect(marked()).toBe(1));
  });
});

describe('bsOtpInput', () => {
  it('takes a pasted code out of what is around it', async () => {
    const page = await Page.open(Host);
    await paste(page, 'Code: 12-34.');
    expect(page.host.code()).toBe('1234');
    expect(drawn()).toEqual(['1', '2', '3', '4']);
    // A whole code replaces the old one, wherever the mark is.
    await paste(page, '5678');
    expect(page.host.code()).toBe('5678');
    expect(page.host.completed).toEqual(['1234', '5678']);
    // A part goes where the mark is.
    await paste(page, '90', [1, 2]);
    expect(page.host.code()).toBe('5908');
    await paste(page, 'nothing');
    expect(page.host.code()).toBe('5908');
    page.host.readonly.set(true);
    await page.settle();
    await paste(page, '1111');
    expect(page.host.code()).toBe('5908');
  });

  it('understands Persian and Arabic digits', async () => {
    const page = await Page.open(Host);
    input().focus();
    await page.press('۱');
    await page.press('٢');
    expect(page.host.code()).toBe('12');
    await paste(page, '۴۵۶۷');
    expect(page.host.code()).toBe('4567');
  });

  it('tells about a code each time it is complete', async () => {
    const page = await Page.open(Host);
    await userEvent.fill(input(), '1234');
    await page.settle();
    // It was wrong, so the page empties it, and the same is typed again.
    page.host.code.set('');
    await page.settle();
    expect(drawn()).toEqual(['_', '_', '_', '_']);
    await userEvent.fill(input(), '1234');
    await page.settle();
    expect(page.host.completed).toEqual(['1234', '1234']);
  });

  it('can be emptied at once when a pasted code is wrong', async () => {
    @Component({
      imports: [BsOtpInput],
      template: `<div class="otp">
        <input id="code" bsOtpInput length="4" [(value)]="code" (completed)="reject($event)" />
      </div>`,
    })
    class Strict {
      readonly code = signal('');
      readonly rejected: string[] = [];
      reject(code: string) {
        this.rejected.push(code);
        this.code.set('');
      }
    }
    const page = await Page.open(Strict);
    await paste(page, '1234');
    await paste(page, '1234');
    expect(page.host.rejected).toEqual(['1234', '1234']);
    expect(input().value).toBe('');
    expect(drawn()).toEqual(['_', '_', '_', '_']);
  });

  it('draws what the page sets, and only what is allowed', async () => {
    const page = await Page.open(Host, (host) => host.code.set('1-2'));
    expect(page.host.code()).toBe('12');
    expect(input().value).toBe('12');
    page.host.characters.set('alphanumeric');
    page.host.code.set('a1b2c3');
    await page.settle();
    expect(drawn()).toEqual(['a', '1', 'b', '2']);
    expect(input().inputMode).toBe('text');
    page.host.characters.set('alpha');
    await page.settle();
    expect(page.host.code()).toBe('ab');
    page.host.mask.set(true);
    await page.settle();
    expect(drawn()).toEqual(['•', '•', '_', '_']);
    page.host.code.set('');
    page.host.placeholder.set('0000');
    await page.settle();
    expect(drawn()).toEqual(['0', '0', '0', '0']);
    expect(page.host.completed).toEqual([]);
  });

  it('can be divided into groups', async () => {
    const page = await Page.open(Host, (host) => {
      host.length.set(7);
      host.groups.set([3, 2]);
    });
    const parts = () => [...el('.otp-slots').children].map((part) => part.className);
    const [slot, separator] = ['otp-slot', 'otp-separator'];
    const expected = [slot, slot, slot, separator, slot, slot, separator, slot, slot];
    expect(parts()).toEqual(expected);
    page.host.length.set(3);
    await page.settle();
    expect(parts()).toEqual([slot, slot, slot]);
    expect(input().maxLength).toBe(3);
  });

  it('shows what is selected', async () => {
    const page = await Page.open(Host, (host) => host.code.set('1234'));
    await focus();
    input().setSelectionRange(1, 3);
    await page.settle();
    const selected = () => slots().map((slot) => slot.classList.contains('otp-slot-selected'));
    await vi.waitFor(() => expect(selected()).toEqual([false, true, true, false]));
  });

  it('is emptied with its form', async () => {
    const page = await Page.open(Host);
    await userEvent.fill(input(), '1234');
    await page.click('button');
    await vi.waitFor(() => expect(page.host.code()).toBe(''));
    expect(drawn()).toEqual(['_', '_', '_', '_']);
  });

  it('follows a keyboard that composes words, without getting in its way', async () => {
    const page = await Page.open(Host, (host) => host.characters.set('alpha'));
    const compose = async (value: string) => {
      input().value = value;
      input().dispatchEvent(new InputEvent('input', { isComposing: true, bubbles: true }));
      await page.settle();
    };
    await focus();
    await compose('ab');
    expect(page.host.code()).toBe('ab');
    await compose('ab-c');
    expect(page.host.code()).toBe('abc');
    expect(input().value).toBe('ab-c');
    await compose('abcd');
    expect(page.host.completed).toEqual(['abcd']);
    page.host.code.set('');
    await page.settle();
    expect(input().value).toBe('');
    await compose('x-y');
    input().dispatchEvent(new CompositionEvent('compositionend'));
    await page.settle();
    expect(input().value).toBe('xy');
    expect(page.host.completed).toEqual(['abcd']);
  });

  it('is one field for screen readers and password managers', async () => {
    const page = await Page.open(Host);
    expect(input().getAttribute('autocomplete')).toBe('one-time-code');
    expect(input().inputMode).toBe('numeric');
    expect(el('.otp-slots').ariaHidden).toBe('true');
    page.fixture.destroy();
    expect(document.querySelector('.otp-slots')).toBeNull();
  });

  it('takes its length from maxlength, or has six', async () => {
    @Component({
      imports: [BsOtpInput],
      template: `<div class="otp"><input bsOtpInput maxlength="5" /></div>
        <div class="otp"><input bsOtpInput autocomplete="off" /></div>`,
    })
    class Two {}
    await Page.open(Two);
    const [five, six] = document.querySelectorAll('.otp');
    expect(five.querySelectorAll('.otp-slot')).toHaveLength(5);
    expect(six.querySelectorAll('.otp-slot')).toHaveLength(6);
    expect(six.querySelector('input')!.getAttribute('autocomplete')).toBe('off');
  });

  it.each(['light', 'dark'])('is accessible in %s', async (theme) => {
    document.documentElement.setAttribute('data-bs-theme', theme);
    await Page.open(Host, (host) => host.code.set('12'));
    await expectAccessible();
  });

  it('uses the class names of Bootstrap', () => {
    expect(styledClasses(/^otp/)).toEqual(
      expect.arrayContaining([
        'otp',
        'otp-input',
        'otp-rendered',
        'otp-separator',
        'otp-slot',
        'otp-slot-active',
        'otp-slot-filled',
        'otp-slot-selected',
        'otp-slots',
      ]),
    );
  });
});

describe('bsOtpInput in a form', () => {
  it('works with reactive forms', async () => {
    @Component({
      imports: [BsOtpInput, ReactiveFormsModule],
      template: `<div class="otp">
        <input bsOtpInput id="code" maxlength="4" [formControl]="control" />
      </div>`,
    })
    class Reactive {
      readonly control = new FormControl('12', Validators.minLength(4));
    }
    const page = await Page.open(Reactive);
    const { control } = page.host;
    expect(drawn()).toEqual(['1', '2', '_', '_']);
    expect(control.invalid).toBe(true);
    await retype(page, '12-4');
    expect(control.value).toBe('124');
    expect(control.touched).toBe(false);
    input().blur();
    expect(control.touched).toBe(true);
    control.reset();
    control.disable();
    await page.settle();
    expect(drawn()).toEqual(['_', '_', '_', '_']);
    expect(input().disabled).toBe(true);
  });

  it('shows the code that a form goes back to', async () => {
    @Component({
      imports: [BsOtpInput, ReactiveFormsModule],
      template: `<form [formGroup]="group">
        <div class="otp"><input bsOtpInput id="code" length="4" formControlName="code" /></div>
        <button type="reset">Reset</button>
      </form>`,
    })
    class WithDefault {
      readonly group = new FormGroup({ code: new FormControl('12', { nonNullable: true }) });
    }
    const page = await Page.open(WithDefault);
    await retype(page, '34');
    // The second time, the code is already the one it goes back to.
    for (let i = 0; i < 2; i++) {
      await page.click('button');
      await new Promise((resolve) => setTimeout(resolve, 20));
      await page.settle();
      expect(page.host.group.value.code).toBe('12');
      expect(drawn()).toEqual(['1', '2', '_', '_']);
      expect(input().value).toBe('12');
    }
  });

  it('does not tell about a code that the page has emptied', async () => {
    @Component({
      imports: [BsOtpInput, ReactiveFormsModule],
      template: `<div class="otp">
        <input bsOtpInput id="code" length="4" [formControl]="control" (completed)="seen($event)" />
      </div>`,
    })
    class Emptying {
      readonly control = new FormControl('', { nonNullable: true });
      readonly seen = vi.fn();
      constructor() {
        this.control.valueChanges.subscribe((code) => {
          if (code.length === 4) this.control.reset();
        });
      }
    }
    const page = await Page.open(Emptying);
    await retype(page, '1234');
    expect(input().value).toBe('');
    expect(page.host.seen).not.toHaveBeenCalled();
  });

  it('works with template-driven forms', async () => {
    @Component({
      imports: [BsOtpInput, FormsModule],
      template: `<form #form="ngForm">
        <div class="otp">
          <input bsOtpInput id="code" name="code" [(ngModel)]="code" required />
        </div>
        <button type="button" (click)="form.resetForm()">Reset</button>
      </form>`,
    })
    class Driven {
      readonly code = signal<string | null>('123456');
      readonly type = NgForm;
    }
    const page = await Page.open(Driven);
    expect(drawn().join('')).toBe('123456');
    await retype(page, '9');
    expect(page.host.code()).toBe('9');
    await page.click('button');
    expect(drawn().join('')).toBe('______');
  });

  it('works with signal forms', async () => {
    @Component({
      imports: [BsOtpInput, FormField],
      template: `<div class="otp"><input bsOtpInput id="code" [formField]="fields.code" /></div>`,
    })
    class Signals {
      readonly model = signal({ code: '' });
      readonly fields = form(this.model, (path) => required(path.code));
    }
    const page = await Page.open(Signals);
    expect(page.host.fields.code().valid()).toBe(false);
    await userEvent.fill(input(), '12 34');
    await page.settle();
    expect(page.host.model().code).toBe('1234');
    expect(page.host.fields.code().valid()).toBe(true);
    page.host.model.set({ code: '7' });
    await page.settle();
    expect(drawn().join('')).toBe('7_____');
  });
});
