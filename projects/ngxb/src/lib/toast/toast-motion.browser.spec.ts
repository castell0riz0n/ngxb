import { Component, inject, signal, TemplateRef, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideBsConfig } from '@whiteink/ngxb';
import { cdp, server, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import {
  BsToast,
  BsToastConfig,
  BsToastPlacement,
  BsToastService,
  BsToastVariant,
} from './public-api';

@Component({
  imports: [BsToast],
  template: `
    <h1>Trips</h1>
    <button id="before" class="btn-outline" tabindex="0">Before</button>
    <div
      id="own"
      bsToast
      [(open)]="open"
      [delay]="delay()"
      [autohide]="autohide()"
      [variant]="variant()"
      [progress]="progress()"
      [swipe]="swipe()"
      [politeness]="politeness()"
    >
      <div class="toast-body">
        <span id="text">Your trip is saved.</span> <button id="button">Undo</button>
      </div>
    </div>
    <p id="after">After</p>
    <ng-template #icon><i id="own-icon">!</i></ng-template>
  `,
})
class Host {
  readonly open = signal(false);
  readonly delay = signal(300);
  readonly autohide = signal(false);
  readonly variant = signal<BsToastVariant>('neutral');
  readonly progress = signal<boolean | undefined>(undefined);
  readonly swipe = signal<boolean | undefined>(undefined);
  readonly politeness = signal<'polite' | 'assertive' | undefined>(undefined);
  readonly toasts = inject(BsToastService);
  readonly icon = viewChild.required<TemplateRef<unknown>>('icon');
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const all = () => [...document.querySelectorAll<HTMLElement>('.toast-container .toast')];
const texts = () => all().map((toast) => toast.textContent!.trim());
const boxOf = (element: Element) => element.getBoundingClientRect();
const own = () => el('#own');
const barOf = (toast: Element) =>
  toast
    .getAnimations({ subtree: true })
    .find((one) => (one as CSSAnimation).animationName === 'bs-toast-time');
const bar = () => barOf(own());
/** The lowest and the highest of something for as long as other things happen. */
const range = async (read: () => number, until: Promise<unknown>) => {
  const seen = [read()];
  const watch = setInterval(() => seen.push(read()), 5);
  await until;
  clearInterval(watch);
  return [Math.min(...seen), Math.max(...seen)];
};
/** Until nothing slides any more. The bar takes its own time. */
const rest = async (page: Page<Host>) => {
  await page.settle();
  await vi.waitFor(() => {
    const toasts = [...document.querySelectorAll('.toast.show')];
    expect(toasts.every((toast) => toast.classList.contains('bs-toast-shown'))).toBe(true);
    expect(toasts.flatMap((toast) => toast.getAnimations())).toEqual([]);
    // A slow computer draws 15 of them in more than the usual second.
  }, 5000);
};

describe('Toasts', () => {
  let page: Page<Host>;
  let service: BsToastService;
  const start = async (toast: BsToastConfig = {}, setup?: (host: Host) => void) => {
    TestBed.configureTestingModule({ providers: [provideBsConfig({ toast })] });
    page = await Page.open(Host, setup);
    service = page.host.toasts;
  };
  const show = (...texts: string[]) => texts.map((text) => service.show(text, { autohide: false }));
  afterEach(() => {
    vi.restoreAllMocks();
    document.documentElement.dir = '';
    document.documentElement.removeAttribute('data-bs-theme');
  });

  describe('variants', () => {
    it.each<[BsToastVariant, string, string]>([
      ['neutral', 'status', 'polite'],
      ['success', 'status', 'polite'],
      ['info', 'status', 'polite'],
      ['warning', 'status', 'polite'],
      ['danger', 'alert', 'assertive'],
    ])('%s is a %s', async (variant, role, politeness) => {
      await start({}, (host) => {
        host.open.set(true);
        host.variant.set(variant);
      });
      service.show('Text', { variant });
      await page.settle();
      const [toast] = all();
      for (const one of [own(), toast]) {
        expect([one.role, one.ariaLive]).toEqual([role, politeness]);
        expect(one.classList.contains(`theme-${variant}`)).toBe(variant !== 'neutral');
      }
      expect(!!toast.querySelector('svg')).toBe(variant !== 'neutral');
    });

    it('may be as polite as they are told', async () => {
      await start({}, (host) => {
        host.open.set(true);
        host.variant.set('danger');
        host.politeness.set('polite');
      });
      service.show('Text', { variant: 'danger', politeness: 'polite' });
      service.show('Text', { politeness: 'assertive' });
      await page.settle();
      expect([own(), ...all()].map((one) => one.role)).toEqual(['status', 'status', 'alert']);
    });

    it('have no icon, or another one', async () => {
      await start();
      service.show('One', { variant: 'info', icon: false });
      service.show('Two', { icon: page.host.icon() });
      service.show('Three', { variant: 'info', header: 'Title' });
      await page.settle();
      const [one, two, three] = all();
      expect(one.querySelector('.bs-toast-icon')).toBeNull();
      expect(two.querySelector('.bs-toast-icon #own-icon')).not.toBeNull();
      expect(three.querySelector('.toast-header .bs-toast-icon svg')).not.toBeNull();
      expect(three.querySelectorAll('.bs-toast-icon')).toHaveLength(1);
    });

    it('have a strip at the start, and all of the colour on request', async () => {
      await start();
      service.show('One', { variant: 'success' });
      service.show('Two', { variant: 'success', solid: true });
      service.show('Three', { solid: true });
      await page.settle();
      const colours = all().map((toast) => getComputedStyle(toast).backgroundColor);
      expect(new Set(colours).size).toBe(3);
      const strip = getComputedStyle(all()[0], '::before');
      expect(strip.backgroundColor).toBe(colours[1]);
      expect([strip.width, strip.insetInlineStart]).toEqual(['4px', '0px']);
    });

    it.each(['light', 'dark'])('are accessible in %s', async (theme) => {
      document.documentElement.setAttribute('data-bs-theme', theme);
      await start({ maxVisible: 20, progress: true });
      const variants = ['neutral', 'success', 'danger', 'warning', 'info'] as const;
      for (const variant of variants) {
        for (const solid of [false, true]) {
          const action = { label: 'Undo', run: () => {} };
          service.show('Saved', { variant, solid, action, delay: 60_000 });
        }
        service.show('Saved', { variant, header: 'Trips', delay: 60_000 });
      }
      await rest(page);
      // It would wait for the bars.
      for (const toast of all()) barOf(toast)!.finish();
      await expectAccessible();
    });

    it('let the page shine through on request', async () => {
      await start({ blur: true });
      show('One');
      await page.settle();
      const { backdropFilter, backgroundColor } = getComputedStyle(all()[0]);
      expect(backdropFilter).toContain('blur');
      expect(backgroundColor).toMatch(/[/,] ?0?\.\d+\)$/);
    });
  });

  describe('an action', () => {
    it('runs, and closes the toast', async () => {
      await start();
      const run = vi.fn();
      const ref = service.show('Deleted', { action: { label: 'Undo', run } });
      await page.settle();
      await page.click('.toast-container button:not(.btn-close)');
      expect(run).toHaveBeenCalledExactlyOnceWith(ref);
      await ref.hidden;
    });

    it('may keep it open', async () => {
      await start();
      const action = { label: 'Retry', run: () => {}, keepOpen: true };
      const ref = service.show('Not sent', { action, header: 'Mail' });
      await page.settle();
      await page.click('.toast-container button:not(.btn-close)');
      expect(ref.isOpen()).toBe(true);
    });
  });

  describe('time', () => {
    const open = async (host: Host) => {
      host.autohide.set(true);
      host.open.set(true);
    };

    it('is drawn as a bar, which begins again with it', async () => {
      await start({}, (host) => {
        open(host);
        host.delay.set(3000);
        host.progress.set(true);
      });
      await rest(page);
      await vi.waitFor(() => expect(Number(bar()!.currentTime)).toBeGreaterThan(200));
      expect(bar()!.effect!.getTiming().duration).toBe(3000);
      await userEvent.hover(el('#text'));
      expect(bar()!.playState).toBe('paused');
      expect(Number(bar()!.currentTime)).toBeLessThan(100);
      await userEvent.hover(el('h1'));
      expect(bar()!.playState).toBe('running');
      expect(Number(bar()!.currentTime)).toBeLessThan(200);
    });

    it('has no bar without an end, or unless asked for', async () => {
      await start({}, (host) => {
        open(host);
        host.delay.set(5000);
      });
      await rest(page);
      expect(bar()).toBeUndefined();
      page.host.progress.set(true);
      await page.settle();
      expect(bar()).toBeDefined();
      page.host.autohide.set(false);
      await page.settle();
      expect(bar()).toBeUndefined();
    });

    it('stands still while the tab is hidden', async () => {
      await start({ progress: true }, open);
      await rest(page);
      const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
      document.dispatchEvent(new Event('visibilitychange'));
      await wait(500);
      expect(page.host.open()).toBe(true);
      hidden.mockReturnValue(false);
      document.dispatchEvent(new Event('visibilitychange'));
      expect(Number(bar()!.currentTime)).toBeLessThan(100);
      await vi.waitFor(() => expect(page.host.open()).toBe(false));
    });
  });

  describe('motion', () => {
    it.each<[BsToastPlacement, 'ltr' | 'rtl', 'x' | 'y', number]>([
      ['bottom-end', 'ltr', 'x', 1],
      ['bottom-end', 'rtl', 'x', -1],
      ['top-start', 'ltr', 'x', -1],
      ['top-start', 'rtl', 'x', 1],
      ['top-center', 'ltr', 'y', -1],
      ['bottom-center', 'rtl', 'y', 1],
    ])('at %s in %s comes from its edge and goes there', async (placement, dir, axis, sign) => {
      document.documentElement.dir = dir;
      await start();
      const ref = service.show('Saved', { placement, autohide: false });
      await page.settle();
      const toast = all()[0];
      const entering = await vi.waitFor(() => {
        const found = toast.getAnimations().filter((one) => one instanceof CSSAnimation);
        expect(found).toHaveLength(1);
        return found[0];
      });
      entering.pause();
      entering.currentTime = 0;
      const from = boxOf(toast)[axis];
      entering.finish();
      await rest(page);
      const place = boxOf(toast)[axis];
      expect(Math.sign(from - place)).toBe(sign);
      expect(Math.abs(from - place)).toBeGreaterThan(
        boxOf(toast)[axis === 'x' ? 'width' : 'height'],
      );
      ref.hide();
      await page.settle();
      const leaving = toast
        .getAnimations()
        .find((one) => (one as CSSTransition).transitionProperty === 'translate')!;
      leaving.pause();
      leaving.currentTime = Number(leaving.effect!.getComputedTiming().endTime) - 1;
      expect(Math.sign(boxOf(toast)[axis] - place)).toBe(sign);
      leaving.finish();
      await ref.hidden;
    });

    it.each<BsToastPlacement>(['top-end', 'bottom-end'])(
      'at %s the others glide together, without a jump at the end',
      async (placement) => {
        await start({ placement });
        const refs = show('One', 'Two', 'Three');
        await rest(page);
        for (const index of [1, 1]) {
          const others = all().filter((_, other) => other !== index);
          const tops = () => others.map((toast) => boxOf(toast).top);
          const isNear = (a: number[], b: number[]) =>
            a.forEach((top, i) => expect(Math.abs(top - b[i])).toBeLessThan(1));
          const place = tops();
          const [gone] = refs.splice(index, 1);
          gone.hide();
          await page.settle();
          // At the first and the last moment, and not at a time that a slow computer can miss.
          const moves = all()
            .flatMap((toast) => toast.getAnimations())
            .filter((one) => one instanceof CSSTransition);
          expect(moves.length).toBeGreaterThan(0);
          for (const move of moves) move.currentTime = 0;
          isNear(tops(), place);
          for (const move of moves) {
            move.currentTime = Number(move.effect!.getComputedTiming().endTime) - 1;
          }
          const last = tops();
          await gone.hidden;
          const end = tops();
          isNear(end, last);
          await rest(page);
          expect(tops()).toEqual(end);
        }
      },
    );

    it('lets what is below glide up in a page', async () => {
      await start({}, (host) => host.open.set(true));
      await rest(page);
      const top = () => boxOf(el('#after')).top;
      const before = top();
      page.host.open.set(false);
      await page.settle();
      expect(top()).toBeGreaterThan(before - 20);
      await vi.waitFor(() => expect(own().getClientRects()).toHaveLength(0));
      expect(top()).toBeLessThan(before - 20);
    });

    it.skipIf(server.browser !== 'chromium')(
      'only fades when less motion is asked for',
      async () => {
        const session = cdp() as unknown as {
          send(method: string, options: object): Promise<void>;
        };
        const emulate = (value: string) =>
          session.send('Emulation.setEmulatedMedia', {
            features: [{ name: 'prefers-reduced-motion', value }],
          });
        await emulate('reduce');
        try {
          await start();
          const [ref] = show('One');
          await page.settle();
          const kinds = () =>
            all()[0]
              .getAnimations()
              .map((one) => (one as CSSTransition).transitionProperty);
          expect(kinds()).toContain('opacity');
          expect(kinds().filter((name) => !/opacity|display/.test(name))).toEqual([]);
          await rest(page);
          ref.hide();
          await page.settle();
          expect(kinds()).toContain('opacity');
          expect(kinds().filter((name) => !/opacity|display/.test(name))).toEqual([]);
          await ref.hidden;
        } finally {
          await emulate('');
        }
      },
    );
  });

  describe('places', () => {
    it('may differ from one to the next', async () => {
      await start();
      service.show('One', { placement: 'top-start' });
      service.show('Two');
      service.show('Three', { placement: 'top-start' });
      await rest(page);
      expect(document.querySelectorAll('.toast-container')).toHaveLength(2);
      const [one, three, two] = all().map(boxOf);
      expect([one.left, one.top]).toEqual([16, 16]);
      expect(three.top).toBeGreaterThan(one.bottom);
      expect(two.bottom).toBeCloseTo(innerHeight - 16, 0);
      expect(service.toasts()).toHaveLength(3);
    });
  });

  describe('too many', () => {
    it('wait for their turn, in order, each corner for itself', async () => {
      await start({ maxVisible: 2 });
      const refs = show('One', 'Two', 'Three', 'Four');
      service.show('Else', { placement: 'top-start' });
      await page.settle();
      expect(texts()).toEqual(['One', 'Two', 'Else']);
      expect(refs.map((ref) => ref.isOpen())).toEqual([true, true, false, false]);
      expect(service.toasts()).toHaveLength(3);
      refs[1].hide();
      await refs[1].hidden;
      await page.settle();
      expect(texts()).toEqual(['One', 'Three', 'Else']);
      expect(refs[2].isOpen()).toBe(true);
    });

    it('are five at once, unless told otherwise', async () => {
      await start();
      show('1', '2', '3', '4', '5', '6');
      await page.settle();
      expect(all()).toHaveLength(5);
    });

    it('do not lose their time while they wait', async () => {
      await start({ maxVisible: 1, delay: 300 });
      const [first] = show('One');
      const second = service.show('Two');
      await wait(600);
      expect(texts()).toEqual(['One']);
      first.hide();
      await first.hidden;
      await rest(page);
      expect(texts()).toEqual(['Two']);
      await second.hidden;
    });

    it('can be called off before their turn, or all at once', async () => {
      await start({ maxVisible: 1 });
      const [one, two, three] = show('One', 'Two', 'Three');
      await page.settle();
      two.hide();
      await two.hidden;
      expect(texts()).toEqual(['One']);
      service.clear();
      await Promise.all([one.hidden, three.hidden]);
      await page.settle();
      expect(all()).toEqual([]);
      // Before anything was drawn.
      const others = show('Four', 'Five');
      service.clear();
      await Promise.all(others.map((ref) => ref.hidden));
      await page.settle();
      expect(all()).toEqual([]);
      expect(service.toasts()).toEqual([]);
    });
  });

  describe.each<BsToastPlacement>(['top-end', 'bottom-end'])('a pile at %s', (placement) => {
    it('spreads out for the mouse and the keyboard', async () => {
      await start({ stack: true, placement });
      show('One', 'Two', 'Three');
      await rest(page);
      const height = () => {
        const boxes = all().map(boxOf);
        return boxes.at(-1)!.bottom - boxes[0].top;
      };
      const single = boxOf(all()[2]).height;
      expect(height()).toBeLessThan(single * 1.7);
      const front = boxOf(all()[2]);
      expect(all()[2].contains(document.elementFromPoint(front.x + 60, front.y + 20))).toBe(true);
      await userEvent.hover(all()[2]);
      await vi.waitFor(() => expect(height()).toBeGreaterThan(single * 3));
      await rest(page);
      // Between two of them it stays open.
      const [, two, three] = all().map(boxOf);
      const between = { x: two.x + 50, y: (two.bottom + three.top) / 2 };
      await userEvent.hover(document.documentElement, { position: between, force: true });
      const [lowest] = await range(height, wait(400));
      expect(lowest).toBeGreaterThan(single * 3);
      await userEvent.hover(el('h1'));
      await vi.waitFor(() => expect(height()).toBeLessThan(single * 1.7));
      all()[0].querySelector('button')!.focus();
      await vi.waitFor(() => expect(height()).toBeGreaterThan(single * 3));
    });

    it('stays in the window when one goes', async () => {
      await start({ stack: true, placement });
      const refs = show('One', 'Two', 'Three');
      await rest(page);
      const place = boxOf(all()[2]);
      const next = all()[1];
      refs[2].hide();
      const bottoms = await range(() => boxOf(next).bottom, refs[2].hidden);
      for (const bottom of bottoms) expect(Math.abs(bottom - place.bottom)).toBeLessThan(12);
      await rest(page);
      expect(Math.abs(boxOf(next).bottom - place.bottom)).toBeLessThan(10);
    });
  });

  describe('a swipe', () => {
    let moved: { x: number; y: number; time: number };
    const point = (type: string, x: number, y: number, time: number, target: Element) => {
      const event = new PointerEvent(type, {
        pointerId: 1,
        isPrimary: true,
        bubbles: true,
        clientX: x,
        clientY: y,
      });
      Object.defineProperty(event, 'timeStamp', { value: time });
      target.dispatchEvent(event);
    };
    /** Pulls something by so much, slowly unless told otherwise, and lets go. */
    const pull = async (
      target: Element,
      dx: number,
      { dy = 0, time = 2000, end = 'pointerup' } = {},
    ) => {
      const { x, y } = boxOf(target);
      point('pointerdown', x + 5, y + 5, 0, target);
      for (let i = 1; i <= 10; i++) {
        moved = { x: x + 5 + (dx * i) / 10, y: y + 5 + (dy * i) / 10, time: (time * i) / 10 };
        point('pointermove', moved.x, moved.y, moved.time, target);
      }
      const { style } = target.closest<HTMLElement>('.toast')!;
      const during = { translate: style.translate, select: style.userSelect };
      point(end, moved.x, moved.y, moved.time + 10, target);
      await page.settle();
      return during;
    };
    // The pointer of a made-up event cannot be captured.
    beforeEach(() => vi.spyOn(Element.prototype, 'setPointerCapture').mockReturnValue());

    const body = () => all()[0].querySelector('.toast-body')!;

    it.each<['ltr' | 'rtl', number]>([
      ['ltr', 1],
      ['rtl', -1],
    ])('to its edge takes it away in %s', async (dir, sign) => {
      document.documentElement.dir = dir;
      await start();
      const [far, fast, back] = show('Far', 'Fast', 'Back');
      await rest(page);
      const toast = all()[2];
      const place = boxOf(toast).x;
      const during = await pull(toast.querySelector('.toast-body')!, sign * 100);
      expect(during).toEqual({ translate: `${sign * 100}px`, select: 'none' });
      expect(back.isOpen()).toBe(true);
      expect([toast.style.translate, toast.style.userSelect]).toEqual(['', '']);
      await vi.waitFor(() => expect(boxOf(toast).x).toBeCloseTo(place, 0));
      await pull(body(), sign * 160);
      expect(far.isOpen()).toBe(false);
      await far.hidden;
      await pull(body(), sign * 60, { time: 60 });
      expect(fast.isOpen()).toBe(false);
    });

    it('the other way, up or down, or that the browser takes over, does not', async () => {
      await start();
      const [ref] = show('One');
      await rest(page);
      expect((await pull(body(), -200)).translate).toBe('0px');
      expect((await pull(body(), 60, { dy: 200 })).translate).toBe('');
      await pull(body(), 200, { end: 'pointercancel' });
      expect(ref.isOpen()).toBe(true);
      expect(all()[0].style.translate).toBe('');
    });

    it('works both ways in the middle', async () => {
      await start({ placement: 'top-center' });
      const [one, two] = show('One', 'Two');
      await rest(page);
      await pull(body(), 200);
      expect(one.isOpen()).toBe(false);
      await one.hidden;
      await pull(body(), -200);
      expect(two.isOpen()).toBe(false);
    });

    it('does not begin on a button, or when told not to', async () => {
      await start({}, (host) => host.open.set(true));
      await rest(page);
      expect((await pull(el('#button'), 300)).translate).toBe('');
      expect(getComputedStyle(own()).touchAction).toBe('pan-y');
      page.host.swipe.set(false);
      await page.settle();
      expect(getComputedStyle(own()).touchAction).toBe('auto');
      expect((await pull(el('#text'), 300)).translate).toBe('');
      expect(page.host.open()).toBe(true);
      page.host.swipe.set(true);
      await page.settle();
      await pull(el('#text'), -1000);
      expect(page.host.open()).toBe(false);
      // It comes back to its place.
      await vi.waitFor(() => expect(own().getClientRects()).toHaveLength(0));
      page.host.open.set(true);
      await rest(page);
      expect(own().style.translate).toBe('');
      expect(own().style.getPropertyValue('--_ngxb-toast-from')).toBe('');
    });

    it('is not cut short by the time', async () => {
      await start({}, (host) => {
        host.autohide.set(true);
        host.open.set(true);
      });
      await rest(page);
      const { x, y } = boxOf(el('#text'));
      point('pointerdown', x, y, 0, el('#text'));
      point('pointermove', x + 30, y, 100, el('#text'));
      await wait(500);
      expect(page.host.open()).toBe(true);
      point('pointerup', x + 30, y, 900, el('#text'));
      await vi.waitFor(() => expect(page.host.open()).toBe(false));
    });
  });
});
