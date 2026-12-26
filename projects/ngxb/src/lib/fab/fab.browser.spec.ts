import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterLink } from '@angular/router';
import { provideBsConfig, provideBsScopedConfig } from '@whiteink/ngxb';
import { BsButton } from '@whiteink/ngxb/button';
import { page as browser, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page, parkMouse } from '../../../testing/dom';
import {
  BsFab,
  BsFabAction,
  BsFabDirection,
  BsFabIcon,
  BsFabMenu,
  BsFabPosition,
  BsFabScope,
  BsFabTrigger,
} from './public-api';

@Component({
  imports: [BsButton, BsFab],
  template: `
    <h1>Text</h1>
    <div
      id="box"
      class="position-relative"
      [dir]="dir()"
      style="block-size: 300px; inline-size: 400px"
    >
      <button
        class="btn-solid theme-primary"
        id="fab"
        bsFab
        bsButton
        [busy]="busy()"
        [position]="position()"
        [scope]="scope()"
        [extended]="extended()"
        (click)="clicks.set(clicks() + 1)"
      >
        <span aria-hidden="true">+</span>
        @if (extended()) {
          New trip
        } @else {
          <span class="visually-hidden">New trip, 3 waiting</span>
        }
        <span class="badge theme-danger" aria-hidden="true">3</span>
      </button>
    </div>
  `,
})
class Single {
  readonly dir = signal('ltr');
  readonly busy = signal(false);
  readonly position = signal<BsFabPosition>('bottom-end');
  readonly scope = signal<BsFabScope>('viewport');
  readonly extended = signal(false);
  readonly clicks = signal(0);
}

@Component({
  imports: [BsFab, BsFabMenu, BsFabAction, BsFabIcon, RouterLink],
  template: `
    <h1>Text</h1>
    <button id="other" type="button">Other</button>
    <div [dir]="dir()">
      <bs-fab-menu
        [(open)]="open"
        [position]="position()"
        [direction]="direction()"
        [trigger]="trigger()"
        [autoClose]="autoClose()"
        [sheetOnMobile]="sheet()"
        [backdrop]="backdrop()"
        backdropClass="my-backdrop"
        panelClass="my-panel"
        itemClass="my-item"
        (shown)="log.push('shown')"
        (hidden)="log.push('hidden')"
      >
        <button class="btn-solid theme-primary" id="fab" aria-label="New" bsFab>
          <span bsFabIcon="closed">+</span>
          <span bsFabIcon="open">x</span>
        </button>
        <button class="btn-solid" id="photo" bsFabAction label="Photo" (click)="log.push('photo')">
          P
        </button>
        <button
          class="btn-solid"
          id="film"
          bsFabAction
          label="Film"
          [disabled]="disabled()"
          (click)="log.push('film')"
        >
          F
        </button>
        <a class="btn-solid" id="text" bsFabAction label="Text" routerLink="/there">T</a>
      </bs-fab-menu>
    </div>
  `,
})
class Menu {
  readonly dir = signal('ltr');
  readonly open = signal(false);
  readonly position = signal<BsFabPosition>('bottom-end');
  readonly direction = signal<BsFabDirection>('auto');
  readonly trigger = signal<BsFabTrigger>('click');
  readonly autoClose = signal(true);
  readonly sheet = signal<boolean | 'auto'>('auto');
  readonly backdrop = signal(false);
  readonly disabled = signal(false);
  readonly log: string[] = [];
}

const panel = () => el('.bs-fab-panel');
const isOpen = () => panel().matches('.show:popover-open');
const middle = (selector: string) => {
  const { left, top, width, height } = el(selector).getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
};
/** Once nothing moves any more, places are final. */
const still = async () => {
  await Promise.allSettled(document.getAnimations().map((animation) => animation.finished));
};
const focused = () => document.activeElement?.id;

const { innerWidth: width, innerHeight: height } = window;
beforeEach(async () => {
  TestBed.configureTestingModule({
    providers: [provideRouter([{ path: '**', component: Single }])],
  });
  await browser.viewport(1000, 700);
  await parkMouse();
});
afterAll(() => browser.viewport(width, height));

describe('[bsFab]', () => {
  it.each(
    (['ltr', 'rtl'] as const).flatMap((dir) =>
      (['viewport', 'container'] as const).flatMap((scope) =>
        (['top', 'bottom'] as const).flatMap((block) =>
          (['start', 'center', 'end'] as const).map((side) => [dir, scope, block, side] as const),
        ),
      ),
    ),
  )('floats in the right place: %s, %s, %s-%s', async (dir, scope, block, side) => {
    await Page.open(Single, (host) => {
      host.dir.set(dir);
      host.scope.set(scope);
      host.position.set(`${block}-${side}`);
    });
    const area =
      scope === 'container'
        ? el('#box').getBoundingClientRect()
        : new DOMRect(0, 0, document.documentElement.clientWidth, window.innerHeight);
    const fab = el('#fab').getBoundingClientRect();
    expect([fab.width, fab.height]).toEqual([56, 56]);
    const isLeft = (side === 'start') === (dir === 'ltr');
    if (side === 'center') {
      expect(fab.left + fab.width / 2).toBeCloseTo(area.left + area.width / 2, 0);
    } else if (isLeft) expect(fab.left - area.left).toBeCloseTo(24, 0);
    else expect(area.right - fab.right).toBeCloseTo(24, 0);
    if (block === 'top') expect(fab.top - area.top).toBeCloseTo(24, 0);
    else expect(area.bottom - fab.bottom).toBeCloseTo(24, 0);
  });

  it('is as wide as its text when it is extended', async () => {
    await Page.open(Single, (host) => host.extended.set(true));
    const { width, height } = el('#fab').getBoundingClientRect();
    expect(height).toBe(56);
    expect(width).toBeGreaterThan(90);
  });

  it('can be busy, too', async () => {
    const page = await Page.open(Single, (host) => host.busy.set(true));
    el('#fab').click();
    expect(page.host.clicks()).toBe(0);
    page.host.busy.set(false);
    await page.settle();
    el('#fab').click();
    expect(page.host.clicks()).toBe(1);
    expect(el('#fab').getBoundingClientRect().width).toBe(56);
    await expectAccessible();
  });

  it('takes the input before the nearest settings, and these before those of the app', async () => {
    @Component({
      imports: [BsFab],
      template: `
        <button id="a" bsFab></button>
        <button id="b" bsFab position="top-start"></button>
      `,
      providers: [provideBsScopedConfig({ fab: { position: 'top-center' } })],
    })
    class Part {}
    TestBed.configureTestingModule({
      providers: [provideBsConfig({ fab: { position: 'bottom-start', scope: 'container' } })],
    });
    await Page.open(Part);
    const place = (id: string) => [el(id).dataset['ngxbPlace'], el(id).dataset['ngxbScope']];
    expect(place('#a')).toEqual(['top-center', 'container']);
    expect(place('#b')).toEqual(['top-start', 'container']);
  });
});

describe('bs-fab-menu', () => {
  it('opens and closes with a click, and says so', async () => {
    const page = await Page.open(Menu);
    const fab = el('#fab');
    expect([fab.ariaExpanded, fab.ariaHasPopup]).toEqual(['false', 'menu']);
    expect(fab.getAttribute('aria-controls')).toBe(panel().id);
    expect(el('[bsFabIcon=open]').checkVisibility()).toBe(false);
    await page.click('#fab');
    expect(isOpen()).toBe(true);
    expect([page.host.open(), fab.ariaExpanded, focused()]).toEqual([true, 'true', 'fab']);
    expect(panel().getAttribute('aria-labelledby')).toBe('fab');
    expect(el('[bsFabIcon=open]').checkVisibility()).toBe(true);
    expect(el('[bsFabIcon=closed]').checkVisibility()).toBe(false);
    expect(panel().classList.contains('my-panel')).toBe(true);
    expect(el('#photo').classList.contains('my-item')).toBe(true);
    await expectAccessible();
    await vi.waitFor(() => expect(page.host.log).toEqual(['shown']));
    await page.click('#fab');
    expect(page.host.open()).toBe(false);
    await vi.waitFor(() => expect(page.host.log).toEqual(['shown', 'hidden']));
    expect(panel().matches(':popover-open')).toBe(false);
  });

  it('works with the keyboard', async () => {
    const page = await Page.open(Menu, (host) => host.disabled.set(true));
    el('#fab').focus();
    await page.press('{Enter}');
    expect(focused()).toBe('photo');
    await page.press('{ArrowDown}');
    // Like in every menu, one that is disabled can be found.
    expect(focused()).toBe('film');
    await page.press('{Enter}');
    expect(page.host.log.includes('film')).toBe(false);
    expect(page.host.open()).toBe(true);
    await page.press('{End}');
    expect(focused()).toBe('text');
    await page.press('{ArrowUp}{Home}');
    expect(focused()).toBe('photo');
    await page.press('{Escape}');
    expect([page.host.open(), focused()]).toEqual([false, 'fab']);
    await page.press('{ArrowUp}');
    expect(focused()).toBe('text');
    await page.press('{Escape}');
    await page.press('{ArrowDown}');
    expect(focused()).toBe('photo');
    await page.press(' ');
    expect(page.host.log.includes('photo')).toBe(true);
    expect([page.host.open(), focused()]).toEqual([false, 'fab']);
  });

  it('follows links, closes on a press outside and when the focus leaves', async () => {
    const page = await Page.open(Menu);
    await page.click('#fab');
    await still();
    await page.click('#text');
    expect(page.host.open()).toBe(false);
    await vi.waitFor(() => expect(TestBed.inject(Router).url).toBe('/there'));
    await page.click('#fab');
    await page.clickAt(500, 300);
    expect(page.host.open()).toBe(false);
    await page.click('#fab');
    el('#other').focus();
    await page.settle();
    expect(page.host.open()).toBe(false);
  });

  it('stays open after an action without autoClose', async () => {
    const page = await Page.open(Menu, (host) => host.autoClose.set(false));
    await page.click('#fab');
    await still();
    await page.click('#photo');
    expect(page.host.open()).toBe(true);
  });

  it('opens by a signal, without taking the focus', async () => {
    const page = await Page.open(Menu);
    el('#other').focus();
    page.host.open.set(true);
    await page.settle();
    expect([isOpen(), focused()]).toEqual([true, 'other']);
    page.host.open.set(false);
    await page.settle();
    expect([isOpen(), focused()]).toEqual([false, 'other']);
  });

  it.each(['hover', 'both'] as const)('opens under the mouse: %s', async (trigger) => {
    const page = await Page.open(Menu, (host) => host.trigger.set(trigger));
    await userEvent.hover(el('#fab'));
    await page.settle();
    expect(page.host.open()).toBe(true);
    await still();
    // On the way to an action, it stays.
    await userEvent.hover(el('#text'));
    await new Promise((resolve) => setTimeout(resolve, 350));
    expect(page.host.open()).toBe(true);
    await parkMouse();
    await vi.waitFor(() => expect(page.host.open()).toBe(false));
    // A click keeps it.
    await userEvent.hover(el('#fab'));
    await page.click('#fab');
    await parkMouse();
    await new Promise((resolve) => setTimeout(resolve, 350));
    expect(page.host.open()).toBe(true);
  });

  it.each(['focus', 'both'] as const)('opens with the focus, once: %s', async (trigger) => {
    const page = await Page.open(Menu, (host) => host.trigger.set(trigger));
    el('#fab').focus();
    await page.settle();
    expect([page.host.open(), focused()]).toEqual([true, 'fab']);
    await page.press('{Enter}');
    expect([page.host.open(), focused()]).toEqual([true, 'photo']);
    await page.press('{Escape}');
    expect([page.host.open(), focused()]).toEqual([false, 'fab']);
  });

  it('does not open under the mouse or with the focus by itself', async () => {
    const page = await Page.open(Menu);
    await userEvent.hover(el('#fab'));
    el('#fab').focus();
    await page.settle();
    expect(page.host.open()).toBe(false);
  });

  it.each([
    ['ltr', 'bottom-end', 'auto', 0, -1],
    ['ltr', 'top-end', 'auto', 0, 1],
    ['ltr', 'bottom-center', 'up', 0, -1],
    ['ltr', 'top-start', 'down', 0, 1],
    ['ltr', 'bottom-end', 'start', -1, 0],
    ['rtl', 'bottom-end', 'start', 1, 0],
    ['ltr', 'bottom-start', 'end', 1, 0],
    ['rtl', 'bottom-start', 'end', -1, 0],
    // Without room, on the other side.
    ['ltr', 'bottom-end', 'down', 0, -1],
    ['ltr', 'top-end', 'up', 0, 1],
    ['ltr', 'bottom-end', 'end', -1, 0],
  ] as const)('opens to the right side: %s, %s, %s', async (dir, position, direction, x, y) => {
    const page = await Page.open(Menu, (host) => {
      host.dir.set(dir);
      host.position.set(position);
      host.direction.set(direction);
    });
    await page.click('#fab');
    await still();
    const from = middle('#fab');
    for (const id of ['#photo', '#film', '#text']) {
      const to = middle(id);
      const way = [to.x - from.x, to.y - from.y].map((far) =>
        Math.abs(far) < 1 ? 0 : Math.sign(far),
      );
      expect(way).toEqual([x, y]);
    }
    const isAcross = x !== 0;
    expect(panel().getAttribute('aria-orientation')).toBe(isAcross ? 'horizontal' : 'vertical');
    if (!isAcross) return;
    // The arrows go where they point.
    el('#photo').focus();
    await page.press(dir === 'ltr' ? '{ArrowRight}' : '{ArrowLeft}');
    expect(focused()).toBe('film');
    await page.press(dir === 'ltr' ? '{ArrowLeft}' : '{ArrowRight}');
    expect(focused()).toBe('photo');
  });

  it.each([
    ['ltr', 'bottom-end', -1],
    ['rtl', 'bottom-end', 1],
    ['ltr', 'bottom-start', 1],
    ['rtl', 'bottom-start', -1],
  ] as const)('has its labels inside of the window: %s, %s', async (dir, position, side) => {
    const page = await Page.open(Menu, (host) => {
      host.dir.set(dir);
      host.position.set(position);
    });
    await page.click('#fab');
    await still();
    const way = middle('#photo .bs-fab-label').x - middle('#photo').x;
    expect(Math.sign(way)).toBe(side);
    expect(el('#photo .bs-fab-label').checkVisibility({ visibilityProperty: true })).toBe(true);
  });

  it('darkens the page behind it, and a press there only closes it', async () => {
    const page = await Page.open(Menu, (host) => host.backdrop.set(true));
    const backdrop = el('.bs-fab-backdrop');
    expect(backdrop.classList.contains('my-backdrop')).toBe(true);
    expect(getComputedStyle(backdrop).visibility).toBe('hidden');
    await page.click('#fab');
    await still();
    expect(document.elementFromPoint(300, 300)).toBe(backdrop);
    const { x, y } = middle('#fab');
    expect(el('#fab').contains(document.elementFromPoint(x, y))).toBe(true);
    await page.clickAt(300, 300);
    expect(page.host.open()).toBe(false);
  });

  it('is a list at the bottom of a small window, if it is told to', async () => {
    await browser.viewport(390, 700);
    const page = await Page.open(Menu, (host) => host.sheet.set(true));
    await page.click('#fab');
    await still();
    expect(panel().classList.contains('bs-sheet')).toBe(true);
    const { left, right, bottom } = panel().getBoundingClientRect();
    expect([left, right, bottom]).toEqual([0, 390, 700]);
    expect(el('#photo').getBoundingClientRect().width).toBeGreaterThan(300);
    await expectAccessible();
    await page.click('#photo');
    expect(page.host.log).toContain('photo');
    expect(page.host.open()).toBe(false);
  });

  it('comes one after the other, and goes before the panel does', async () => {
    const page = await Page.open(Menu);
    el('#fab').click();
    await page.settle();
    const delay = (id: string) => getComputedStyle(el(id)).transitionDelay.split(',')[0];
    // The nearest one is first.
    expect(['#photo', '#film', '#text'].map(delay)).toEqual(['0.06s', '0.03s', '0s']);
    await still();
    el('#fab').click();
    await page.settle();
    expect(panel().matches(':popover-open')).toBe(true);
    expect(panel().inert).toBe(true);
    await vi.waitFor(() => expect(panel().matches(':popover-open')).toBe(false));
  });

  it('leaves nothing behind when it goes while it is open', async () => {
    const page = await Page.open(Menu);
    await page.click('#fab');
    page.fixture.destroy();
    await userEvent.keyboard('{Escape}');
    expect(page.host.open()).toBe(true);
  });
});
