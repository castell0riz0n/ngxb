import { Component, signal } from '@angular/core';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import { BsSparkline } from './public-api';

@Component({
  imports: [BsSparkline],
  template: `
    <div [dir]="dir()">
      <bs-sparkline
        [values]="values()"
        [type]="type()"
        [min]="min()"
        [max]="max()"
        [aria-label]="label()"
      />
    </div>
  `,
})
class Host {
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly values = signal<(number | null)[]>([2, 6, 4]);
  readonly type = signal<'line' | 'bar'>('line');
  readonly min = signal<number | undefined>(undefined);
  readonly max = signal<number | undefined>(undefined);
  readonly label = signal<string | undefined>('From 2 to 6');
}

const line = () => el('.line').getAttribute('d');
const bars = () =>
  [...document.querySelectorAll('rect')].map((bar) => [
    Number(bar.getAttribute('y')),
    Number(bar.getAttribute('height')),
  ]);

describe('BsSparkline', () => {
  it('draws a line from the least to the most, with a dot at the end', async () => {
    const page = await Page.open(Host);
    expect(line()).toBe('M0 100L50 0L100 50');
    expect(el('.end').getAttribute('d')).toBe('M100 50h0');
    await expectAccessible();
  });

  it('leaves a gap where a value is missing', async () => {
    await Page.open(Host, (host) => host.values.set([0, 1, null, 1, 0, null]));
    expect(line()).toBe('M0 100L20 0M60 0L80 100');
    expect(el('.end').getAttribute('d')).toBe('M80 100h0');
  });

  it('draws a value that stands alone between gaps', async () => {
    await Page.open(Host, (host) => host.values.set([null, 1, null, 0, 1]));
    expect(line()).toBe('M25 0h0M75 100L100 0');
  });

  it('can have limits of its own, and stays inside them', async () => {
    await Page.open(Host, (host) => {
      host.min.set(0);
      host.max.set(4);
    });
    expect(line()).toBe('M0 50L50 0L100 0');
  });

  it('draws equal, single and no values', async () => {
    const page = await Page.open(Host, (host) => host.values.set([5, 5]));
    expect(line()).toBe('M0 50L100 50');
    page.host.values.set([5]);
    await page.settle();
    expect(el('.end').getAttribute('d')).toBe('M50 50h0');
    page.host.values.set([]);
    await page.settle();
    expect(line()).toBe('');
    page.host.type.set('bar');
    await page.settle();
    expect(bars()).toEqual([]);
  });

  it('draws bars from zero, up and down', async () => {
    const page = await Page.open(Host, (host) => {
      host.type.set('bar');
      host.values.set([3, null, 6]);
    });
    expect(bars()).toEqual([
      [50, 50],
      [0, 100],
    ]);
    page.host.values.set([5, -5]);
    await page.settle();
    expect(bars()).toEqual([
      [0, 50],
      [50, 50],
    ]);
  });

  it('goes from the right in a page that does', async () => {
    const page = await Page.open(Host);
    expect(getComputedStyle(el('svg')).transform).toBe('none');
    page.host.dir.set('rtl');
    await page.settle();
    expect(getComputedStyle(el('svg')).transform).toBe('matrix(-1, 0, 0, 1, 0, 0)');
  });

  it('is an image with a name, or nothing for screen readers', async () => {
    const page = await Page.open(Host);
    const host = el('bs-sparkline');
    expect(host.getAttribute('role')).toBe('img');
    expect(host.getAttribute('aria-label')).toBe('From 2 to 6');
    page.host.label.set(undefined);
    await page.settle();
    expect(host.getAttribute('aria-hidden')).toBe('true');
    expect(host.hasAttribute('role')).toBe(false);
  });
});
