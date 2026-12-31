import { Component, inject, signal, viewChild } from '@angular/core';
import { provideBsConfig } from '@whiteink/ngxb';
import { TestBed } from '@angular/core/testing';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page, parkMouse } from '../../../testing/dom';
import {
  BsDashboard,
  BsDashboardCollision,
  BsDashboardCompact,
  BsDashboardLayout,
  BsDashboardPersistenceAdapter,
  BsDashboardResize,
  BsDashboardWidget,
  BsDashboardWidgetHeader,
  BsDashboardWidgetSettings,
  provideBsDashboardWidgets,
} from './public-api';

/** A widget of the registry. It says which period it was given. */
@Component({ template: `<p>Sales of the {{ widget.config()['period'] ?? 'week' }}</p>` })
class Sales {
  protected readonly widget = inject(BsDashboardWidget);
}
@Component({
  template: `<button id="year" (click)="widget.updateConfig({ period: 'year' })">Year</button>`,
})
class SalesSettings {
  protected readonly widget = inject(BsDashboardWidget);
}

const DEFAULTS: BsDashboardLayout = {
  version: 1,
  items: [
    { id: 'a', x: 0, y: 0, cols: 4, rows: 2, minCols: 2, maxCols: 6, maxRows: 3 },
    { id: 'b', x: 4, y: 0, cols: 4, rows: 2 },
    { id: 'c', x: 8, y: 0, cols: 4, rows: 2, locked: true },
    { id: 'sales', type: 'sales', x: 0, y: 2, cols: 4, rows: 2 },
  ],
};

/** Twelve columns of 70px and gaps of 10px: a step is 80px sideways and 60px down. */
@Component({
  imports: [BsDashboard, BsDashboardWidget, BsDashboardWidgetHeader, BsDashboardWidgetSettings],
  template: `
    <div [dir]="dir()" [style.width.px]="width()">
      <bs-dashboard
        [defaultLayout]="defaults()"
        [(layout)]="layout"
        [(editable)]="editable"
        [dashboardId]="adapter() && 'home'"
        [adapter]="adapter()"
        [autoSave]="autoSave()"
        [autoSaveDebounceMs]="30"
        [collision]="collision()"
        [compact]="compact()"
        [rowHeight]="50"
        [gap]="10"
        [showToolbar]="toolbar()"
        (layoutChange)="changes.push($event)"
        (layoutSaveRequested)="saves.push($event)"
        (widgetResize)="resizes.push($event)"
        (saveError)="errors.push($event)"
      >
        <bs-dashboard-widget widgetId="a" title="Alpha">
          <button id="inner" class="btn-outline theme-secondary" (click)="clicks = clicks + 1">
            {{ text }}
          </button>
        </bs-dashboard-widget>
        <bs-dashboard-widget widgetId="b" title="Beta" maximizable>
          <p>Second</p>
          <ng-template bsDashboardWidgetSettings let-widget>
            <button id="rename" (click)="widget.updateConfig({ title: 'Renamed' })">Rename</button>
          </ng-template>
        </bs-dashboard-widget>
        <bs-dashboard-widget widgetId="c" title="Gamma">
          <bs-dashboard-widget-header><b id="extra">New</b></bs-dashboard-widget-header>
          <p>Third</p>
        </bs-dashboard-widget>
      </bs-dashboard>
    </div>
  `,
})
class Host {
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly width = signal(950);
  readonly defaults = signal(DEFAULTS);
  readonly layout = signal<BsDashboardLayout | undefined>(undefined);
  readonly editable = signal(false);
  readonly toolbar = signal(false);
  readonly autoSave = signal(true);
  readonly compact = signal<BsDashboardCompact>('vertical');
  readonly collision = signal<BsDashboardCollision>('push');
  readonly adapter = signal<BsDashboardPersistenceAdapter | undefined>(undefined);
  readonly dashboard = viewChild.required(BsDashboard);
  readonly text = 'Inside';
  readonly changes: (BsDashboardLayout | undefined)[] = [];
  readonly saves: BsDashboardLayout[] = [];
  readonly resizes: BsDashboardResize[] = [];
  readonly errors: unknown[] = [];
  clicks = 0;
}

const NAMES: Record<string, string> = { a: 'Alpha', b: 'Beta', c: 'Gamma', sales: 'Sales' };
const all = () => [...document.querySelectorAll<HTMLElement>('bs-dashboard-widget')];
const shown = () => all().filter((one) => one.offsetWidth);
const nameOf = (one: HTMLElement) => one.getAttribute('aria-label')!;
const widget = (id: string) => all().find((one) => nameOf(one) === NAMES[id])!;
const button = (name: string) =>
  [...document.querySelectorAll<HTMLElement>('button')].find(
    (one) =>
      // Each widget has a menu, and all but one are closed.
      one.checkVisibility() && (one.getAttribute('aria-label') ?? one.textContent!.trim()) === name,
  )!;
const handle = (id: string) => button(`Move ${NAMES[id]}`);
const corner = (id: string) => widget(id).querySelector<HTMLElement>('.corner')!;
const grid = () => el('.board');
const ghost = () => document.querySelector<HTMLElement>('.ghost');
const status = () => el('[role=status]').textContent;
const alert = () => document.querySelector('[role=alert]')?.textContent?.trim();

/** Nothing glides any more. */
async function still(): Promise<void> {
  const moving = document
    .getAnimations()
    .filter((one) => Number(one.effect?.getComputedTiming().endTime) < 3000);
  await Promise.allSettled(moving.map((one) => one.finished));
}

/** Where it is drawn: `[column, row, columns, rows]`, from where people begin to read. */
function placeOf(target: HTMLElement): number[] {
  const [box, frame] = [target.getBoundingClientRect(), grid().getBoundingClientRect()];
  const start =
    getComputedStyle(target).direction === 'rtl' ? frame.right - box.right : box.left - frame.left;
  return [
    start / 80,
    (box.top - frame.top) / 60,
    (box.width + 10) / 80,
    (box.height + 10) / 60,
  ].map((value) => Math.round(value * 100) / 100);
}

function expectNoOverlap(): void {
  const boxes = shown().map((one) => ({ name: nameOf(one), box: one.getBoundingClientRect() }));
  for (const a of boxes)
    for (const b of boxes) {
      if (a.name >= b.name) continue;
      const isApart =
        a.box.right <= b.box.left + 1 ||
        b.box.right <= a.box.left + 1 ||
        a.box.bottom <= b.box.top + 1 ||
        b.box.bottom <= a.box.top + 1;
      expect(isApart, `${a.name} is on ${b.name}`).toBe(true);
    }
}

function send(type: string, target: Element, x: number, y: number, more: PointerEventInit = {}) {
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      pointerId: 5,
      pointerType: 'mouse',
      clientX: x,
      clientY: y,
      ...more,
    }),
  );
}

/** Presses and pulls. Returns how to let go. */
async function pull(page: Page<Host>, target: HTMLElement, dx: number, dy: number, more = {}) {
  target.scrollIntoView({ block: 'nearest' });
  const { left, top } = target.getBoundingClientRect();
  const [x, y] = [left + 4, top + 4];
  send('pointerdown', target, x, y, more);
  send('pointermove', target, x + dx / 2, y + dy / 2, more);
  send('pointermove', target, x + dx, y + dy, more);
  await page.settle();
  return async (type = 'pointerup') => {
    send(type, target, x + dx, y + dy, more);
    await page.settle();
    await still();
  };
}

async function openWith(setup: (host: Host) => void = () => {}) {
  const page = await Page.open(Host, setup);
  await still();
  return page;
}
const edit = (setup: (host: Host) => void = () => {}) =>
  openWith((host) => {
    host.editable.set(true);
    setup(host);
  });

describe('bs-dashboard', () => {
  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideBsDashboardWidgets({
          sales: { component: Sales, title: 'Sales', settings: SalesSettings },
          note: { component: Sales, title: 'Note', multiple: true, cols: 2, rows: 1 },
        }),
      ],
    });
    await parkMouse();
  });
  afterEach(() => document.documentElement.removeAttribute('data-bs-theme'));

  it('puts widgets where the layout says, in both directions', async () => {
    const page = await openWith();
    for (const dir of ['ltr', 'rtl'] as const) {
      page.host.dir.set(dir);
      await page.settle();
      expect(placeOf(widget('a'))).toEqual([0, 0, 4, 2]);
      expect(placeOf(widget('c'))).toEqual([8, 0, 4, 2]);
      expect(placeOf(widget('sales'))).toEqual([0, 2, 4, 2]);
    }
    expect(widget('sales').textContent).toContain('Sales of the week');
    expect(page.host.changes).toEqual([]);
  });

  it('has nothing to edit with until people want that, and what is in it works', async () => {
    const page = await openWith();
    const names = [...document.querySelectorAll('button')].map(
      (one) => one.getAttribute('aria-label') ?? one.textContent!.trim(),
    );
    expect(names).toEqual(['Inside', 'Settings of Beta', 'Maximize Beta', 'Settings of Sales']);
    expect(document.querySelector('.corner, .ghost, .toolbar')).toBeNull();
    await page.click('#inner');
    expect(page.host.clicks).toBe(1);
    const drop = await pull(page, widget('a').querySelector('.title')!, 320, 0);
    expect(ghost()).toBeNull();
    await drop();
    expect(page.host.changes).toEqual([]);
    page.host.editable.set(true);
    await page.settle();
    await page.click('#inner');
    expect(page.host.clicks).toBe(2);
  });

  for (const dir of ['ltr', 'rtl'] as const) {
    it(`moves a widget with the mouse, and shows where it will be, ${dir}`, async () => {
      const page = await edit((host) => host.dir.set(dir));
      const sign = dir === 'rtl' ? -1 : 1;
      const from = widget('a').getBoundingClientRect();
      const drop = await pull(page, handle('a'), sign * 310, 5);
      const now = widget('a').getBoundingClientRect();
      expect(now.left - from.left).toBeCloseTo(sign * 310, 0);
      expect(now.top - from.top).toBeCloseTo(5, 0);
      expect(placeOf(ghost()!)).toEqual([4, 0, 4, 2]);
      // The one that was there goes out of the way at once.
      await still();
      expect(placeOf(widget('b'))).toEqual([4, 2, 4, 2]);
      expect(page.host.changes).toEqual([]);
      await drop();
      expect(ghost()).toBeNull();
      expect(placeOf(widget('a'))).toEqual([4, 0, 4, 2]);
      expect(page.host.changes.length).toBe(1);
      expect(page.host.layout()!.items[0]).toMatchObject({ id: 'a', x: 4, y: 0 });
      expect(status()).toBe('Alpha: column 5, row 1.');
      expect(document.activeElement).toBe(handle('a'));
      expectNoOverlap();
    });
  }

  it('is moved by its header with the mouse, but not with a finger', async () => {
    const page = await edit();
    const title = () => widget('a').querySelector<HTMLElement>('.title')!;
    const touch = await pull(page, title(), 320, 0, { pointerType: 'touch' });
    expect(ghost()).toBeNull();
    await touch();
    const finger = await pull(page, handle('a'), 320, 0, { pointerType: 'touch' });
    expect(ghost()).not.toBeNull();
    await finger('pointercancel');
    expect(page.host.changes).toEqual([]);
    const drop = await pull(page, title(), 320, 0);
    await drop();
    expect(placeOf(widget('a'))).toEqual([4, 0, 4, 2]);
  });

  it('changes places with another one, and leaves one that is locked', async () => {
    const page = await edit((host) => host.collision.set('swap'));
    await (
      await pull(page, handle('a'), 320, 0)
    )();
    expect(placeOf(widget('a'))).toEqual([4, 0, 4, 2]);
    expect(placeOf(widget('b'))).toEqual([0, 0, 4, 2]);
    expect(handle('c')).toBeUndefined();
    await (
      await pull(page, handle('a'), 320, 0)
    )();
    expect(placeOf(widget('c'))).toEqual([8, 0, 4, 2]);
    expectNoOverlap();
  });

  it('stays where it is put when nothing is moved together', async () => {
    const page = await edit((host) => host.compact.set('none'));
    await (
      await pull(page, handle('sales'), 160, 60)
    )();
    expect(placeOf(widget('sales'))).toEqual([2, 3, 4, 2]);
  });

  for (const dir of ['ltr', 'rtl'] as const) {
    it(`gets another size within its limits, and tells what is in it, ${dir}`, async () => {
      const page = await edit((host) => host.dir.set(dir));
      const sign = dir === 'rtl' ? -1 : 1;
      const widths: number[] = [];
      const observer = new ResizeObserver(([{ contentRect }]) => widths.push(contentRect.width));
      observer.observe(widget('a').querySelector('.body')!);
      await vi.waitFor(() => expect(widths.length).toBe(1));
      const drop = await pull(page, corner('a'), sign * 400, 200);
      // Under the pointer it is as large as it is pulled, and the ghost shows what it will be.
      expect(widget('a').offsetWidth).toBeGreaterThan(600);
      expect(placeOf(ghost()!)).toEqual([0, 0, 6, 3]);
      await vi.waitFor(() => expect(widths.length).toBeGreaterThan(1));
      expect(page.host.resizes.at(-1)).toMatchObject({
        item: { id: 'a', cols: 6, rows: 3 },
        width: 470,
        height: 170,
      });
      await drop();
      observer.disconnect();
      expect(placeOf(widget('a'))).toEqual([0, 0, 6, 3]);
      expect(status()).toBe('Alpha: 6 columns wide, 3 rows tall.');
      expect(page.host.changes.length).toBe(1);
      const told = page.host.resizes.length;
      expect(told).toBeLessThanOrEqual(3);
      await (
        await pull(page, corner('a'), -sign * 900, -900)
      )();
      expect(placeOf(widget('a'))).toEqual([0, 0, 2, 1]);
      expect(page.host.resizes.length).toBeGreaterThan(told);
      expectNoOverlap();
    });

    it(`does all of that with the arrow keys, ${dir}`, async () => {
      const page = await edit((host) => host.dir.set(dir));
      const [onward, back] = dir === 'rtl' ? ['Left', 'Right'] : ['Right', 'Left'];
      handle('sales').focus();
      await page.press(`{Arrow${onward}}`);
      expect(page.host.layout()!.items[3]).toMatchObject({ x: 1, y: 2 });
      expect(status()).toBe('Sales: column 2, row 3.');
      await page.press(`{Arrow${back}}{Arrow${back}}`);
      expect(status()).toBe('Sales cannot go further.');
      await page.press(`{Shift>}{Arrow${onward}}{ArrowDown}{/Shift}`);
      expect(status()).toBe('Sales: 5 columns wide, 3 rows tall.');
      expect(page.host.resizes.at(-1)).toMatchObject({ width: 390, height: 170 });
      await page.press('{ArrowUp}');
      await still();
      expect(placeOf(widget('sales'))).toEqual([0, 0, 5, 3]);
      expect(document.activeElement).toBe(handle('sales'));
      expect(el(`#${handle('sales').getAttribute('aria-describedby')}`).textContent).toContain(
        'arrow keys',
      );
      expectNoOverlap();
    });
  }

  it('can be moved without dragging', async () => {
    const page = await edit();
    await page.click(button('Actions for Alpha'));
    await page.click(button('Move or resize'));
    expect(document.activeElement).toBe(button('Up'));
    await page.click(button('Wider'));
    expect(page.host.layout()!.items[0]).toMatchObject({ cols: 5 });
    await page.click(button('Down'));
    expect(page.host.layout()!.items[0].y).toBeGreaterThan(0);
    await page.press('{Escape}');
    expect(document.querySelector('.pad')).toBeNull();
    expect(document.activeElement).toBe(handle('a'));
  });

  it('lets go when people press Escape, or something else changes', async () => {
    const page = await edit();
    let drop = await pull(page, handle('a'), 320, 0);
    await page.press('{Escape}');
    expect(ghost()).toBeNull();
    expect(status()).toBe('Alpha is back where it was.');
    await drop();
    expect(page.host.changes).toEqual([]);

    drop = await pull(page, handle('a'), 320, 0);
    const other = { version: 1, items: DEFAULTS.items.map((it) => ({ ...it, y: it.y + 0 })) };
    page.host.layout.set(other);
    await page.settle();
    expect(ghost()).toBeNull();
    await drop();
    expect(page.host.layout()).toBe(other);

    drop = await pull(page, handle('a'), 320, 0);
    page.host.editable.set(false);
    await page.settle();
    expect(ghost()).toBeNull();
    await drop();
    expect(page.host.layout()).toBe(other);
    expect(page.host.changes).toEqual([]);
    expect(page.host.saves).toEqual([]);
  });

  it('stands in one column where there is no room, and has an order of its own', async () => {
    const page = await edit((host) => host.width.set(360));
    const tops = () =>
      shown()
        .sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)
        .map(nameOf);
    expect(tops()).toEqual(['Alpha', 'Beta', 'Gamma', 'Sales']);
    expect(el('bs-dashboard').scrollWidth).toBeLessThanOrEqual(360);
    for (const one of shown()) expect(one.offsetWidth).toBe(360);
    expect(handle('b')).toBeUndefined();
    expect(corner('b')).toBeNull();
    await page.click(button('Move Beta: Up'));
    expect(status()).toBe('Beta: place 1 of 4.');
    expect(document.activeElement).toBe(button('Move Beta: Up'));
    expect(tops()).toEqual(['Beta', 'Alpha', 'Gamma', 'Sales']);
    const { items, breakpoints } = page.host.layout()!;
    expect(items).toEqual(DEFAULTS.items);
    expect(Object.keys(breakpoints!)).toEqual(['xs']);
    page.host.width.set(950);
    await vi.waitFor(() => expect(widget('b').offsetWidth).toBe(310));
    expect(placeOf(widget('b'))).toEqual([4, 0, 4, 2]);
  });

  it('is read in the order that people see', async () => {
    const page = await edit();
    await (
      await pull(page, handle('sales'), 0, -120)
    )();
    page.host.editable.set(false);
    await page.settle();
    expect(shown().map(nameOf)).toEqual(['Sales', 'Beta', 'Gamma', 'Alpha']);
  });

  it('removes and collapses widgets, and brings them back', async () => {
    const page = await edit((host) => host.toolbar.set(true));
    await page.click(button('Actions for Sales'));
    await page.click(button('Collapse'));
    await still();
    // Safari begins to glide only later.
    await expect.poll(() => placeOf(widget('sales'))).toEqual([0, 2, 4, 1]);
    expect(widget('sales').querySelector<HTMLElement>('.body')!.offsetHeight).toBe(0);
    await page.click(button('Actions for Alpha'));
    await page.click(button('Remove'));
    expect(status()).toBe('Alpha is gone from the dashboard.');
    expect(document.activeElement).toBe(grid());
    expect(shown().map(nameOf)).not.toContain('Alpha');

    await page.click(button('Add widget'));
    const drawer = el('dialog[open]');
    expect(drawer.getAttribute('aria-labelledby')).toBeTruthy();
    await expectAccessible();
    await page.click(button('Alpha'));
    await page.click(button('Note'));
    await page.click(button('Note'));
    expect(shown().map(nameOf).sort()).toEqual(
      ['Alpha', 'Beta', 'Gamma', 'Note', 'Note', 'Sales'].sort(),
    );
    expect(drawer.contains(document.activeElement)).toBe(true);
    await page.press('{Escape}');
    await still();
    expectNoOverlap();
  });

  it('goes back with the keys, asks before a reset, and forgets the steps when done', async () => {
    const page = await edit((host) => host.toolbar.set(true));
    await (
      await pull(page, handle('a'), 320, 0)
    )();
    await page.press('{Control>}z{/Control}');
    expect(page.host.layout()!.items[0]).toMatchObject({ x: 0, y: 0 });
    await page.press('{Control>}{Shift>}z{/Shift}{/Control}');
    expect(page.host.layout()!.items[0]).toMatchObject({ x: 4, y: 0 });
    await page.click(button('Undo'));
    // It keeps the focus, though there is nothing left for it to do.
    expect(document.activeElement).toBe(button('Undo'));
    expect(button('Undo').getAttribute('aria-disabled')).toBe('true');
    await page.click(button('Redo'));

    await page.click(button('Reset'));
    expect(page.host.layout()!.items[0].x).toBe(4);
    const confirm = [...el('dialog[open]').querySelectorAll('button')].find(
      (one) => one.textContent!.trim() === 'Reset',
    )!;
    await page.click(confirm);
    await vi.waitFor(() => expect(page.host.layout()).toEqual(DEFAULTS));
    await page.click(button('Done'));
    expect(page.host.editable()).toBe(false);
    expect(document.activeElement).toBe(button('Customize'));
    await page.click(button('Customize'));
    expect(button('Undo').getAttribute('aria-disabled')).toBe('true');
  });

  it('changes the settings of a widget in a drawer, as one step', async () => {
    const page = await edit((host) => host.toolbar.set(true));
    await page.click(button('Actions for Sales'));
    await page.click(button('Settings'));
    await page.click('#year');
    expect(widget('sales').textContent).toContain('Sales of the year');
    await page.press('{Escape}');
    await page.click(button('Undo'));
    expect(widget('sales').textContent).toContain('Sales of the week');
    page.host.editable.set(false);
    await page.settle();
    await page.click(button('Settings of Beta'));
    await page.click('#rename');
    await page.press('{Escape}');
    expect(all().map(nameOf)).toContain('Renamed');
    await vi.waitFor(() =>
      expect(page.host.saves.at(-1)?.items[1].config).toEqual({ title: 'Renamed' }),
    );
  });

  it('can be scrolled with the keyboard where nothing in it takes the focus', async () => {
    const page = await openWith();
    const body = (id: string) => widget(id).querySelector<HTMLElement>('.body')!;
    expect(body('c').hasAttribute('tabindex')).toBe(false);
    const text = document.createElement('p');
    text.style.blockSize = '500px';
    body('c').append(text);
    await vi.waitFor(() => expect(body('c').tabIndex).toBe(0));
    expect(body('c').role).toBe('region');
    expect(body('c').ariaLabel).toBeTruthy();
    await expectAccessible();
    text.remove();
    await vi.waitFor(() => expect(body('c').hasAttribute('tabindex')).toBe(false));
    // A button in it is enough.
    body('a').append(text);
    await page.settle();
    await new Promise(requestAnimationFrame);
    expect(body('a').hasAttribute('tabindex')).toBe(false);
  });

  it('fills the window with a widget', async () => {
    const page = await openWith();
    await page.click(button('Maximize Beta'));
    expect(widget('b').offsetWidth).toBeGreaterThanOrEqual(document.documentElement.clientWidth);
    expect(widget('a').closest('[inert]') ?? widget('a').matches('[inert]')).toBeTruthy();
    await page.press('{Escape}');
    await still();
    expect(placeOf(widget('b'))).toEqual([4, 0, 4, 2]);
    expect(document.querySelector('[inert]')).toBeNull();
  });

  it('loads and saves, and says how it goes', async () => {
    let give: (layout: BsDashboardLayout | null) => void = () => {};
    const save = vi.fn<(id: string, layout: BsDashboardLayout) => Promise<void>>(async () => {});
    const page = await openWith((host) => {
      host.toolbar.set(true);
      host.adapter.set({ load: () => new Promise((resolve) => (give = resolve)), save });
    });
    expect(grid().getAttribute('aria-busy')).toBe('true');
    expect(document.querySelectorAll('bs-skeleton').length).toBe(4);
    expect(shown()).toEqual([]);
    expect(button('Customize').getAttribute('aria-disabled')).toBe('true');
    // Saved before there was one of sales.
    give({ version: 1, items: [{ id: 'a', x: 4, y: 0, cols: 4, rows: 2 }] });
    await vi.waitFor(() => expect(shown().length).toBe(4));
    await still();
    expect(grid().getAttribute('aria-busy')).toBe('false');
    expect(placeOf(widget('a'))).toEqual([4, 0, 4, 2]);
    expectNoOverlap();
    expect(save).not.toHaveBeenCalled();
    await page.click(button('Customize'));
    handle('a').focus();
    await page.press('{ArrowLeft}{ArrowLeft}');
    await vi.waitFor(() => expect(el('.state').textContent!.trim()).toBe('Saved'));
    expect(save).toHaveBeenCalledOnce();
    expect(save.mock.calls[0][0]).toBe('home');
  });

  it('tells when it could not save, and tries again', async () => {
    let isBroken = true;
    const save = vi.fn(async () => {
      if (isBroken) throw new Error('offline');
    });
    const page = await edit((host) => {
      host.toolbar.set(true);
      host.adapter.set({ load: async () => null, save });
    });
    await vi.waitFor(() => expect(handle('a')).toBeDefined());
    handle('a').focus();
    await page.press('{ArrowDown}{ArrowDown}');
    await vi.waitFor(() => expect(alert()).toBe('Not saved.'));
    expect(page.host.errors.length).toBe(1);
    await expectAccessible();
    isBroken = false;
    await page.click(button('Try again'));
    await vi.waitFor(() => expect(el('.state').textContent!.trim()).toBe('Saved'));
    expect(save).toHaveBeenCalledTimes(2);
  });

  it('does not let people edit when their layout could not be loaded', async () => {
    let isBroken = true;
    const page = await openWith((host) => {
      host.toolbar.set(true);
      host.adapter.set({
        load: async () => {
          if (isBroken) throw new Error('offline');
          return { version: 1, items: [{ ...DEFAULTS.items[0], x: 4 }] };
        },
        save: async () => {},
      });
    });
    await vi.waitFor(() => expect(alert()).toContain('could not be loaded'));
    expect(shown().length).toBe(4);
    button('Customize').click();
    await page.settle();
    expect(page.host.editable()).toBe(false);
    isBroken = false;
    await page.click(button('Try again'));
    await vi.waitFor(() => expect(alert()).toBeUndefined());
    await still();
    expect(placeOf(widget('a'))).toEqual([4, 0, 4, 2]);
  });

  it('saves what is still waiting when it goes away', async () => {
    const page = await edit();
    handle('a').focus();
    await page.press('{ArrowDown}{ArrowDown}');
    page.host.saves.length = 0;
    const { dashboard, saves } = page.host;
    expect(dashboard().service.resizeWidget('sales', 6, 2)).toBe(true);
    page.fixture.destroy();
    expect(saves.length).toBe(1);
  });

  it('only saves when people are done without autoSave', async () => {
    const page = await edit((host) => {
      host.toolbar.set(true);
      host.autoSave.set(false);
    });
    handle('sales').focus();
    await page.press('{ArrowUp}{ArrowRight}');
    await new Promise((resolve) => setTimeout(resolve, 80));
    expect(page.host.saves).toEqual([]);
    await page.click(button('Done'));
    expect(page.host.saves.length).toBe(1);
    // Nothing is new after that.
    await page.click(button('Customize'));
    await page.click(button('Done'));
    expect(page.host.saves.length).toBe(1);
  });

  it('takes other texts', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideBsConfig({ dashboard: { labels: { customize: 'Anpassen', done: 'Fertig' } } }),
      ],
    });
    const page = await openWith((host) => host.toolbar.set(true));
    await page.click(button('Anpassen'));
    expect(button('Fertig')).toBeDefined();
  });

  for (const dir of ['ltr', 'rtl'] as const)
    it(`has no accessibility problems, ${dir}`, async () => {
      const page = await openWith((host) => {
        host.dir.set(dir);
        host.toolbar.set(true);
      });
      for (const theme of ['light', 'dark']) {
        document.documentElement.setAttribute('data-bs-theme', theme);
        for (const editable of [false, true]) {
          page.host.editable.set(editable);
          await page.settle();
          await expectAccessible();
        }
      }
    });

  it('gives a dashboard inside of a widget a layout of its own', async () => {
    const page = await Page.open(Nested);
    const [outer, inner] = [page.host.outer().service, page.host.inner().service];
    expect(inner).not.toBe(outer);
    expect(outer.items().map(({ id }) => id)).toEqual(['box']);
    expect(inner.items().map(({ id }) => id)).toEqual(['leaf']);
  });
});

@Component({
  imports: [BsDashboard, BsDashboardWidget],
  template: `
    <bs-dashboard #outer [defaultLayout]="outerLayout" [rowHeight]="200">
      <bs-dashboard-widget widgetId="box" title="Box">
        <bs-dashboard #inner [defaultLayout]="innerLayout" rowHeight="auto">
          <bs-dashboard-widget widgetId="leaf" title="Leaf" />
        </bs-dashboard>
      </bs-dashboard-widget>
    </bs-dashboard>
  `,
})
class Nested {
  readonly outer = viewChild.required<BsDashboard>('outer');
  readonly inner = viewChild.required<BsDashboard>('inner');
  readonly outerLayout = { version: 1, items: [{ id: 'box', x: 0, y: 0, cols: 12, rows: 2 }] };
  readonly innerLayout = { version: 1, items: [{ id: 'leaf', x: 0, y: 0, cols: 6, rows: 1 }] };
}
