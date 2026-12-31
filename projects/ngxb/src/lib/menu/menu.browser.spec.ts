import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BsOverlayStackService, BsPlacement, provideBsConfig } from '@whiteink/ngxb';
import { BsDialog } from '@whiteink/ngxb/dialog';
import { page as browser, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page, styledClasses } from '../../../testing/dom';
import { BsMenu, BsMenuAutoClose, BsMenuToggle } from './public-api';

@Component({
  imports: [BsMenu, BsMenuToggle],
  template: `
    <button id="before" class="btn-outline" tabindex="0">Before</button>
    <div style="margin: 260px 250px">
      <button id="toggle" class="btn-outline" tabindex="0" [bsMenuToggle]="menu">File</button>
      <div
        bsMenu
        id="menu"
        #menu="bsMenu"
        [(open)]="open"
        [placement]="placement()"
        [autoClose]="autoClose()"
        (shown)="log.push('shown')"
        (hidden)="log.push('hidden')"
      >
        <h2 class="menu-header" id="header">Header</h2>
        <button class="menu-item" id="new" tabindex="0" (click)="log.push('new')">New</button>
        <button class="menu-item" disabled>Disabled</button>
        <div class="submenu" id="wrapper">
          <button class="menu-item" id="more" tabindex="0" [bsMenuToggle]="sub">More</button>
          <div bsMenu id="sub" #sub="bsMenu">
            <button class="menu-item" id="sub-first" tabindex="0">First</button>
            <div class="submenu">
              <button class="menu-item" id="deep" tabindex="0" [bsMenuToggle]="third">Deep</button>
              <div bsMenu id="third" #third="bsMenu">
                <button class="menu-item" id="deepest" tabindex="0">Deepest</button>
              </div>
            </div>
          </div>
        </div>
        <div class="submenu">
          <button class="menu-item" id="other" tabindex="0" [bsMenuToggle]="second">Other</button>
          <div bsMenu id="second" #second="bsMenu">
            <button class="menu-item" id="second-first">Second</button>
          </div>
        </div>
        <form id="form"><label for="field">Name</label><input id="field" /></form>
        <a class="menu-item" id="last" href="#last">Last</a>
      </div>
    </div>
    <button id="after" class="btn-outline" tabindex="0">After</button>
  `,
})
class Host {
  readonly open = signal(false);
  readonly placement = signal<BsPlacement | undefined>(undefined);
  readonly autoClose = signal<BsMenuAutoClose | undefined>(undefined);
  readonly log: string[] = [];
}

const { innerWidth: width, innerHeight: height } = window;
const active = () => document.activeElement?.id;
const shown = () =>
  ['menu', 'sub', 'third', 'second'].filter((id) => el('#' + id).classList.contains('show'));
const gone = (id = 'menu') =>
  vi.waitFor(() => expect(getComputedStyle(el('#' + id)).display).toBe('none'));
const box = (id: string) => {
  const { offsetWidth, offsetHeight } = el(id);
  // Without the scale that it opens with.
  const { x, y } = { x: parseFloat(el(id).style.left), y: parseFloat(el(id).style.top) };
  return { left: x, right: x + offsetWidth, top: y, bottom: y + offsetHeight };
};

describe('[bsMenu]', () => {
  beforeEach(() => browser.viewport(1000, 700));
  afterEach(() => {
    document.documentElement.dir = '';
    document.documentElement.removeAttribute('data-bs-theme');
  });
  afterAll(() => browser.viewport(width, height));

  const start = async (setup: (host: Host) => void = () => {}) => {
    const page = await Page.open(Host, setup);
    await page.click('#toggle');
    return page;
  };

  it('keeps an id that is bound', async () => {
    @Component({
      imports: [BsMenu, BsMenuToggle],
      template: `<button [bsMenuToggle]="menu">File</button>
        <div bsMenu #menu="bsMenu" [id]="id()"></div>`,
    })
    class Bound {
      readonly id = signal('one');
    }
    const page = await Page.open(Bound);
    page.host.id.set('two');
    await page.settle();
    expect(el('.menu').id).toBe('two');
    expect(el('button').getAttribute('aria-controls')).toBe('two');
  });

  it('opens and closes with its button', async () => {
    const page = await Page.open(Host);
    const toggle = el('#toggle');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(toggle.getAttribute('aria-controls')).toBe('menu');
    expect(shown()).toEqual([]);

    await page.click('#toggle');
    expect(page.host.open()).toBe(true);
    expect(shown()).toEqual(['menu']);
    expect(el('#menu').matches(':popover-open')).toBe(true);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(toggle.classList.contains('show')).toBe(true);
    expect(active()).toBe('toggle');
    await vi.waitFor(() => expect(page.host.log).toEqual(['shown']));

    await page.click('#toggle');
    expect(page.host.open()).toBe(false);
    await vi.waitFor(() => expect(page.host.log).toEqual(['shown', 'hidden']));
    expect(getComputedStyle(el('#menu')).display).toBe('none');
    expect(el('#menu').matches(':popover-open')).toBe(false);
    expect(toggle.classList.contains('show')).toBe(false);
  });

  it('may be opened again while it is closing', async () => {
    const page = await start();
    // A closing that starts halfway through the opening is over almost at once.
    await vi.waitFor(() => expect(page.host.log).toEqual(['shown']));
    // Or a busy browser has closed it before it is opened again.
    el('#menu').style.transitionDuration = '10s';
    for (const open of [false, true]) {
      page.host.open.set(open);
      await page.settle();
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
    expect(el('#menu').matches(':popover-open')).toBe(true);
    expect(el('#menu').inert).toBe(false);
    expect(page.host.log).not.toContain('hidden');
  });

  it.each<[BsPlacement | undefined, 'ltr' | 'rtl', string]>([
    [undefined, 'ltr', 'bottom-start'],
    [undefined, 'rtl', 'bottom-end'],
    ['top-end', 'ltr', 'top-end'],
    ['end-start', 'ltr', 'right-start'],
    ['end-start', 'rtl', 'left-start'],
  ])('is placed at %s in %s', async (placement, dir, expected) => {
    document.documentElement.dir = dir;
    await start((h) => h.placement.set(placement));
    expect(el('#menu').getAttribute('data-bs-placement')).toBe(expected);
    const [menu, toggle] = [box('#menu'), el('#toggle').getBoundingClientRect()];
    const gaps = {
      'bottom-start': [menu.top - toggle.bottom, menu.left - toggle.left],
      'bottom-end': [menu.top - toggle.bottom, menu.right - toggle.right],
      'top-end': [toggle.top - menu.bottom, menu.right - toggle.right],
      'right-start': [menu.left - toggle.right, menu.top - toggle.top],
      'left-start': [toggle.left - menu.right, menu.top - toggle.top],
    }[expected]!;
    expect(gaps[0]).toBeCloseTo(2, 0);
    expect(gaps[1]).toBeCloseTo(0, 0);
  });

  describe('what closes it', () => {
    it.each<[BsMenuAutoClose | undefined, boolean, boolean]>([
      [undefined, true, true],
      [false, false, false],
      ['inside', true, false],
      ['outside', false, true],
    ])('autoClose %s: inside %s, outside %s', async (autoClose, inside, outside) => {
      const page = await start((h) => h.autoClose.set(autoClose));
      await page.click('#new');
      expect(page.host.log).toContain('new');
      expect(page.host.open()).toBe(!inside);
      page.host.open.set(true);
      await page.settle();
      await page.click('#before');
      expect(page.host.open()).toBe(!outside);
      expect(active()).toBe('before');
    });

    it('stays open for a form and for the button of a submenu', async () => {
      const page = await start();
      await page.click('#field');
      await page.click('#more');
      expect(page.host.open()).toBe(true);
    });

    it('focuses the button after a choice that left focus nowhere, as in Safari', async () => {
      const page = await start();
      (document.activeElement as HTMLElement).blur();
      page.host.open.set(false);
      await page.settle();
      expect(active()).toBe('toggle');
    });

    it('lets people choose slowly in something that can have the focus, as in Safari', async () => {
      // Safari gives a button that is pressed no focus, but what is around it.
      @Component({
        imports: [BsMenu, BsMenuToggle],
        template: `<div tabindex="-1">
          <button id="toggle" class="btn-outline" [bsMenuToggle]="menu">File</button>
          <div bsMenu id="menu" #menu="bsMenu">
            <button class="menu-item" id="new" (click)="chosen = chosen + 1">New</button>
          </div>
        </div>`,
      })
      class Around {
        chosen = 0;
      }
      const page = await Page.open(Around);
      await page.click('#toggle');
      await userEvent.click(el('#new'), { delay: 150 });
      await page.settle();
      expect(page.host.chosen).toBe(1);
      await gone();
      expect(active()).toBe('toggle');
    });

    it('returns focus from a chosen item to the button', async () => {
      const page = await start();
      await page.click('#new');
      expect(active()).toBe('toggle');
    });

    it('closes when Tab leaves it, and not before', async () => {
      const page = await start();
      el('#field').focus();
      expect(page.host.open()).toBe(true);
      el('#after').focus();
      await page.settle();
      expect(page.host.open()).toBe(false);
      expect(active()).toBe('after');
    });

    it('leaves nothing behind when it is removed while open', async () => {
      const page = await start();
      page.fixture.destroy();
      expect(TestBed.inject(BsOverlayStackService).size()).toBe(0);
      await page.press('{Escape}');
    });
  });

  describe('keys', () => {
    it('ArrowDown opens it on the first item, ArrowUp on the last', async () => {
      const page = await Page.open(Host);
      el('#toggle').focus();
      await page.press('{ArrowDown}');
      expect(active()).toBe('new');
      await page.press('{Escape}');
      expect(active()).toBe('toggle');
      expect(page.host.open()).toBe(false);
      await page.press('{ArrowUp}');
      expect(active()).toBe('last');
    });

    it('moves among its own items, and stops at both ends', async () => {
      const page = await start();
      const seen: (string | undefined)[] = [];
      const keys = ['{ArrowDown}', '{ArrowDown}', '{ArrowDown}', '{ArrowDown}', '{ArrowDown}'];
      for (const key of [...keys, '{ArrowUp}', '{Home}', '{ArrowUp}', '{End}']) {
        await page.press(key);
        seen.push(active());
      }
      expect(seen.join()).toBe('new,more,other,last,last,other,new,new,last');
    });

    it('leaves the keys of a text field alone', async () => {
      const page = await start();
      await page.click('#field');
      await page.press('ab{Home}c{ArrowDown}');
      expect(el<HTMLInputElement>('#field').value).toBe('cab');
      expect(active()).toBe('field');
    });

    it.each([
      ['ltr', '{ArrowRight}', '{ArrowLeft}'],
      ['rtl', '{ArrowLeft}', '{ArrowRight}'],
    ])('opens and leaves submenus in %s', async (dir, enter, exit) => {
      document.documentElement.dir = dir;
      const page = await start();
      await page.press('{ArrowDown}{ArrowDown}' + enter);
      expect(active()).toBe('sub-first');
      expect(shown()).toEqual(['menu', 'sub']);
      expect(el('#sub').getAttribute('data-bs-placement')).toBe(
        dir === 'rtl' ? 'left-start' : 'right-start',
      );
      expect(el('#wrapper').classList.contains('show')).toBe(true);
      await page.press('{ArrowDown}{Enter}');
      expect(active()).toBe('deepest');
      expect(shown()).toEqual(['menu', 'sub', 'third']);
      await page.press(exit);
      expect(active()).toBe('deep');
      await page.press(exit);
      expect(active()).toBe('more');
      expect(shown()).toEqual(['menu']);
      expect(el('#wrapper').classList.contains('show')).toBe(false);
      await page.press(exit);
      expect(active()).toBe('more');
    });

    it('Escape closes one level at a time', async () => {
      const page = await start();
      await page.press('{ArrowDown}{ArrowDown}{Enter}');
      await page.press('{Escape}');
      expect(shown()).toEqual(['menu']);
      expect(active()).toBe('more');
      await page.press('{Escape}');
      expect(shown()).toEqual([]);
      expect(active()).toBe('toggle');
    });
  });

  describe('submenus', () => {
    it('open under the mouse, one at a time, and close when it is gone', async () => {
      const page = await start();
      await userEvent.hover(el('#more'));
      await page.settle();
      expect(shown()).toEqual(['menu', 'sub']);
      expect(active()).toBe('toggle');
      // A click must not close what the mouse has just opened.
      await page.click('#more');
      expect(shown()).toEqual(['menu', 'sub']);
      await userEvent.hover(el('#deep'));
      await page.settle();
      expect(shown()).toEqual(['menu', 'sub', 'third']);
      await userEvent.hover(el('#other'));
      await vi.waitFor(() => expect(shown()).toEqual(['menu', 'second']));
      await userEvent.hover(el('#new'));
      await vi.waitFor(() => expect(shown()).toEqual(['menu']));
    });

    it('leave time to cross another item on the way', async () => {
      await start();
      await userEvent.hover(el('#more'));
      await vi.waitFor(() => expect(shown()).toEqual(['menu', 'sub']));
      el('#more').dispatchEvent(new PointerEvent('pointerleave', { pointerType: 'mouse' }));
      el('#other').dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
      el('#sub').dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
      await new Promise((resolve) => setTimeout(resolve, 400));
      expect(shown()).toEqual(['menu', 'sub']);
    });

    it('stay closed when the menu closes before their time has come', async () => {
      const page = await start();
      await page.press('{ArrowDown}{ArrowDown}{Enter}');
      el('#other').dispatchEvent(new PointerEvent('pointerenter', { pointerType: 'mouse' }));
      page.host.open.set(false);
      await new Promise((resolve) => setTimeout(resolve, 400));
      expect(shown()).toEqual([]);
    });

    it('only open with a click when asked to', async () => {
      TestBed.configureTestingModule({
        providers: [provideBsConfig({ menu: { submenuTrigger: 'click' } })],
      });
      const page = await start();
      await userEvent.hover(el('#more'));
      await page.settle();
      expect(shown()).toEqual(['menu']);
      await page.click('#more');
      expect(shown()).toEqual(['menu', 'sub']);
      await page.click('#more');
      expect(shown()).toEqual(['menu']);
    });

    it('close with the whole menu once an item is chosen', async () => {
      const page = await start();
      await page.click('#more');
      await page.click('#sub-first');
      expect(shown()).toEqual([]);
      expect(active()).toBe('toggle');
      await gone('sub');
      await page.click('#toggle');
      expect(shown()).toEqual(['menu']);
    });

    it('replace their parent on a small window, with a way back', async () => {
      await browser.viewport(375, 600);
      TestBed.configureTestingModule({
        providers: [provideBsConfig({ menu: { backLabel: 'بازگشت' } })],
      });
      const page = await start();
      expect(el('#sub .menu-back').checkVisibility()).toBe(false);
      await page.click('#more');
      expect(shown()).toEqual(['menu', 'sub']);
      expect(el('#sub').matches(':popover-open')).toBe(false);
      expect(el('#new').checkVisibility()).toBe(false);
      const back = el('#sub > .menu-back > .menu-item');
      expect(back.textContent).toBe('بازگشت');
      expect(document.activeElement).toBe(back);
      await page.press('{ArrowDown}');
      expect(active()).toBe('sub-first');
      await page.click(back);
      expect(shown()).toEqual(['menu']);
      expect(active()).toBe('more');

      await page.click('#more');
      await page.click('#sub-first');
      expect(shown()).toEqual([]);
      expect(active()).toBe('toggle');
    });

    it('close when the window becomes small or large', async () => {
      const page = await start();
      await page.press('{ArrowDown}{ArrowDown}{Enter}');
      await browser.viewport(375, 600);
      await vi.waitFor(() => expect(shown()).toEqual(['menu']));
      // With the mouse on it, it would rightly open again beside its parent.
      el('#more').focus();
      await page.press('{Enter}');
      expect(shown()).toEqual(['menu', 'sub']);
      await browser.viewport(1000, 700);
      await vi.waitFor(() => expect(shown()).toEqual(['menu']));
    });
  });

  it('takes the place of its parent when opened again before it has gone', async () => {
    const page = await start();
    await page.press('{ArrowDown}{ArrowDown}{Enter}');
    el('#sub').style.transition = 'opacity 2s';
    await browser.viewport(375, 600);
    await vi.waitFor(() => expect(shown()).toEqual(['menu']));
    el('#more').click();
    await page.settle();
    expect(shown()).toEqual(['menu', 'sub']);
    expect(el('#sub').matches(':popover-open')).toBe(false);
    await browser.viewport(1000, 700);
    await vi.waitFor(() => expect(shown()).toEqual(['menu']));
  });

  it('scrolls when it is taller than the window, without cutting off a submenu', async () => {
    await browser.viewport(1000, 260);
    const page = await start((h) => h.placement.set('end-start'));
    const menu = el('#menu');
    menu.append(...Array.from({ length: 20 }, () => document.createElement('hr')));
    await vi.waitFor(() => expect(menu.scrollHeight).toBeGreaterThan(menu.clientHeight + 50));
    await vi.waitFor(() => expect(box('#menu').bottom).toBeLessThanOrEqual(252));
    await page.press('{ArrowDown}{ArrowDown}{Enter}');
    await new Promise((resolve) => setTimeout(resolve, 250));
    const { x, y, width } = el('#sub-first').getBoundingClientRect();
    expect(document.elementFromPoint(x + width - 5, y + 5)?.id).toBe('sub-first');
  });

  it('bears a mouse that is there before it is ready', () => {
    const errors = vi.spyOn(console, 'error');
    const fixture = TestBed.createComponent(Host);
    const toggle: HTMLElement = fixture.nativeElement.querySelector('#toggle');
    for (const type of ['pointerenter', 'pointerleave', 'focusout']) {
      toggle.dispatchEvent(new PointerEvent(type, { pointerType: 'mouse' }));
    }
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  });

  it('can stand beside something else than its button', async () => {
    @Component({
      imports: [BsMenu, BsMenuToggle],
      template: `<div class="btn-group" #group style="margin: 100px">
        <button class="btn-solid">A long name</button>
        <button id="toggle" [bsMenuToggle]="menu">More</button>
        <div bsMenu #menu="bsMenu" [anchor]="group"><a class="menu-item" href="#">One</a></div>
      </div>`,
    })
    class Split {}
    const page = await Page.open(Split);
    await page.click('#toggle');
    const menu = el('.menu');
    expect(menu.id).toBe(el('#toggle').getAttribute('aria-controls'));
    expect(parseFloat(menu.style.left)).toBeCloseTo(
      el('.btn-group').getBoundingClientRect().left,
      0,
    );
  });

  it('closes before a dialog that it is in', async () => {
    @Component({
      imports: [BsMenu, BsMenuToggle, BsDialog],
      template: `<dialog bsDialog aria-label="Dialog" [(open)]="open">
        <button id="toggle" [bsMenuToggle]="menu">More</button>
        <div bsMenu id="menu" #menu="bsMenu"><a class="menu-item" href="#">One</a></div>
      </dialog>`,
    })
    class InDialog {
      readonly open = signal(true);
    }
    const page = await Page.open(InDialog);
    await page.click('#toggle');
    expect(el('#menu').classList.contains('show')).toBe(true);
    await page.press('{Escape}');
    expect(el('#menu').classList.contains('show')).toBe(false);
    expect(page.host.open()).toBe(true);
    await page.press('{Escape}');
    expect(page.host.open()).toBe(false);
  });

  it('knows every class that Bootstrap styles', () => {
    const looks = ['menu-scrollable', 'menu-translucent'];
    const contents = ['menu-divider', 'menu-header', 'menu-item', 'menu-text'];
    const parts = ['menu-item-check', 'menu-item-content', 'menu-item-description'];
    const toggles = ['menu-item-icon', 'menu-toggle-split'];
    expect(styledClasses(/^(sub)?menu(-|$)/)).toEqual(
      [...looks, ...contents, ...parts, ...toggles, 'menu', 'menu-back', 'submenu'].sort(),
    );
  });

  it.each(['light', 'dark'])('is accessible in %s', async (theme) => {
    document.documentElement.setAttribute('data-bs-theme', theme);
    const page = await start();
    await page.press('{ArrowDown}{ArrowDown}{Enter}');
    await expectAccessible();
  });
});
