import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideBsConfig } from '@whiteink/ngxb';
import { cdp, server } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page, styledClasses } from '../../../testing/dom';
import {
  BsCircularProgress,
  BsCircularProgressStatus,
  BsProgress,
  BsProgressLabel,
  BsProgressStacked,
} from './public-api';

const box = (element: Element) => element.getBoundingClientRect();

@Component({
  imports: [BsProgress],
  template: `
    <h1>Upload</h1>
    <div [dir]="dir()" style="inline-size: 400px">
      <bs-progress
        aria-label="Photos"
        [value]="value()"
        [max]="max()"
        [label]="label()"
        [variant]="variant()"
        [striped]="striped()"
        [animated]="animated()"
        [locale]="locale()"
        [formatter]="formatter()"
      />
    </div>
  `,
})
class Host {
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly value = signal<number | null>(25);
  readonly max = signal(100);
  readonly label = signal<BsProgressLabel>('none');
  readonly variant = signal<string | undefined>(undefined);
  readonly striped = signal(false);
  readonly animated = signal(false);
  readonly locale = signal<string | undefined>(undefined);
  readonly formatter = signal<((value: number, max: number) => string) | undefined>(undefined);
}

const progress = () => el('bs-progress');
const track = () => el('bs-progress .progress');
const bar = () => el('bs-progress .progress-bar');

afterEach(() => document.documentElement.removeAttribute('data-bs-theme'));

describe('bs-progress', () => {
  beforeEach(() => {
    // Measures where the bar ends up, and not on its way.
    const style = document.createElement('style');
    style.textContent = '.progress-bar { transition: none !important; }';
    document.head.append(style);
    onTestFinished(() => style.remove());
  });

  it.each(['ltr', 'rtl'] as const)('fills from where lines begin, %s', async (dir) => {
    const page = await Page.open(Host, (host) => host.dir.set(dir));
    const side = dir === 'ltr' ? 'left' : 'right';
    expect(box(track()).width).toBeCloseTo(400, 0);
    expect(box(bar()).width).toBeCloseTo(100, 0);
    expect(box(bar())[side]).toBeCloseTo(box(track())[side], 0);
    page.host.max.set(50);
    await page.settle();
    expect(box(bar()).width).toBeCloseTo(200, 0);
  });

  it('tells screen readers how far it is', async () => {
    const page = await Page.open(Host, (host) => {
      host.value.set(5);
      host.max.set(20);
    });
    expect(progress().role).toBe('progressbar');
    expect(progress().getAttribute('aria-valuemin')).toBe('0');
    expect(progress().getAttribute('aria-valuemax')).toBe('20');
    expect(progress().getAttribute('aria-valuenow')).toBe('5');
    expect(progress().ariaValueText).toBe('25%');
    page.host.formatter.set((value, max) => `${value} of ${max}`);
    await page.settle();
    expect(progress().ariaValueText).toBe('5 of 20');
  });

  it.each([
    [-5, 100, '0', 0],
    [130, 100, '100', 400],
    [5, 0, '0', 0],
  ])('stays within its limits with %d of %d', async (value, max, now, width) => {
    await Page.open(Host, (host) => {
      host.value.set(value);
      host.max.set(max);
    });
    expect(progress().getAttribute('aria-valuenow')).toBe(now);
    expect(progress().ariaValueText).toBe(width ? '100%' : '0%');
    expect(box(bar()).width).toBeCloseTo(width, 0);
  });

  it('moves while nobody knows how far it is', async () => {
    const page = await Page.open(Host, (host) => {
      host.value.set(null);
      host.label.set('end');
    });
    expect(progress().hasAttribute('aria-valuenow')).toBe(false);
    expect(progress().hasAttribute('aria-valuetext')).toBe(false);
    expect(progress().textContent!.trim()).toBe('');
    expect(bar().className).toContain('progress-bar-striped progress-bar-animated');
    expect(box(bar()).width).toBeCloseTo(box(track()).width, 0);
    page.host.value.set(10);
    await page.settle();
    expect(bar().className).not.toContain('striped');
  });

  it('wears stripes and a color', async () => {
    const page = await Page.open(Host, (host) => host.striped.set(true));
    const plain = getComputedStyle(bar()).backgroundColor;
    expect(bar().classList).toContain('progress-bar-striped');
    expect(bar().classList).not.toContain('progress-bar-animated');
    page.host.animated.set(true);
    page.host.variant.set('success');
    await page.settle();
    expect(bar().classList).toContain('progress-bar-animated');
    expect(getComputedStyle(bar()).backgroundColor).not.toBe(plain);
  });

  it.each(['ltr', 'rtl'] as const)('writes the number where it is told to, %s', async (dir) => {
    const page = await Page.open(Host, (host) => host.dir.set(dir));
    expect(progress().textContent!.trim()).toBe('');
    page.host.label.set('inside');
    await page.settle();
    expect(bar().textContent!.trim()).toBe('25%');

    const text = () => box(el('bs-progress .label'));
    page.host.label.set('end');
    await page.settle();
    expect(el('bs-progress .label').textContent!.trim()).toBe('25%');
    if (dir === 'ltr') expect(text().left).toBeGreaterThanOrEqual(box(track()).right);
    else expect(text().right).toBeLessThanOrEqual(box(track()).left);
    const width = box(track()).width;
    page.host.value.set(100);
    await page.settle();
    expect(box(track()).width, 'the bar keeps its length').toBeCloseTo(width, 0);

    page.host.label.set('top');
    await page.settle();
    expect(text().bottom).toBeLessThanOrEqual(box(track()).top);
    expect(box(track()).width).toBeCloseTo(400, 0);
  });

  it.each(['inside', 'end', 'top'] as const)('keeps the order of your words, %s', async (label) => {
    await Page.open(Host, (host) => {
      host.dir.set('rtl');
      host.value.set(95);
      host.label.set(label);
      host.formatter.set((value) => `${value} rooms`);
    });
    const walker = document.createTreeWalker(progress(), NodeFilter.SHOW_TEXT);
    while (!walker.nextNode()!.textContent!.includes('rooms'));
    const text = walker.currentNode;
    const at = (word: string) => {
      const range = document.createRange();
      const start = text.textContent!.indexOf(word);
      range.setStart(text, start);
      range.setEnd(text, start + word.length);
      return range.getBoundingClientRect().left;
    };
    expect(at('95')).toBeLessThan(at('rooms'));
  });

  it('writes numbers in the language of the page', async () => {
    await Page.open(Host, (host) => host.locale.set('fa'));
    expect(progress().ariaValueText).toBe('۲۵٪');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideBsConfig({ progress: { locale: 'de' } })],
    });
    await Page.open(Host);
    expect(progress().ariaValueText).toBe('25\u00a0%');
  });

  it.each(['light', 'dark'])('is accessible in %s', async (theme) => {
    document.documentElement.setAttribute('data-bs-theme', theme);
    const page = await Page.open(Host, (host) => host.value.set(60));
    for (const label of ['none', 'inside', 'end', 'top'] as const) {
      page.host.label.set(label);
      await page.settle();
      await expectAccessible();
    }
  });

  it('uses the class names of Bootstrap', () => {
    expect(styledClasses(/^progress/)).toEqual(
      expect.arrayContaining([
        'progress',
        'progress-bar',
        'progress-bar-animated',
        'progress-bar-striped',
        'progress-stacked',
      ]),
    );
  });
});

describe('bs-progress-stacked', () => {
  @Component({
    imports: [BsProgress, BsProgressStacked],
    template: `
      <h1>Storage</h1>
      <bs-progress-stacked [dir]="dir()" style="inline-size: 400px">
        <bs-progress aria-label="Photos" [value]="30" label="inside" />
        <bs-progress aria-label="Mail" [value]="videos()" variant="success" />
      </bs-progress-stacked>
    `,
  })
  class Stack {
    readonly dir = signal<'ltr' | 'rtl'>('ltr');
    readonly videos = signal(20);
  }

  it.each(['ltr', 'rtl'] as const)('puts one after the other, %s', async (dir) => {
    await Page.open(Stack, (host) => host.dir.set(dir));
    const stack = box(el('bs-progress-stacked'));
    const [first, second] = [...document.querySelectorAll('.progress-bar')].map(box);
    expect(stack.height).toBeGreaterThan(10);
    expect(first.height).toBeCloseTo(stack.height, 0);
    expect(first.width).toBeCloseTo(120, 0);
    expect(second.width).toBeCloseTo(80, 0);
    if (dir === 'ltr') {
      expect(first.left).toBeCloseTo(stack.left, 0);
      expect(second.left).toBeCloseTo(first.right, 0);
    } else {
      expect(first.right).toBeCloseTo(stack.right, 0);
      expect(second.right).toBeCloseTo(first.left, 0);
    }
    await expectAccessible();
  });
});

describe('bs-circular-progress', () => {
  @Component({
    imports: [BsCircularProgress],
    template: `
      <h1>Upload</h1>
      <div [dir]="dir()">
        <bs-circular-progress
          class="plain"
          aria-label="Photo"
          [value]="value()"
          [size]="size()"
          [strokeWidth]="6"
          [status]="status()"
          [showValue]="showValue()"
          [locale]="locale()"
        />
        <bs-circular-progress class="own" aria-label="Film" [value]="10"
          ><b>Film</b></bs-circular-progress
        >
      </div>
    `,
  })
  class Rings {
    readonly dir = signal<'ltr' | 'rtl'>('ltr');
    readonly value = signal<number | null>(64);
    readonly size = signal(48);
    readonly status = signal<BsCircularProgressStatus>('active');
    readonly showValue = signal(true);
    readonly locale = signal<string | undefined>(undefined);
  }

  const ring = () => el('.plain');
  const arc = () => ring().querySelector<SVGCircleElement>('.arc')!;
  /** How much of the circle is drawn, from 0 to 1. */
  const drawn = () => 1 - parseFloat(getComputedStyle(arc()).strokeDashoffset) / 100;

  it('draws as much of the ring as there is', async () => {
    const page = await Page.open(Rings);
    await vi.waitFor(() => expect(drawn()).toBeCloseTo(0.64, 2));
    expect(ring().role).toBe('progressbar');
    expect(ring().getAttribute('aria-valuenow')).toBe('64');
    expect(ring().getAttribute('aria-valuemin')).toBe('0');
    expect(ring().getAttribute('aria-valuemax')).toBe('100');
    expect(ring().ariaValueText).toBe('64%');
    expect(ring().textContent!.trim()).toBe('64%');
    page.host.value.set(140);
    await page.settle();
    expect(ring().getAttribute('aria-valuenow')).toBe('100');
    page.host.value.set(0);
    await page.settle();
    // Round ends would leave a dot.
    expect(getComputedStyle(arc()).visibility).toBe('hidden');
  });

  it.each(['ltr', 'rtl'] as const)(
    'is as large as told, and its number does not move, %s',
    async (dir) => {
      const page = await Page.open(Rings, (host) => {
        host.dir.set(dir);
        host.value.set(11);
      });
      const number = () => ring().querySelector('.middle')!;
      for (const size of [32, 48, 96]) {
        page.host.size.set(size);
        page.host.value.set(100);
        await page.settle();
        expect(box(ring()).width).toBeCloseTo(size, 0);
        expect(box(ring()).height).toBeCloseTo(size, 0);
        const range = document.createRange();
        range.selectNodeContents(number());
        const text = range.getBoundingClientRect();
        // Inside a stroke of 4, as wide as the circle is where the digits are tallest.
        const half = parseFloat(getComputedStyle(number()).fontSize) / 2;
        const room = 2 * Math.sqrt((size / 2 - 4) ** 2 - half ** 2);
        expect(text.width, 'fits into the ring').toBeLessThan(room - 1);
        expect(text.left + text.width / 2).toBeCloseTo(box(ring()).left + size / 2, 0);
        expect(Math.abs(text.top + text.height / 2 - box(ring()).top - size / 2)).toBeLessThan(2);
      }
      expect(getComputedStyle(number()).fontVariantNumeric).toBe('tabular-nums');
    },
  );

  it('turns while nobody knows how far it is', async () => {
    const page = await Page.open(Rings, (host) => host.value.set(null));
    expect(ring().hasAttribute('aria-valuenow')).toBe(false);
    expect(ring().hasAttribute('aria-valuetext')).toBe(false);
    expect(ring().textContent!.trim()).toBe('');
    const turning = () => ring().querySelector('svg')!.getAnimations().length;
    expect(turning()).toBe(1);
    page.host.value.set(1);
    await page.settle();
    expect(turning()).toBe(0);
  });

  // Only Chromium can be told so.
  describe.skipIf(server.browser !== 'chromium')('when told to', () => {
    const emulate = (name: string, value: string) =>
      (cdp() as unknown as { send(method: string, options: object): Promise<void> }).send(
        'Emulation.setEmulatedMedia',
        { features: [{ name, value }] },
      );
    afterEach(() => emulate('forced-colors', ''));

    it('fades in place of turning', async () => {
      await emulate('prefers-reduced-motion', 'reduce');
      await Page.open(Rings, (host) => host.value.set(null));
      const [animation] = ring().querySelector('svg')!.getAnimations();
      const frames = (animation.effect as KeyframeEffect).getKeyframes();
      expect(frames.some(({ opacity }) => opacity === '0.4')).toBe(true);
      expect(frames.some(({ transform }) => transform && transform !== 'none')).toBe(false);
      expect(getComputedStyle(arc()).transitionDuration).toBe('0s');
    });

    it('uses the colors of the system', async () => {
      await emulate('forced-colors', 'active');
      await Page.open(Rings);
      const system = document.body.appendChild(document.createElement('i'));
      onTestFinished(() => system.remove());
      system.style.color = 'Highlight';
      expect(getComputedStyle(arc()).stroke).toBe(getComputedStyle(system).color);
    });
  });

  it('shows how it ended with a color and a sign', async () => {
    const page = await Page.open(Rings);
    const seen = new Set<string>();
    for (const status of ['active', 'success', 'error', 'muted'] as const) {
      page.host.status.set(status);
      await page.settle();
      await Promise.allSettled(
        arc()
          .getAnimations()
          .map((animation) => animation.finished),
      );
      seen.add(getComputedStyle(arc()).stroke);
      const hasSign = status === 'success' || status === 'error';
      expect(!!ring().querySelector('.sign'), status).toBe(hasSign);
      expect(ring().textContent!.trim(), status).toBe(hasSign ? '' : '64%');
    }
    expect(seen.size).toBe(4);
    // The end is known, so nothing turns.
    page.host.value.set(null);
    page.host.status.set('success');
    await page.settle();
    expect(ring().querySelector('svg')!.getAnimations().length).toBe(0);
    await vi.waitFor(() => expect(drawn()).toBeCloseTo(1, 2));
  });

  it('may have something else in the middle, or nothing', async () => {
    const page = await Page.open(Rings, (host) => host.showValue.set(false));
    expect(el('.own').textContent!.trim()).toBe('Film');
    expect(ring().textContent!.trim()).toBe('');
    expect(ring().ariaValueText).toBe('64%');
    page.host.showValue.set(true);
    page.host.locale.set('fa');
    await page.settle();
    expect(ring().textContent!.trim()).toBe('۶۴٪');
  });

  it.each(['light', 'dark'])('is accessible in %s', async (theme) => {
    document.documentElement.setAttribute('data-bs-theme', theme);
    const page = await Page.open(Rings);
    for (const status of ['active', 'success', 'error', 'muted'] as const) {
      page.host.status.set(status);
      await page.settle();
      await expectAccessible();
    }
  });
});
