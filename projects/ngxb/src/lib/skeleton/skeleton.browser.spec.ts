import { Component, signal } from '@angular/core';
import { cdp, server } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import { BsSkeleton, BsSkeletonAnimation, BsSkeletonRow, BsSkeletonShape } from './public-api';

@Component({
  imports: [BsSkeleton, BsSkeletonRow],
  template: `
    <main aria-busy="true">
      <h1>Trips</h1>
      <div style="width: 400px">
        <bs-skeleton
          [shape]="shape()"
          [lines]="lines()"
          [width]="width()"
          [height]="height()"
          [animation]="animation()"
        />
      </div>
      <div id="row" style="display: flex; gap: 10px; width: 400px">
        <bs-skeleton shape="circle" width="50" />
        <bs-skeleton lines="2" />
      </div>
      <table class="table">
        <thead>
          <tr>
            <th>City</th>
            <th>Nights</th>
            <th>Price</th>
          </tr>
        </thead>
        <tbody>
          <tr id="loading" bsSkeletonRow columns="3" [animation]="animation()"></tr>
        </tbody>
      </table>
    </main>
  `,
})
class Host {
  readonly shape = signal<BsSkeletonShape>('text');
  readonly lines = signal<number | undefined>(undefined);
  readonly width = signal<string | number | undefined>(undefined);
  readonly height = signal<string | number | undefined>(undefined);
  readonly animation = signal<BsSkeletonAnimation>('glow');
}

const skeleton = () => el('bs-skeleton');
const parts = (root: Element = skeleton()) => [
  ...root.querySelectorAll<HTMLElement>('.placeholder'),
];
const box = (element: Element) => element.getBoundingClientRect();

describe('bs-skeleton', () => {
  it('is a line of text that nobody hears', async () => {
    await Page.open(Host);
    expect(skeleton().ariaHidden).toBe('true');
    expect(parts()).toHaveLength(1);
    expect(box(parts()[0]).width).toBe(400);
    expect(box(parts()[0]).height).toBeGreaterThan(10);
  });

  it('has several lines, and the last one is shorter', async () => {
    const page = await Page.open(Host, (host) => host.lines.set(3));
    expect(parts().map((part) => Math.round(box(part).width))).toEqual([400, 400, 240]);
    page.host.width.set('50%');
    page.host.height.set(30);
    await page.settle();
    expect(parts().map((part) => Math.round(box(part).width))).toEqual([200, 200, 120]);
    expect(box(parts()[0]).height).toBe(30);
  });

  it('is a circle, a box or a card', async () => {
    const page = await Page.open(Host, (host) => host.shape.set('circle'));
    expect([box(parts()[0]).width, box(parts()[0]).height]).toEqual([48, 48]);
    expect(getComputedStyle(parts()[0]).borderRadius).toBe('50%');
    page.host.width.set(80);
    await page.settle();
    expect([box(parts()[0]).width, box(parts()[0]).height]).toEqual([80, 80]);

    page.host.shape.set('rect');
    page.host.width.set('10rem');
    page.host.height.set('5rem');
    await page.settle();
    expect(parts()).toHaveLength(1);
    expect([box(parts()[0]).width, box(parts()[0]).height]).toEqual([160, 80]);

    page.host.shape.set('card');
    await page.settle();
    expect(parts()).toHaveLength(4);
    expect(getComputedStyle(skeleton()).borderRadius).not.toBe('0px');
    expect(box(parts()[0]).height).toBe(80);
    page.host.lines.set(1);
    await page.settle();
    expect(parts()).toHaveLength(2);
  });

  it('keeps its width beside something else', async () => {
    await Page.open(Host);
    const [circle, text] = el('#row').children;
    expect(box(circle).width).toBe(50);
    expect(box(text).width).toBe(340);
  });

  it('draws a row of a table', async () => {
    const page = await Page.open(Host);
    const row = el('#loading');
    expect(row.ariaHidden).toBe('true');
    expect(row.querySelectorAll('td')).toHaveLength(3);
    const heads = [...document.querySelectorAll('th')];
    for (const [index, part] of parts(row).entries()) {
      expect(box(part).width).toBeGreaterThan(box(heads[index]).width / 2);
      expect(box(part).left).toBeGreaterThanOrEqual(box(heads[index]).left);
    }
    page.host.animation.set('none');
    await page.settle();
    expect(row.getAnimations({ subtree: true })).toEqual([]);
  });

  it('glows, waves or stands still, and the wave follows the text', async () => {
    const page = await Page.open(Host);
    const running = (element: Element) =>
      element
        .getAnimations({ subtree: true })
        .map((animation) => [
          (animation as CSSAnimation).animationName,
          animation.effect!.getTiming().direction,
        ]);
    const both = () => [running(skeleton())[0], running(el('#loading'))[0]];
    expect(both()).toEqual([
      ['placeholder-pulse', 'normal'],
      ['placeholder-pulse', 'normal'],
    ]);
    page.host.animation.set('wave');
    await page.settle();
    expect(both()).toEqual([
      ['placeholder-wave', 'normal'],
      ['placeholder-wave', 'normal'],
    ]);
    document.documentElement.dir = 'rtl';
    onTestFinished(() => void (document.documentElement.dir = ''));
    expect(both()).toEqual([
      ['placeholder-wave', 'reverse'],
      ['placeholder-wave', 'reverse'],
    ]);
    page.host.animation.set('none');
    await page.settle();
    expect(running(skeleton())).toEqual([]);
  });

  it('is accessible', async () => {
    await Page.open(Host, (host) => host.shape.set('card'));
    await expectAccessible();
  });

  it.skipIf(server.browser !== 'chromium')(
    'stands still, and can be seen, when told to',
    async () => {
      const session = cdp() as unknown as { send(method: string, options: object): Promise<void> };
      const emulate = (name: string, value: string) =>
        session.send('Emulation.setEmulatedMedia', { features: [{ name, value }] });
      onTestFinished(() => emulate('prefers-reduced-motion', ''));
      const page = await Page.open(Host);
      await emulate('prefers-reduced-motion', 'reduce');
      for (const animation of ['glow', 'wave'] as const) {
        page.host.animation.set(animation);
        await page.settle();
        expect(skeleton().getAnimations({ subtree: true })).toEqual([]);
      }
      await emulate('forced-colors', 'active');
      const system = document.body.appendChild(document.createElement('i'));
      onTestFinished(() => system.remove());
      system.style.color = 'GrayText';
      expect(getComputedStyle(parts()[0]).backgroundColor).toBe(getComputedStyle(system).color);
    },
  );
});
