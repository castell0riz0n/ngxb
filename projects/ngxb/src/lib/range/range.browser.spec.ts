import { ApplicationRef, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { form, FormField } from '@angular/forms/signals';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page, styledClasses } from '../../../testing/dom';
import { BsRange } from './public-api';

@Component({
  imports: [BsRange],
  template: `
    <h1>Room</h1>
    <form>
      <label for="light">Light</label>
      <div class="form-range" style="width: 200px; margin-top: 60px">
        <input
          type="range"
          bsRange
          id="light"
          [bubble]="bubble()"
          [formatter]="formatter()"
          [min]="min()"
          [max]="max()"
          [value]="value()"
        />
      </div>
      <button type="reset" class="btn-outline">Reset</button>
    </form>
  `,
})
class Host {
  readonly bubble = signal(true);
  readonly formatter = signal<((value: number) => string) | undefined>(undefined);
  readonly min = signal(0);
  readonly max = signal(200);
  readonly value = signal(50);
}

const input = () => el<HTMLInputElement>('input');
const fill = () => Number(el('.form-range').style.getPropertyValue('--bs-range-fill'));
const bubble = () => document.querySelector('.form-range-bubble')?.textContent;

afterEach(() => {
  document.documentElement.dir = '';
  document.documentElement.removeAttribute('data-bs-theme');
});

describe('bsRange', () => {
  it.each(['ltr', 'rtl'])('fills the track and moves the bubble in %s', async (dir) => {
    document.documentElement.dir = dir;
    const page = await Page.open(Host);
    expect(fill()).toBe(0.25);
    expect(bubble()).toBe('50');
    const centre = () => {
      const { left, width } = el('.form-range-bubble').getBoundingClientRect();
      return left + width / 2 - el('.form-range').getBoundingClientRect().left;
    };
    // The thumb is 16 wide, so its middle goes from 8 to 192.
    expect(centre()).toBeCloseTo(dir === 'rtl' ? 146 : 54, 0);
    input().focus();
    await page.press('{ArrowUp}');
    expect(input().value).toBe('51');
    expect(fill()).toBeCloseTo(0.255);
    expect(bubble()).toBe('51');
  });

  it('follows what the page sets', async () => {
    const page = await Page.open(Host);
    page.host.value.set(100);
    await page.settle();
    expect(fill()).toBe(0.5);
    page.host.max.set(400);
    await page.settle();
    expect(fill()).toBe(0.25);
    page.host.min.set(50);
    await page.settle();
    expect(fill()).toBeCloseTo(1 / 7);
    // The browser keeps the value inside.
    page.host.max.set(80);
    await page.settle();
    expect(fill()).toBe(1);
    expect(bubble()).toBe('80');
    page.host.max.set(50);
    await page.settle();
    expect(fill()).toBe(0);
  });

  it('follows a form that is reset', async () => {
    const page = await Page.open(Host);
    input().focus();
    await page.press('{End}');
    expect(fill()).toBe(1);
    await page.click('button');
    // The middle, where the browser puts one without a `value` in the HTML.
    await vi.waitFor(() => expect([input().value, bubble()]).toEqual(['100', '100']));
    expect(fill()).toBe(0.5);
  });

  it('writes the value as the page wants, also for screen readers', async () => {
    const page = await Page.open(Host);
    expect(input().ariaValueText).toBeNull();
    page.host.formatter.set((value) => `${value} lm`);
    await page.settle();
    expect(bubble()).toBe('50 lm');
    expect(input().ariaValueText).toBe('50 lm');
    expect(el('.form-range-bubble').ariaHidden).toBe('true');
    page.host.bubble.set(false);
    await page.settle();
    expect(bubble()).toBeUndefined();
    input().focus();
    await page.press('{Home}');
    expect(input().ariaValueText).toBe('0 lm');
    page.host.formatter.set(undefined);
    await page.settle();
    expect(input().ariaValueText).toBeNull();
  });

  it('draws nothing again while nothing changes', async () => {
    const page = await Page.open(Host);
    const format = vi.fn((value: number) => `${value} lm`);
    page.host.formatter.set(format);
    await page.settle();
    format.mockClear();
    const text = el('.form-range-bubble .tooltip-inner').firstChild;
    TestBed.inject(ApplicationRef).tick();
    page.fixture.componentRef.changeDetectorRef.markForCheck();
    await page.settle();
    expect(format).not.toHaveBeenCalled();
    expect(el('.form-range-bubble .tooltip-inner').firstChild).toBe(text);
  });

  it('starts from 0 to 100, as the browser does', async () => {
    @Component({
      imports: [BsRange],
      template: `<div class="form-range"><input type="range" bsRange value="20" /></div>`,
    })
    class Plain {}
    await Page.open(Plain);
    expect(fill()).toBe(0.2);
    expect(input().classList).toContain('form-range-input');
    expect(bubble()).toBeUndefined();
  });

  it.each(['light', 'dark'])('is accessible in %s', async (theme) => {
    document.documentElement.setAttribute('data-bs-theme', theme);
    await Page.open(Host);
    await expectAccessible();
  });

  it('uses the class names of Bootstrap', () => {
    expect(styledClasses(/^form-range(-input|-bubble)?$/)).toHaveLength(3);
    expect(styledClasses(/^(tooltip-arrow|tooltip-inner|bs-tooltip-top)$/)).toHaveLength(3);
  });
});

describe('bsRange in a form', () => {
  it('works with reactive forms', async () => {
    @Component({
      imports: [BsRange, ReactiveFormsModule],
      template: `<div class="form-range">
        <input type="range" bsRange bubble [formControl]="control" />
      </div>`,
    })
    class Reactive {
      readonly control = new FormControl(30);
    }
    const page = await Page.open(Reactive);
    const { control } = page.host;
    expect(fill()).toBe(0.3);
    control.setValue(70, { emitEvent: false });
    await page.settle();
    expect(fill()).toBe(0.7);
    expect(bubble()).toBe('70');
    input().focus();
    await page.press('{ArrowRight}');
    expect(control.value).toBe(71);
    expect(bubble()).toBe('71');
    input().blur();
    expect(control.touched).toBe(true);
    control.disable();
    expect(input().disabled).toBe(true);
  });

  it.each(['ltr', 'rtl'] as const)('goes the way of the arrow, %s', async (dir) => {
    document.documentElement.dir = dir;
    const page = await Page.open(Host);
    const log: string[] = [];
    for (const type of ['input', 'change']) input().addEventListener(type, () => log.push(type));
    input().focus();
    await page.press('{ArrowLeft}');
    expect(input().valueAsNumber).toBe(dir === 'ltr' ? 49 : 51);
    expect(bubble()).toBe(input().value);
    expect(log).toEqual(['input', 'change']);
    await page.press('{ArrowRight}{ArrowRight}');
    expect(input().valueAsNumber).toBe(dir === 'ltr' ? 51 : 49);
    await page.press(dir === 'ltr' ? '{End}{ArrowRight}' : '{End}{ArrowLeft}');
    expect(input().valueAsNumber).toBe(200);
  });

  it('shows the value that a form goes back to', async () => {
    @Component({
      imports: [BsRange, ReactiveFormsModule],
      template: `<form [formGroup]="group">
        <div class="form-range">
          <input type="range" min="1" max="14" bsRange bubble formControlName="nights" />
        </div>
        <button type="reset">Reset</button>
      </form>`,
    })
    class WithDefault {
      readonly group = new FormGroup({ nights: new FormControl(3, { nonNullable: true }) });
    }
    const page = await Page.open(WithDefault);
    input().focus();
    await page.press('{End}');
    expect(page.host.group.value.nights).toBe(14);
    await page.click('button');
    await new Promise((resolve) => setTimeout(resolve, 20));
    await page.settle();
    expect(page.host.group.value.nights).toBe(3);
    expect([input().value, bubble()]).toEqual(['3', '3']);
  });

  it('works with template-driven forms', async () => {
    @Component({
      imports: [BsRange, FormsModule],
      template: `<div class="form-range"><input type="range" bsRange [(ngModel)]="value" /></div>`,
    })
    class Driven {
      readonly value = signal(30);
    }
    const page = await Page.open(Driven);
    expect(fill()).toBe(0.3);
    input().focus();
    await page.press('{End}');
    expect(page.host.value()).toBe(100);
    expect(fill()).toBe(1);
    page.host.value.set(10);
    await page.settle();
    expect(fill()).toBe(0.1);
  });

  it('works with signal forms', async () => {
    @Component({
      imports: [BsRange, FormField],
      template: `<div class="form-range">
        <input type="range" bsRange [formField]="fields.light" />
      </div>`,
    })
    class Signals {
      readonly model = signal({ light: 30 });
      readonly fields = form(this.model);
    }
    const page = await Page.open(Signals);
    expect(fill()).toBe(0.3);
    input().focus();
    await page.press('{ArrowRight}');
    expect(page.host.model().light).toBe(31);
    page.host.model.set({ light: 80 });
    await page.settle();
    expect(fill()).toBe(0.8);
  });

  it.each(['ltr', 'rtl'] as const)('has a mark for each option of its list, %s', async (dir) => {
    @Component({
      imports: [BsRange],
      template: `
        <div [dir]="dir" style="width: 216px">
          <div class="form-range">
            <input type="range" bsRange max="200" list="marks" aria-label="Heat" />
          </div>
        </div>
        <datalist id="marks">
          <option value="200" label="Hot"></option>
          @if (hasMiddle()) {
            <option value="50"></option>
          }
          <option value="none"></option>
          <option value="0" label="Off"></option>
        </datalist>
      `,
    })
    class Marked {
      readonly dir = dir;
      readonly hasMiddle = signal(false);
    }
    const page = await Page.open(Marked);
    const ticks = () => [...document.querySelectorAll('.form-range-tick')];
    const places = () => {
      const { left } = input().getBoundingClientRect();
      return ticks().map((tick) => {
        const box = tick.getBoundingClientRect();
        return Math.round((box.left + box.right) / 2 - left);
      });
    };
    expect(ticks().map((tick) => tick.textContent)).toEqual(['Off', 'Hot']);
    // The middle of the thumb goes from 8 to 208.
    expect(places()).toEqual(dir === 'ltr' ? [8, 208] : [208, 8]);
    page.host.hasMiddle.set(true);
    await page.settle();
    expect(places()).toEqual(dir === 'ltr' ? [8, 58, 208] : [208, 158, 8]);
    expect(document.querySelectorAll('.form-range-ticks')).toHaveLength(1);
    expect(document.querySelector('.form-range-ticks')!.ariaHidden).toBe('true');
  });
});
