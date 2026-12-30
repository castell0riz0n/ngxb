import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideBsConfig } from '@whiteink/ngxb';
import { BsMenu, BsMenuCheck, BsMenuToggle } from '@whiteink/ngxb/menu';
import { page as browser, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import { BsContextMenu, BsContextMenuItem, BsContextMenuService } from './public-api';

@Component({
  imports: [BsContextMenu, BsMenu, BsMenuCheck, BsMenuToggle],
  template: `
    <main>
      <div id="outer" [bsContextMenu]="outer" style="inline-size: 1200px; block-size: 700px">
        <button
          id="items"
          class="btn-outline"
          [bsContextMenu]="items()"
          bsContextMenuData="Budget"
          (click)="log.push('click')"
        >
          Items
        </button>
        <button
          id="place"
          class="btn-outline"
          [bsContextMenu]="places"
          [bsContextMenuDataAt]="placeAt"
        >
          Place
        </button>
        <button id="template" class="btn-outline" [bsContextMenu]="menu" bsContextMenuData="Guests">
          Template
        </button>
      </div>
      <div style="block-size: 2000px"></div>
    </main>
    <ng-template #menu let-name>
      <button class="menu-item" id="name" (click)="log.push(name)">{{ name }}</button>
      <button class="menu-item" id="check" [(bsMenuCheck)]="isOn">On</button>
      <div class="submenu">
        <button class="menu-item" id="more" [bsMenuToggle]="sub">More</button>
        <div bsMenu #sub="bsMenu" id="sub">
          <button class="menu-item" id="inner">Inner</button>
          <div class="submenu">
            <button class="menu-item" id="deep" [bsMenuToggle]="third">Deep</button>
            <div bsMenu #third="bsMenu" id="third">
              <button class="menu-item" id="deepest" (click)="log.push('deepest')">Deepest</button>
            </div>
          </div>
        </div>
      </div>
    </ng-template>
  `,
})
class Host {
  readonly log: string[] = [];
  readonly isOn = signal(false);
  readonly placeAt = ({ clientX }: { clientX: number }) => clientX;
  readonly places = (x: number): BsContextMenuItem<number>[] => [
    { label: `At ${x}`, action: (at) => this.log.push(`at ${at}`) },
  ];
  readonly outer: BsContextMenuItem<undefined>[] = [
    { label: 'Outer', action: () => this.log.push('outer') },
  ];
  readonly items = signal<BsContextMenuItem<string>[] | null>([
    { type: 'header', label: 'File' },
    {
      label: 'Edit',
      icon: 'bi bi-pencil',
      shortcut: 'Control+E',
      action: (name) => this.log.push(`edit ${name}`),
    },
    { label: 'Locked', disabled: true },
    { type: 'checkbox', label: 'Pinned', checked: true },
    { type: 'radio', label: 'Small', checked: false },
    {
      label: 'Move',
      items: [{ label: 'Up', action: (name) => this.log.push(`up ${name}`) }, { label: 'Down' }],
    },
    { type: 'divider' },
    { label: 'Delete', danger: true },
  ]);
}

const menu = () => el('bs-context-menu > .menu');
const focused = () => document.activeElement?.textContent?.trim();
const itemWith = (text: string) =>
  [...document.querySelectorAll<HTMLElement>('bs-context-menu .menu-item')].find((item) =>
    item.textContent?.includes(text),
  )!;

/** As the browser sends it for the right button, or for a key when there is no point. */
async function rightClick(page: Page<unknown>, selector: string, x?: number, y?: number) {
  const target = el(selector);
  const box = target.getBoundingClientRect();
  target.dispatchEvent(
    new MouseEvent('contextmenu', {
      bubbles: true,
      cancelable: true,
      button: 2,
      clientX: x ?? box.left + 5,
      clientY: y ?? box.top + 5,
    }),
  );
  await page.settle();
}

const touch = (type: string, target: Element, x = 100, y = 100) =>
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      isPrimary: true,
      pointerType: 'touch',
      clientX: x,
      clientY: y,
    }),
  );
const wait = (time: number) => new Promise((resolve) => setTimeout(resolve, time));

describe('context menu', () => {
  afterEach(async () => {
    document.documentElement.dir = '';
    await browser.viewport(1280, 800);
  });

  it('opens at the mouse on a real right click, and gives the data to the action', async () => {
    const page = await Page.open(Host);
    await userEvent.click(el('#items'), { button: 'right', position: { x: 12, y: 9 } });
    await page.settle();
    const box = el('#items').getBoundingClientRect();
    // Not while it still grows.
    await Promise.all(
      menu()
        .getAnimations()
        .map(({ finished }) => finished),
    );
    const { left, top } = menu().getBoundingClientRect();
    expect(left).toBeCloseTo(box.left + 12, 0);
    expect(top).toBeCloseTo(box.top + 9, 0);
    expect(focused()).toContain('Edit');
    await page.click(itemWith('Edit'));
    expect(page.host.log).toEqual(['edit Budget']);
    await vi.waitFor(() => expect(el('bs-context-menu')).toBeNull());
  });

  it('is only one, of the innermost element', async () => {
    const page = await Page.open(Host);
    await rightClick(page, '#items');
    await rightClick(page, '#outer', 600, 400);
    expect(document.querySelectorAll('bs-context-menu').length).toBe(1);
    expect(menu().textContent).toContain('Outer');
  });

  it('works the data out from the place', async () => {
    const page = await Page.open(Host);
    await rightClick(page, '#place', 321, 30);
    expect(focused()).toBe('At 321');
    await page.press('{Enter}');
    expect(page.host.log).toEqual(['at 321']);
  });

  it('asks for its items once, also when an action takes away what they are about', async () => {
    const rows = signal([{ id: 7, name: 'Budget' }]);
    const seen: number[] = [];
    TestBed.configureTestingModule({
      providers: [provideBsConfig({ contextMenu: { ariaLabel: 'Of the row' } })],
    });
    const service = TestBed.inject(BsContextMenuService);
    const page = await Page.open(Host);
    const remove = (id: number): BsContextMenuItem<number>[] => {
      seen.push(id);
      // There is none after the action.
      const { name } = rows().find((row) => row.id === id)!;
      return [{ label: `Delete ${name}`, action: () => rows.set([]) }];
    };
    service.open({ target: el('#items'), clientX: 20, clientY: 20 }, remove, 7);
    await page.settle();
    expect(el('[role=menu]').ariaLabel).toBe('Of the row');
    itemWith('Delete Budget').click();
    await page.settle();
    expect(rows()).toEqual([]);
    expect(seen).toEqual([7]);
  });

  it('leaves the menu of the browser alone when it has none', async () => {
    const page = await Page.open(Host, (host) => host.items.set(null));
    const event = new MouseEvent('contextmenu', { cancelable: true });
    el('#items').dispatchEvent(event);
    await page.settle();
    expect(event.defaultPrevented).toBe(false);
  });

  it.each(['ltr', 'rtl'] as const)('flips near the corners in %s', async (dir) => {
    document.documentElement.dir = dir;
    const page = await Page.open(Host);
    const isRtl = dir === 'rtl';
    const x = isRtl ? 20 : window.innerWidth - 40;
    await rightClick(page, '#outer', x, 780);
    await Promise.all(
      menu()
        .getAnimations()
        .map(({ finished }) => finished),
    );
    const box = menu().getBoundingClientRect();
    expect(box.bottom).toBeCloseTo(780, 0);
    expect(isRtl ? box.left : box.right).toBeCloseTo(x, 0);
  });

  it.each([
    ['ltr', '{ArrowRight}', '{ArrowLeft}'],
    ['rtl', '{ArrowLeft}', '{ArrowRight}'],
  ])('works with the keyboard in %s', async (dir, into, back) => {
    document.documentElement.dir = dir;
    const page = await Page.open(Host);
    el('#items').focus();
    await rightClick(page, '#items', 600, 300);
    await page.press('{ArrowDown}{ArrowDown}{ArrowDown}');
    expect(focused()).toBe('Move');
    await page.press(into);
    expect(focused()).toBe('Up');
    // The menu grows for a moment when it opens, and the submenu is in place after that.
    await vi.waitFor(() => {
      const [parent, child] = [menu(), menu().querySelector('.menu')!].map((element) =>
        element.getBoundingClientRect(),
      );
      if (dir === 'rtl') expect(child.right).toBeLessThanOrEqual(parent.left + 8);
      else expect(child.left).toBeGreaterThanOrEqual(parent.right - 8);
    });
    await page.press(back);
    expect(focused()).toBe('Move');
    await page.press(into);
    await page.press('{Enter}');
    expect(page.host.log).toEqual(['up Budget']);
    expect(document.activeElement).toBe(el('#items'));
  });

  it('gives focus back on Escape, and closes on a press outside and on scrolling', async () => {
    const page = await Page.open(Host);
    el('#template').focus();
    await rightClick(page, '#items');
    await page.press('{Escape}');
    expect(document.activeElement).toBe(el('#template'));
    await vi.waitFor(() => expect(el('bs-context-menu')).toBeNull());

    await rightClick(page, '#items');
    await page.clickAt(900, 500);
    await vi.waitFor(() => expect(el('bs-context-menu')).toBeNull());

    await rightClick(page, '#items');
    window.scrollTo(0, 100);
    await vi.waitFor(() => expect(el('bs-context-menu')).toBeNull());
    window.scrollTo(0, 0);
  });

  it('leaves nothing behind when the app goes while it is open', async () => {
    const page = await Page.open(Host);
    await rightClick(page, '#items');
    const warn = vi.spyOn(console, 'warn');
    onTestFinished(() => warn.mockRestore());
    TestBed.resetTestingModule();
    document.dispatchEvent(new Event('scroll'));
    expect(warn).not.toHaveBeenCalled();
  });

  it('takes a template, with the data, checks and submenus in submenus', async () => {
    const page = await Page.open(Host);
    await rightClick(page, '#template', 300, 200);
    expect(focused()).toBe('Guests');
    expect(el('#check').role).toBe('menuitemcheckbox');
    expect(el('#sub').role).toBe('menu');
    await page.press('{ArrowDown}{ArrowDown}{ArrowRight}');
    expect(focused()).toBe('Inner');
    await page.press('{ArrowDown}{ArrowRight}');
    expect(focused()).toBe('Deepest');
    await page.press('{Enter}');
    expect(page.host.log).toEqual(['deepest']);
    await vi.waitFor(() => expect(el('bs-context-menu')).toBeNull());
  });

  it('opens when a finger rests, and does not click when it lets go', async () => {
    const page = await Page.open(Host);
    const button = el('#items');
    touch('pointerdown', button);
    await wait(600);
    await page.settle();
    expect(menu().textContent).toContain('Edit');
    touch('pointerup', button);
    button.click();
    expect(page.host.log).toEqual([]);
    expect(document.querySelectorAll('bs-context-menu').length).toBe(1);
  });

  it('does not open when the finger moves or leaves soon', async () => {
    const page = await Page.open(Host);
    touch('pointerdown', el('#items'));
    touch('pointermove', el('#items'), 100, 130);
    await wait(600);
    touch('pointerdown', el('#items'));
    touch('pointerup', el('#items'));
    await wait(600);
    await page.settle();
    expect(el('bs-context-menu')).toBeNull();
  });

  it('is a sheet on a phone', async () => {
    await browser.viewport(400, 700);
    TestBed.configureTestingModule({
      providers: [provideBsConfig({ mobileSheet: { enabled: true } })],
    });
    const page = await Page.open(Host);
    await rightClick(page, '#items');
    expect(menu().classList).toContain('bs-sheet');
    await page.press('{Escape}');
    await vi.waitFor(() => expect(el('bs-context-menu')).toBeNull());
  });

  it('is accessible', async () => {
    const page = await Page.open(Host);
    await rightClick(page, '#items', 300, 200);
    await page.press('{ArrowDown}{ArrowDown}{ArrowDown}{ArrowRight}');
    await expectAccessible();
    await rightClick(page, '#template', 300, 200);
    await page.press('{ArrowDown}{ArrowDown}{ArrowRight}');
    await expectAccessible();
  });
});
