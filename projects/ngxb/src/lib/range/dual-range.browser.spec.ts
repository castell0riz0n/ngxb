import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { form, FormField } from '@angular/forms/signals';
import { provideBsConfig } from '@whiteink/ngxb';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import { BsDualRange } from './public-api';

@Component({
  imports: [BsDualRange],
  template: `
    <h1>Price</h1>
    <div [dir]="dir()" style="width: 216px; margin: 60px">
      <bs-dual-range
        aria-label="Price"
        [(value)]="value"
        [min]="min()"
        [max]="max()"
        [step]="step()"
        [minGap]="minGap()"
        [bubble]="true"
        [formatter]="formatter"
        [disabled]="disabled()"
        list="marks"
      />
    </div>
    <datalist id="marks">
      <option value="0" label="Free"></option>
      <option value="50"></option>
    </datalist>
  `,
})
class Host {
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly value = signal<readonly [number, number] | null>([20, 60]);
  readonly min = signal(0);
  readonly max = signal(100);
  readonly step = signal(1);
  readonly minGap = signal(0);
  readonly disabled = signal(false);
  readonly formatter = (value: number) => `$${value}`;
}

const thumbs = () => [...document.querySelectorAll<HTMLInputElement>('input[type=range]')];
const values = () => thumbs().map(({ value }) => +value);
/** From the left of the track, whose first and last 8 the middle of a thumb does not reach. */
const at = (value: number, dir = 'ltr') => {
  const { left, top, height } = thumbs()[0].getBoundingClientRect();
  return [left + 8 + (dir === 'ltr' ? value : 100 - value) * 2, top + height / 2] as const;
};

afterEach(() => document.documentElement.removeAttribute('data-bs-theme'));

describe('bs-dual-range', () => {
  it('has two sliders with names', async () => {
    const page = await Page.open(Host);
    expect(values()).toEqual([20, 60]);
    expect(thumbs().map((thumb) => thumb.ariaLabel)).toEqual(['From', 'To']);
    expect(thumbs().map((thumb) => thumb.getAttribute('aria-valuetext'))).toEqual(['$20', '$60']);
    const bubbles = [...document.querySelectorAll('.form-range-bubble')];
    expect(bubbles.map((bubble) => bubble.textContent)).toEqual(['$20', '$60']);
    expect(document.querySelectorAll('.form-range-tick')).toHaveLength(2);
    page.host.value.set(null);
    await page.settle();
    expect(values()).toEqual([0, 100]);
  });

  it.each(['ltr', 'rtl'] as const)(
    'moves with the arrows, and fills in between, %s',
    async (dir) => {
      const page = await Page.open(Host, (host) => host.dir.set(dir));
      thumbs()[0].focus();
      await page.press('{ArrowUp}');
      expect(page.host.value()).toEqual([21, 60]);
      const outward = dir === 'ltr' ? '{ArrowRight}' : '{ArrowLeft}';
      await page.press('{Tab}' + outward);
      expect(page.host.value()).toEqual([21, 61]);
      const { left, right } = el('.fill').getBoundingClientRect();
      const [start, end] = [at(21, dir)[0], at(61, dir)[0]].sort((a, b) => a - b);
      expect(left).toBeCloseTo(start, 0);
      expect(right).toBeCloseTo(end, 0);
    },
  );

  it('never lets them pass each other', async () => {
    const page = await Page.open(Host, (host) => host.minGap.set(10));
    thumbs()[0].focus();
    await page.press('{End}');
    expect(page.host.value()).toEqual([50, 60]);
    expect(values()).toEqual([50, 60]);
    await page.press('{ArrowUp}');
    expect(values()).toEqual([50, 60]);
    thumbs()[1].focus();
    await page.press('{Home}');
    expect(page.host.value()).toEqual([50, 60]);
    page.host.value.set([0, 5]);
    await page.settle();
    await page.press('{Home}');
    expect(page.host.value()).toEqual([0, 10]);
  });

  it('keeps them on a step', async () => {
    const page = await Page.open(Host, (host) => {
      host.step.set(20);
      host.minGap.set(30);
    });
    thumbs()[0].focus();
    await page.press('{End}');
    expect(page.host.value()).toEqual([20, 60]);
    expect(values()).toEqual([20, 60]);
  });

  it.each([
    // Sums that are a little off.
    [1, 0.1, 0.3, [0.2, 0.7], [0.4, 0.7]],
    [3, 0.3, 2.1, [0, 3], [0.9, 3]],
    // No step at the end.
    [10, 3, 3, null, [6, 9]],
    [10, 4, 2, null, [4, 8]],
  ] as const)('tells what it shows: up to %s by %s', async (max, step, minGap, before, after) => {
    const page = await Page.open(Host, (host) => {
      host.max.set(max);
      host.step.set(step);
      host.minGap.set(minGap);
      host.value.set(before);
    });
    thumbs()[0].focus();
    await page.press('{End}');
    expect(values()).toEqual(after);
    // The other one keeps its value, which nobody has changed, even between two steps.
    expect(page.host.value()).toEqual([after[0], before?.[1] ?? max]);
  });

  it('shows the values again when the limits come later', async () => {
    const page = await Page.open(Host, (host) => host.value.set([200, 600]));
    expect(values()).toEqual([100, 100]);
    page.host.max.set(1000);
    await page.settle();
    expect(values()).toEqual([200, 600]);
    const bubbles = [...document.querySelectorAll('.form-range-bubble')];
    expect(bubbles.map((bubble) => bubble.textContent)).toEqual(['$200', '$600']);
  });

  it.each(['ltr', 'rtl'] as const)('goes to where the track is pressed, %s', async (dir) => {
    const page = await Page.open(Host, (host) => host.dir.set(dir));
    await page.clickAt(...at(30, dir));
    expect(page.host.value()![0]).toBeCloseTo(30, -0.5);
    expect(page.host.value()![1]).toBe(60);
    expect(document.activeElement).toBe(thumbs()[0]);
    await page.clickAt(...at(90, dir));
    expect(page.host.value()![1]).toBeCloseTo(90, -0.5);
    expect(document.activeElement).toBe(thumbs()[1]);
  });

  it('parts two at the same place towards the press', async () => {
    const page = await Page.open(Host, (host) => host.value.set([50, 50]));
    await page.clickAt(...at(20));
    expect(page.host.value()![0]).toBeCloseTo(20, -0.5);
    expect(page.host.value()![1]).toBe(50);
    page.host.value.set([50, 50]);
    await page.settle();
    await page.clickAt(...at(80));
    expect(page.host.value()![0]).toBe(50);
    expect(page.host.value()![1]).toBeCloseTo(80, -0.5);
  });

  it('lets each thumb be pressed, also where both are at the end', async () => {
    const page = await Page.open(Host);
    const pressed = (value: number) => document.elementFromPoint(...at(value));
    expect(pressed(20)).toBe(thumbs()[0]);
    expect(pressed(60)).toBe(thumbs()[1]);
    page.host.value.set([100, 100]);
    await page.settle();
    expect(pressed(100)).toBe(thumbs()[0]);
    page.host.value.set([0, 0]);
    await page.settle();
    expect(pressed(0)).toBe(thumbs()[1]);
  });

  it('can be disabled', async () => {
    const page = await Page.open(Host, (host) => host.disabled.set(true));
    expect(thumbs().every(({ disabled }) => disabled)).toBe(true);
    await page.clickAt(...at(90));
    expect(page.host.value()).toEqual([20, 60]);
  });

  it('shows its value again after a form has been reset', async () => {
    @Component({
      imports: [BsDualRange],
      template: `<form>
        <bs-dual-range [value]="[20, 30]" />
        <button type="reset">Reset</button>
      </form>`,
    })
    class Forms {}
    const page = await Page.open(Forms);
    await page.click('[type=reset]');
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(values()).toEqual([20, 30]);
  });

  it('works in forms', async () => {
    @Component({
      imports: [BsDualRange, ReactiveFormsModule, FormField],
      template: `
        <bs-dual-range aria-label="A" [formControl]="control" />
        <bs-dual-range aria-label="B" [formField]="fields.price" />
      `,
    })
    class Forms {
      readonly control = new FormControl<[number, number]>([10, 20]);
      readonly model = signal<{ price: readonly [number, number] | null }>({ price: [30, 40] });
      readonly fields = form(this.model);
    }
    const page = await Page.open(Forms);
    expect(values()).toEqual([10, 20, 30, 40]);
    thumbs()[1].focus();
    await page.press('{ArrowUp}');
    expect(page.host.control.value).toEqual([10, 21]);
    thumbs()[2].focus();
    await page.press('{ArrowDown}');
    expect(page.host.model().price).toEqual([29, 40]);
    expect(page.host.control.touched).toBe(true);
    page.host.control.disable();
    page.host.control.reset();
    await page.settle();
    expect(values().slice(0, 2)).toEqual([0, 100]);
    expect(thumbs()[0].disabled).toBe(true);
  });

  it('speaks the language of the page', async () => {
    const labels = { from: 'از', to: 'تا' };
    TestBed.configureTestingModule({ providers: [provideBsConfig({ range: { labels } })] });
    await Page.open(Host);
    expect(thumbs().map((thumb) => thumb.ariaLabel)).toEqual(['از', 'تا']);
  });

  it.each(['light', 'dark'])('is accessible in %s', async (theme) => {
    document.documentElement.dataset['bsTheme'] = theme;
    await Page.open(Host);
    await expectAccessible();
  });
});
