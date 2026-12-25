import { Component, signal } from '@angular/core';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page, styledClasses } from '../../../testing/dom';
import { BsStep, BsStepButton, BsStepper } from './public-api';

@Component({
  imports: [BsStep, BsStepButton, BsStepper],
  template: `
    <h1>Book</h1>
    <ol
      class="stepper stepper-horizontal"
      [dir]="dir()"
      bsStepper
      #stepper="bsStepper"
      [(active)]="active"
      [linear]="linear()"
    >
      @for (name of names(); track name) {
        <li
          class="stepper-item"
          bsStep
          [valid]="valid()[$index] ?? true"
          [disabled]="disabled() === $index"
        >
          <button bsStepButton [id]="name">{{ name }}</button>
        </li>
      }
    </ol>
    <output>{{ stepper.isFirst() }} {{ stepper.isLast() }}</output>
    <button id="previous" class="btn-outline" (click)="log.push(stepper.previous())">Back</button>
    <button id="next" class="btn-outline" (click)="log.push(stepper.next())">Next</button>
  `,
})
class Host {
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly names = signal(['who', 'when', 'pay', 'done']);
  readonly active = signal(0);
  readonly linear = signal(false);
  readonly valid = signal<boolean[]>([]);
  readonly disabled = signal(-1);
  readonly log: boolean[] = [];
}

const items = () => [...document.querySelectorAll('.stepper-item')];
const active = () => items().filter((item) => item.classList.contains('active')).length;
const current = () => document.querySelector('[aria-current=step]')?.id;

afterEach(() => document.documentElement.removeAttribute('data-bs-theme'));

describe('bsStepper', () => {
  it('goes on and back, and marks all steps so far', async () => {
    const page = await Page.open(Host);
    expect([active(), current()]).toEqual([1, 'who']);
    expect(el('output').textContent).toBe('true false');
    await page.click('#next');
    expect(page.host.active()).toBe(1);
    expect([active(), current()]).toEqual([2, 'when']);
    await page.click('#previous');
    await page.click('#previous');
    expect(page.host.active()).toBe(0);
    expect(page.host.log).toEqual([true, true, false]);
    page.host.active.set(3);
    await page.settle();
    expect(el('output').textContent).toBe('false true');
    await page.click('#next');
    expect(page.host.active()).toBe(3);
  });

  it('goes to a step that is pressed, also with the keyboard', async () => {
    const page = await Page.open(Host);
    await page.click('#pay');
    expect(page.host.active()).toBe(2);
    el('#when').focus();
    await page.press('{Enter}');
    expect(page.host.active()).toBe(1);
    await page.press(' ');
    expect(page.host.active()).toBe(1);
  });

  it('only goes past valid steps if it is linear, but always back', async () => {
    const page = await Page.open(Host, (host) => {
      host.linear.set(true);
      host.valid.set([true, false]);
    });
    expect(el('#when').ariaDisabled).toBeNull();
    expect(el('#pay').ariaDisabled).toBe('true');
    expect(getComputedStyle(el('#pay')).cursor).toBe('not-allowed');
    // Playwright would wait until it is enabled.
    el('#pay').click();
    await page.settle();
    expect(page.host.active()).toBe(0);
    await page.click('#when');
    await page.click('#next');
    expect(page.host.active()).toBe(1);
    expect(page.host.log).toEqual([false]);
    await page.click('#who');
    expect(page.host.active()).toBe(0);
    page.host.valid.set([]);
    await page.settle();
    expect(el('#pay').ariaDisabled).toBeNull();
    await page.click('#done');
    expect(page.host.active()).toBe(3);
    // Something at the start has to be done again.
    page.host.valid.set([false]);
    await page.settle();
    await page.click('#pay');
    expect(page.host.active()).toBe(2);
  });

  it('passes over a step that is disabled', async () => {
    const page = await Page.open(Host, (host) => {
      host.linear.set(true);
      host.disabled.set(1);
      host.valid.set([true, false]);
    });
    expect(el<HTMLButtonElement>('#when').disabled).toBe(true);
    await page.click('#next');
    expect(page.host.active()).toBe(2);
    await page.click('#previous');
    expect(page.host.active()).toBe(0);
  });

  it('knows the order of steps that come later', async () => {
    const page = await Page.open(Host, (host) => host.active.set(1));
    page.host.names.set(['start', 'who', 'when']);
    await page.settle();
    expect([active(), current()]).toEqual([2, 'who']);
  });

  it('can also only show where someone is', async () => {
    @Component({
      imports: [BsStep, BsStepper],
      template: `
        <ol class="stepper" bsStepper [active]="1">
          <li class="stepper-item" bsStep>A</li>
          <li class="stepper-item" bsStep id="b">B</li>
        </ol>
      `,
    })
    class Plain {}
    await Page.open(Plain);
    expect(current()).toBe('b');
  });

  it('draws the line towards the next step in both directions', async () => {
    const page = await Page.open(Host);
    for (const dir of ['ltr', 'rtl'] as const) {
      page.host.dir.set(dir);
      await page.settle();
      const [first, second] = items().map((item) => item.getBoundingClientRect().left);
      expect(first < second).toBe(dir === 'ltr');
      const line = getComputedStyle(items()[0], '::after');
      expect(parseFloat(dir === 'ltr' ? line.left : line.right)).toBeGreaterThan(0);
    }
  });

  it.each(['light', 'dark'])('is accessible in %s', async (theme) => {
    document.documentElement.dataset['bsTheme'] = theme;
    await Page.open(Host, (host) => {
      host.linear.set(true);
      host.valid.set([false]);
    });
    await expectAccessible();
  });

  it('uses the class names of Bootstrap', () => {
    expect(styledClasses(/^stepper/)).toEqual(
      expect.arrayContaining(['stepper', 'stepper-horizontal', 'stepper-item']),
    );
  });
});
