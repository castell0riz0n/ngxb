import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { form, FormField, required } from '@angular/forms/signals';
import { provideBsConfig } from '@whiteink/ngxb';
import { userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page, parkMouse } from '../../../testing/dom';
import { BsRating, BsRatingIcon } from './public-api';

@Component({
  imports: [BsRating, BsRatingIcon, ReactiveFormsModule],
  template: `
    <h1>Trip</h1>
    <h2 id="food">Food</h2>
    <p>
      <bs-rating
        id="own"
        aria-label="Hotel"
        [(value)]="value"
        [step]="step()"
        [clearable]="clearable()"
        [readonly]="readonly()"
        [disabled]="disabled()"
      />
    </p>
    <p><bs-rating id="form" aria-labelledby="food" [formControl]="control" max="3" /></p>
    <p>
      <bs-rating id="custom" aria-labelledby="food" readonly [value]="1.5" max="3">
        <b class="fg-body" *bsRatingIcon="let index; let fill = fill">{{ index }}:{{ fill }}</b>
      </bs-rating>
    </p>
  `,
})
class Host {
  readonly value = signal<number | null>(3);
  readonly step = signal(1);
  readonly clearable = signal(true);
  readonly readonly = signal(false);
  readonly disabled = signal(false);
  readonly control = new FormControl<number | null>(2);
}

const own = () => el('#own');
const icons = (root: Element = own()) => [...root.querySelectorAll('.icon')];
/** How much of each star is filled. */
const fills = (root: Element = own()) =>
  icons(root).map((icon) => {
    const part = icon.querySelector('.part');
    if (!part) return 0;
    return part.getBoundingClientRect().width / icon.getBoundingClientRect().width;
  });
const point = (index: number, part: number) => {
  const { left, width, height } = icons()[index].getBoundingClientRect();
  return { target: icons()[index], position: { x: width * part, y: height / 2 }, left };
};
const clickAt = async (page: Page<unknown>, index: number, part = 0.5) => {
  const { target, position } = point(index, part);
  await userEvent.click(target, { position });
  await page.settle();
};
const hoverAt = async (page: Page<unknown>, index: number, part = 0.5) => {
  const { target, position } = point(index, part);
  await userEvent.hover(target, { position });
  await page.settle();
};
const useRtl = () => {
  document.documentElement.dir = 'rtl';
  onTestFinished(() => void (document.documentElement.dir = ''));
};

describe('bs-rating', () => {
  beforeEach(() => parkMouse());

  it('is a slider that says its value', async () => {
    const page = await Page.open(Host);
    const read = () =>
      [
        'role',
        'aria-label',
        'aria-valuemin',
        'aria-valuemax',
        'aria-valuenow',
        'aria-valuetext',
      ].map((name) => own().getAttribute(name));
    expect(read()).toEqual(['slider', 'Hotel', '0', '5', '3', '3 of 5']);
    expect(fills()).toEqual([1, 1, 1, 0, 0]);
    page.host.value.set(null);
    await page.settle();
    expect(read().slice(4)).toEqual(['0', '0 of 5']);
    expect(fills()).toEqual([0, 0, 0, 0, 0]);
  });

  it('takes the star that is pressed, and gives it back with a second press', async () => {
    const page = await Page.open(Host);
    await clickAt(page, 3);
    expect(page.host.value()).toBe(4);
    expect(document.activeElement).toBe(own());
    await clickAt(page, 3);
    expect(page.host.value()).toBeNull();
    expect(fills(), 'although the mouse is still there').toEqual([0, 0, 0, 0, 0]);
    page.host.clearable.set(false);
    await clickAt(page, 1);
    await clickAt(page, 1);
    expect(page.host.value()).toBe(2);
  });

  it('shows what a press would give, and then what is', async () => {
    const page = await Page.open(Host);
    await hoverAt(page, 4);
    expect(fills()).toEqual([1, 1, 1, 1, 1]);
    expect(own().ariaValueNow).toBe('3');
    await hoverAt(page, 0);
    expect(fills()).toEqual([1, 0, 0, 0, 0]);
    await parkMouse();
    await page.settle();
    expect(fills()).toEqual([1, 1, 1, 0, 0]);
    expect(page.host.value()).toBe(3);
  });

  it('shows what is on the star just pressed, until the mouse is on another', async () => {
    const page = await Page.open(Host);
    const move = async (index: number, pointerType = 'mouse') => {
      const { left, width } = icons()[index].getBoundingClientRect();
      const clientX = left + width / 2;
      own().dispatchEvent(new PointerEvent('pointermove', { clientX, pointerType }));
      await page.settle();
    };
    await clickAt(page, 2);
    expect(page.host.value()).toBeNull();
    await move(2);
    expect(fills()).toEqual([0, 0, 0, 0, 0]);
    await move(1);
    await move(2);
    expect(fills()).toEqual([1, 1, 1, 0, 0]);
    await move(4, 'touch');
    expect(fills(), 'a finger only scrolls').toEqual([1, 1, 1, 0, 0]);
  });

  it('fills an icon of any size exactly', async () => {
    const page = await Page.open(Host, (host) => host.value.set(0.5));
    own().style.fontSize = '40px';
    await page.settle();
    const [empty, full] = [...icons()[0].querySelectorAll('svg')].map((svg) =>
      svg.getBoundingClientRect(),
    );
    expect(empty.width).toBe(50);
    expect(full.left).toBeCloseTo(empty.left, 0);
  });

  it('keeps the page from scrolling, and leaves other keys alone', async () => {
    const page = await Page.open(Host);
    const press = (key: string, altKey = false) => {
      const event = new KeyboardEvent('keydown', { key, altKey, cancelable: true });
      own().dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect([press('ArrowDown'), press('Tab'), press('ArrowLeft', true)]).toEqual([
      true,
      false,
      false,
    ]);
    expect(page.host.value()).toBe(2);
  });

  it.each(['ltr', 'rtl'])('gives halves from the start side, in %s', async (dir) => {
    if (dir === 'rtl') useRtl();
    const page = await Page.open(Host, (host) => host.step.set(0.5));
    const [first, second] = dir === 'rtl' ? [0.8, 0.2] : [0.2, 0.8];
    await clickAt(page, 1, first);
    expect(page.host.value()).toBe(1.5);
    await parkMouse();
    await page.settle();
    expect(fills()).toEqual([1, 0.5, 0, 0, 0]);
    const part = icons()[1].querySelector('.part')!.getBoundingClientRect();
    const icon = icons()[1].getBoundingClientRect();
    if (dir === 'rtl') expect(part.right).toBeCloseTo(icon.right, 0);
    else expect(part.left).toBeCloseTo(icon.left, 0);
    // The filled star lies exactly on the empty one.
    const [empty, full] = [...icons()[1].querySelectorAll('svg')].map((svg) =>
      svg.getBoundingClientRect(),
    );
    expect(full.left).toBeCloseTo(empty.left, 0);
    expect(full.top).toBeCloseTo(empty.top, 0);
    await clickAt(page, 1, second);
    expect(page.host.value()).toBe(2);
  });

  it.each(['ltr', 'rtl'])('works with the keyboard in %s', async (dir) => {
    if (dir === 'rtl') useRtl();
    const page = await Page.open(Host);
    const [more, less] = dir === 'rtl' ? ['Left', 'Right'] : ['Right', 'Left'];
    own().focus();
    for (const [key, value] of [
      [`Arrow${more}`, 4],
      ['ArrowUp', 5],
      ['ArrowUp', 5],
      [`Arrow${less}`, 4],
      ['ArrowDown', 3],
      ['Home', 1],
      ['ArrowDown', null],
      ['ArrowDown', null],
      ['ArrowUp', 1],
      ['End', 5],
      ['Delete', null],
      ['End', 5],
      ['Backspace', null],
    ] as const) {
      await page.press(`{${key}}`);
      expect(page.host.value(), key).toBe(value);
    }
    page.host.step.set(0.5);
    page.host.clearable.set(false);
    await page.settle();
    for (const [key, value] of [
      ['ArrowUp', 0.5],
      ['ArrowDown', 0.5],
      ['Delete', 0.5],
      ['ArrowUp', 1],
      ['Home', 0.5],
    ] as const) {
      await page.press(`{${key}}`);
      expect(page.host.value(), key).toBe(value);
    }
  });

  it('goes from a value between the steps to the next one', async () => {
    const page = await Page.open(Host, (host) => host.value.set(3.7));
    expect(fills()).toEqual([1, 1, 1, 0.5, 0]);
    own().focus();
    await page.press('{ArrowUp}');
    expect(page.host.value()).toBe(4);
    page.host.value.set(3.7);
    await page.settle();
    await page.press('{ArrowDown}');
    expect(page.host.value()).toBe(3);
  });

  it.each(['readonly', 'disabled'] as const)('cannot be changed when %s', async (state) => {
    const page = await Page.open(Host, (host) => host[state].set(true));
    await clickAt(page, 0);
    await hoverAt(page, 4);
    own().dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
    await page.settle();
    expect(page.host.value()).toBe(3);
    expect(fills()).toEqual([1, 1, 1, 0, 0]);
    expect(own().tabIndex).toBe(-1);
    expect(own().ariaDisabled).toBe(state === 'disabled' ? 'true' : null);
  });

  it('is an image with its value in its name when it only shows it', async () => {
    await Page.open(Host, (host) => host.readonly.set(true));
    expect(own().getAttribute('role')).toBe('img');
    expect(own().ariaLabel).toBe('Hotel, 3 of 5');
    expect(own().hasAttribute('aria-valuenow')).toBe(false);
    const ids = el('#custom').getAttribute('aria-labelledby')!.split(' ');
    const name = ids.map((id) => document.getElementById(id)!.textContent).join(' ');
    expect(name).toBe('Food 1.5 of 3');
  });

  it('works in a form', async () => {
    const page = await Page.open(Host);
    const { control } = page.host;
    const form = el('#form');
    expect(fills(form)).toEqual([1, 1, 0]);
    form.focus();
    expect(control.touched).toBe(false);
    await page.press('{ArrowUp}');
    expect([control.value, control.dirty]).toEqual([3, true]);
    form.blur();
    expect(control.touched).toBe(true);
    control.reset();
    await page.settle();
    expect(fills(form)).toEqual([0, 0, 0]);
    control.disable();
    await page.settle();
    expect(form.ariaDisabled).toBe('true');
  });

  it('works in a signal form', async () => {
    @Component({
      imports: [BsRating, FormField],
      template: `<bs-rating aria-label="Food" [formField]="fields.food" />`,
    })
    class Signals {
      readonly model = signal<{ food: number | null }>({ food: null });
      readonly fields = form(this.model, (path) => required(path.food));
    }
    const page = await Page.open(Signals);
    const food = () => page.host.fields.food();
    const rating = el('bs-rating');
    expect(food().valid()).toBe(false);
    rating.focus();
    await page.press('{End}');
    expect([page.host.model().food, food().valid()]).toEqual([5, true]);
    expect(food().touched()).toBe(false);
    rating.blur();
    expect(food().touched()).toBe(true);
    page.host.model.set({ food: 2 });
    await page.settle();
    expect(fills(rating)).toEqual([1, 1, 0, 0, 0]);
  });

  it('may have icons of your own', async () => {
    await Page.open(Host);
    expect(icons(el('#custom')).map((icon) => icon.textContent!.trim())).toEqual([
      '0:1',
      '1:0.5',
      '2:0',
    ]);
  });

  it('takes its text from the settings', async () => {
    const value = (points: number, max: number) => `${points} از ${max}`;
    TestBed.configureTestingModule({
      providers: [provideBsConfig({ rating: { labels: { value } } })],
    });
    await Page.open(Host);
    expect(own().ariaValueText).toBe('3 از 5');
  });

  it.each(['light', 'dark'])('is accessible in %s', async (theme) => {
    document.documentElement.setAttribute('data-bs-theme', theme);
    onTestFinished(() => document.documentElement.removeAttribute('data-bs-theme'));
    await Page.open(Host);
    await expectAccessible();
    expect(icons()[0].getBoundingClientRect().width).toBeGreaterThanOrEqual(24);
  });
});
