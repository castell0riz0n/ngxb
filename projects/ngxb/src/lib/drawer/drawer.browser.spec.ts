import { Component, inject, input, signal, TemplateRef, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideBsConfig } from '@whiteink/ngxb';
import { page as browser } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page, styledClasses } from '../../../testing/dom';
import {
  BsActiveDrawer,
  BsDrawer,
  BsDrawerBreakpoint,
  BsDrawerClose,
  BsDrawerDismiss,
  BsDrawerPlacement,
  BsDrawerService,
} from './public-api';

@Component({
  imports: [BsDrawer, BsDrawerClose, BsDrawerDismiss],
  template: `
    <button id="opener" class="btn-outline" tabindex="0" (click)="open.set(true)">Open</button>
    <nav [class]="navbar()">
      <dialog
        id="drawer"
        aria-labelledby="title"
        bsDrawer
        #drawer="bsDrawer"
        [(open)]="open"
        [placement]="placement()"
        [responsive]="responsive()"
        [backdrop]="backdrop()"
        [scroll]="scroll()"
        [animation]="animation()"
        (closed)="log.push('closed ' + $event)"
        (dismissed)="log.push('dismissed ' + $event)"
        (hidden)="log.push('hidden')"
      >
        <div class="drawer-header">
          <h2 class="drawer-title" id="title">Filters</h2>
          <button id="x" class="btn-close" aria-label="Close" bsDrawerDismiss></button>
        </div>
        <div class="drawer-body"><button id="inside" class="btn-outline">Inside</button></div>
        <div class="drawer-footer">
          <button id="apply" class="btn-outline" [bsDrawerClose]="'applied'">Apply</button>
        </div>
      </dialog>
    </nav>
    <span id="inline">{{ drawer.isInline() }}</span>
    <div style="height: 3000px"></div>
  `,
})
class Host {
  readonly open = signal(false);
  readonly placement = signal<BsDrawerPlacement | undefined>(undefined);
  readonly responsive = signal<BsDrawerBreakpoint | undefined>(undefined);
  readonly backdrop = signal<boolean | 'static' | undefined>(undefined);
  readonly scroll = signal<boolean | undefined>(undefined);
  readonly animation = signal<boolean | undefined>(undefined);
  readonly navbar = signal('');
  readonly log: string[] = [];
}

const drawer = () => el<HTMLDialogElement>('#drawer');
const isLocked = () => getComputedStyle(document.documentElement).overflowY === 'hidden';
const closed = () => vi.waitFor(() => expect(drawer().open).toBe(false));
const wait = () => new Promise((resolve) => setTimeout(resolve, 400));
const { innerWidth: width, innerHeight: height } = window;

describe('dialog[bsDrawer]', () => {
  beforeEach(() => browser.viewport(600, 700));
  afterEach(() => (document.documentElement.dir = ''));
  afterAll(() => browser.viewport(width, height));

  const start = async (setup: (host: Host) => void = () => {}) => {
    const page = await Page.open(Host, setup);
    await page.click('#opener');
    await wait();
    return page;
  };
  /** The sides of the window that the drawer lies against, 16px away. */
  const sides = () => {
    const { left, right, top, bottom } = drawer().getBoundingClientRect();
    const gaps = { left, top, right: innerWidth - right, bottom: innerHeight - bottom };
    return Object.entries(gaps)
      .filter(([, gap]) => Math.abs(gap - 16) < 1)
      .map(([side]) => side)
      .sort();
  };

  it.each<[BsDrawerPlacement | undefined, 'ltr' | 'rtl', string[]]>([
    [undefined, 'ltr', ['bottom', 'left', 'top']],
    ['start', 'rtl', ['bottom', 'right', 'top']],
    ['end', 'ltr', ['bottom', 'right', 'top']],
    ['end', 'rtl', ['bottom', 'left', 'top']],
    ['top', 'ltr', ['left', 'right', 'top']],
    ['bottom', 'rtl', ['bottom', 'left', 'right']],
  ])('opens at %s in %s', async (placement, dir, expected) => {
    document.documentElement.dir = dir;
    await start((h) => h.placement.set(placement));
    // On a busy machine it may still be sliding.
    await vi.waitFor(() => expect(sides()).toEqual(expected));
    expect(drawer().matches(':modal')).toBe(true);
    expect(drawer().contains(document.activeElement)).toBe(true);
    expect(isLocked()).toBe(true);
  });

  it('closes on Escape, a press outside or its buttons, and returns focus', async () => {
    const page = await start();
    await page.press('{Escape}');
    await closed();
    expect(document.activeElement).toBe(el('#opener'));
    expect(isLocked()).toBe(false);
    page.host.open.set(true);
    await page.settle();
    await page.clickAt(590, 300);
    await closed();
    page.host.open.set(true);
    await page.settle();
    await page.click('#apply');
    await closed();
    expect(page.host.log.filter((entry) => entry !== 'hidden')).toEqual([
      'dismissed escape',
      'dismissed backdrop',
      'closed applied',
    ]);
  });

  it.each<[boolean | undefined, boolean | undefined, boolean, boolean]>([
    [undefined, undefined, true, true],
    [undefined, true, true, false],
    [false, undefined, true, true],
    [false, true, false, false],
  ])('backdrop %s and scroll %s: modal %s, locked %s', async (backdrop, scroll, modal, locked) => {
    await start((h) => {
      h.backdrop.set(backdrop);
      h.scroll.set(scroll);
    });
    expect(drawer().open).toBe(true);
    expect(drawer().matches(':modal')).toBe(modal);
    expect(isLocked()).toBe(locked);
    const { backgroundColor } = getComputedStyle(drawer(), '::backdrop');
    expect(backgroundColor === 'rgba(0, 0, 0, 0)').toBe(backdrop === false);
  });

  describe('swiping', () => {
    const swipe = (dx: number, dy: number, target = '#title', pointerType = 'touch') => {
      const send = (type: string, x: number, y: number) =>
        el(target).dispatchEvent(
          new PointerEvent(type, {
            ...{ bubbles: true, pointerId: 7, pointerType, clientX: x, clientY: y },
          }),
        );
      send('pointerdown', 200, 300);
      send('pointerup', 200 + dx, 300 + dy);
    };

    it.each<[BsDrawerPlacement, 'ltr' | 'rtl', number, number]>([
      ['start', 'ltr', -60, 10],
      ['start', 'rtl', 60, 10],
      ['end', 'ltr', 60, 10],
      ['end', 'rtl', -60, 10],
      ['top', 'ltr', 10, -60],
      ['bottom', 'ltr', 10, 60],
    ])('at %s in %s, the way it came closes it', async (placement, dir, dx, dy) => {
      document.documentElement.dir = dir;
      const page = await start((h) => h.placement.set(placement));
      swipe(-dx, -dy);
      swipe(dx / 2, dy / 2);
      swipe(dy, dx);
      swipe(dx, dy, '#title', 'mouse');
      swipe(dx, dy, '#inside');
      expect(page.host.open()).toBe(true);
      swipe(dx, dy);
      await closed();
      expect(page.host.log).toContain('dismissed swipe');
    });

    it('does not close one that must be answered', async () => {
      const page = await start((h) => h.backdrop.set('static'));
      swipe(-60, 0);
      expect(page.host.open()).toBe(true);
      expect(drawer().classList.contains('drawer-static')).toBe(true);
    });
  });

  describe('as a part of the page', () => {
    const semantics = () =>
      ['role', 'aria-labelledby'].map((name) => drawer().getAttribute(name)).join();
    const isInline = () => vi.waitFor(() => expect(el('#inline').textContent).toBe('true'));

    it.each<[string, (host: Host) => void]>([
      ['responsive', (h) => h.responsive.set('md')],
      ['in an expanding navbar', (h) => h.navbar.set('navbar md:navbar-expand')],
    ])('%s: a drawer on a narrow page, contents on a wide one', async (_, setup) => {
      const page = await start(setup);
      expect(drawer().matches(':modal')).toBe(true);
      expect(semantics()).toBe(',title');

      // It turns into contents while open.
      await browser.viewport(1200, 700);
      await isInline();
      await closed();
      await page.settle();
      expect(page.host.open()).toBe(false);
      expect(isLocked()).toBe(false);
      expect(el('#inside').checkVisibility({ visibilityProperty: true })).toBe(true);
      expect(semantics()).toBe('presentation,');

      // There is nothing to open.
      page.host.open.set(true);
      await page.settle();
      expect(drawer().open).toBe(false);
      expect(page.host.open()).toBe(false);

      await browser.viewport(600, 700);
      await vi.waitFor(() => expect(el('#inline').textContent).toBe('false'));
      expect(semantics()).toBe(',title');
      await page.click('#opener');
      expect(drawer().matches(':modal')).toBe(true);
    });

    it('takes a name that changed while it was contents', async () => {
      @Component({
        imports: [BsDrawer, BsDrawerDismiss],
        template: `<form (submit)="submits = submits + 1; $event.preventDefault()">
          <dialog
            id="drawer"
            bsDrawer
            #drawer="bsDrawer"
            responsive="md"
            [attr.aria-label]="name()"
          >
            <button id="x" bsDrawerDismiss>X</button>
          </dialog>
          <span id="inline">{{ drawer.isInline() }}</span>
        </form>`,
      })
      class Named {
        readonly name = signal('Filters');
        submits = 0;
      }
      await browser.viewport(1200, 700);
      const page = await Page.open(Named);
      await isInline();
      await page.settle();
      expect(drawer().ariaLabel).toBeNull();
      page.host.name.set('Filter');
      await page.settle();
      el('#x').click();
      expect(page.host.submits).toBe(0);
      await browser.viewport(600, 700);
      await vi.waitFor(() => expect(el('#inline').textContent).toBe('false'));
      expect(drawer().ariaLabel).toBe('Filter');
    });

    it('does not open when it starts as contents', async () => {
      await browser.viewport(1200, 700);
      const page = await Page.open(Host, (h) => {
        h.responsive.set('md');
        h.open.set(true);
      });
      expect(drawer().open).toBe(false);
      expect(page.host.open()).toBe(false);
      await isInline();
    });
  });

  it('takes defaults from the settings', async () => {
    TestBed.configureTestingModule({
      providers: [provideBsConfig({ drawer: { placement: 'end', animation: false } })],
    });
    await start();
    expect([...drawer().classList].sort()).toEqual(['drawer', 'drawer-end', 'drawer-instant']);
  });

  it('can give every class that Bootstrap styles', async () => {
    const page = await Page.open(Host);
    const seen = new Set(['drawer-static', 'drawer-header', 'drawer-title']);
    const look = async () => {
      await page.settle();
      for (const e of document.querySelectorAll('[class]')) e.classList.forEach((c) => seen.add(c));
    };
    for (const placement of ['start', 'end', 'top', 'bottom'] as const) {
      page.host.placement.set(placement);
      await look();
    }
    for (const responsive of ['sm', 'md', 'lg', 'xl', '2xl'] as const) {
      page.host.responsive.set(responsive);
      await look();
    }
    page.host.animation.set(false);
    await look();
    // Looks that the app adds as classes.
    const looks = ['drawer-fit-content', 'drawer-fullscreen', 'drawer-sheet', 'drawer-translucent'];
    const wanted = styledClasses(/(^|:)drawer(-|$)/);
    expect(wanted.length).toBeGreaterThan(15);
    expect(wanted.filter((name) => !seen.has(name))).toEqual(looks);
  });

  it.each(['light', 'dark'])('is accessible in %s', async (theme) => {
    document.documentElement.setAttribute('data-bs-theme', theme);
    await start();
    await expectAccessible();
    document.documentElement.removeAttribute('data-bs-theme');
  });
});

describe('BsDrawerService', () => {
  @Component({
    selector: 'app-cart',
    imports: [BsDrawerClose],
    template: `
      <div class="drawer-body">{{ count() }}</div>
      <button id="pay" [bsDrawerClose]="count()">Pay</button>
      <button id="more" (click)="active.dismiss('more')">More</button>
    `,
  })
  class Cart {
    readonly count = input.required<number>();
    protected readonly active = inject<BsActiveDrawer<number>>(BsActiveDrawer);
  }

  @Component({
    template: `<ng-template #content let-drawer>
      <button id="done" (click)="drawer.close('done')">Done</button>
    </ng-template>`,
  })
  class ServiceHost {
    readonly drawers = inject(BsDrawerService);
    readonly content =
      viewChild.required<TemplateRef<{ $implicit: BsActiveDrawer<string> }>>('content');
  }

  it('opens a component or a template, and gives the answer', async () => {
    const page = await Page.open(ServiceHost);
    const { drawers, content } = page.host;
    const cart = drawers.open<Cart, number>(Cart, {
      inputs: { count: 2 },
      placement: 'end',
      drawerClass: 'drawer-translucent',
    });
    expect(cart.element.className.split(' ').sort()).toEqual([
      'drawer',
      'drawer-end',
      'drawer-translucent',
    ]);
    expect(drawers.openDrawers()).toEqual([cart]);
    await page.click('#pay');
    expect(await cart.result).toEqual({ closed: true, value: 2 });

    const again = drawers.open(Cart, { inputs: { count: 2 } });
    await page.click('#more');
    expect(await again.result).toEqual({ closed: false, reason: 'more' });

    const template = drawers.open(content());
    await page.click('#done');
    expect(await template.result).toEqual({ closed: true, value: 'done' });
    expect(document.querySelector('dialog')).toBeNull();
  });
});
