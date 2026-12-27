import { Component, signal } from '@angular/core';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import { BsSortable, BsSortableHandle, BsSortableItem, BsSortableMove } from './public-api';

interface Club {
  id: number;
  name: string;
}
const CLUBS: Club[] = ['Chess', 'Choir', 'Drama', 'Judo'].map((name, id) => ({ id, name }));

@Component({
  imports: [BsSortable, BsSortableHandle, BsSortableItem],
  template: `
    <div [dir]="dir()" id="box" [style.max-block-size.px]="height()" style="overflow: auto">
      <ul
        class="list-unstyled"
        [style.display]="orientation() === 'horizontal' ? 'flex' : 'grid'"
        style="gap: 4px"
        [(bsSortable)]="clubs"
        [itemLabel]="nameOf"
        [orientation]="orientation()"
        [disabled]="disabled()"
        (moved)="moves.push($event)"
      >
        @for (club of clubs(); track club.id) {
          <li [bsSortableItem]="club" style="block-size: 36px; inline-size: 100px">
            <button bsSortableHandle class="btn-text btn-sm">⠿</button> {{ club.name }}
          </li>
        }
      </ul>
    </div>
    <button id="after" class="btn-outline">After</button>
  `,
})
class Host {
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly orientation = signal<'vertical' | 'horizontal'>('vertical');
  readonly disabled = signal(false);
  readonly height = signal<number | null>(null);
  readonly clubs = signal<readonly Club[]>(CLUBS);
  readonly moves: BsSortableMove<Club>[] = [];
  readonly nameOf = ({ name }: Club) => name;
}

const handle = (name: string) => el<HTMLButtonElement>(`button[aria-label="Move ${name}"]`);
const item = (name: string) => handle(name).closest('li')!;
const status = () => el('[role=status]').textContent;
const shown = () =>
  [...document.querySelectorAll('li')].map((one) => one.textContent!.replace('⠿', '').trim());

function send(type: string, target: Element, x: number, y: number) {
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      pointerId: 3,
      clientX: x,
      clientY: y,
    }),
  );
}

/** Presses a handle and pulls it. Returns how to let go. */
async function pull(page: Page<Host>, name: string, dx: number, dy: number) {
  const target = handle(name);
  const { left, top } = target.getBoundingClientRect();
  send('pointerdown', target, left + 5, top + 5);
  send('pointermove', target, left + 5 + dx / 2, top + 5 + dy / 2);
  send('pointermove', target, left + 5 + dx, top + 5 + dy);
  await page.settle();
  return async (type = 'pointerup') => {
    send(type, target, left + 5 + dx, top + 5 + dy);
    await page.settle();
  };
}

describe('bsSortable', () => {
  afterEach(() => document.documentElement.removeAttribute('data-bs-theme'));

  it('moves an item with the keyboard, and tells of it once', async () => {
    const page = await Page.open(Host);
    handle('Chess').focus();
    await page.press('{ArrowDown}');
    expect(shown()).toEqual(['Chess', 'Choir', 'Drama', 'Judo']);
    await page.press(' ');
    expect(handle('Chess').getAttribute('aria-pressed')).toBe('true');
    expect(status()).toBe('Chess picked up. Place 1 of 4.');
    await page.press('{ArrowUp}{ArrowDown}');
    expect(status()).toBe('Chess, place 2 of 4.');
    expect(document.activeElement).toBe(handle('Chess'));
    await page.press('{End}');
    expect(shown()).toEqual(['Choir', 'Drama', 'Judo', 'Chess']);
    expect(document.activeElement).toBe(handle('Chess'));
    expect(page.host.moves).toEqual([]);
    await page.press('{Enter}');
    expect(status()).toBe('Chess dropped at place 4 of 4.');
    expect(page.host.moves).toMatchObject([{ item: CLUBS[0], from: 0, to: 3 }]);
    expect(handle('Chess').getAttribute('aria-pressed')).toBe('false');
    expect(page.host.clubs().map(({ id }) => id)).toEqual([1, 2, 3, 0]);
  });

  it('puts it back with Escape, and drops it when the focus goes away', async () => {
    const page = await Page.open(Host);
    handle('Drama').focus();
    await page.press(' {Home}{Escape}');
    expect(shown()).toEqual(['Chess', 'Choir', 'Drama', 'Judo']);
    expect(status()).toBe('Drama is back at place 3 of 4.');
    expect(document.activeElement).toBe(handle('Drama'));
    expect(page.host.moves).toEqual([]);
    await page.press(' {ArrowUp}');
    el('#after').focus();
    await page.settle();
    expect(shown()).toEqual(['Chess', 'Drama', 'Choir', 'Judo']);
    expect(page.host.moves).toMatchObject([{ from: 2, to: 1 }]);
    expect(document.activeElement).toBe(el('#after'));
  });

  it('goes the way the arrows point, also from right to left', async () => {
    const page = await Page.open(Host, (host) => {
      host.dir.set('rtl');
      host.orientation.set('horizontal');
    });
    handle('Chess').focus();
    await page.press(' {ArrowLeft}');
    expect(shown()).toEqual(['Choir', 'Chess', 'Drama', 'Judo']);
    await page.press('{ArrowRight} ');
    expect(shown()).toEqual(['Chess', 'Choir', 'Drama', 'Judo']);
    expect(page.host.moves).toEqual([]);
    const drop = await pull(page, 'Chess', -215, 0);
    await drop();
    expect(shown()).toEqual(['Choir', 'Drama', 'Chess', 'Judo']);
  });

  it('follows the pointer, makes room, and writes the order once', async () => {
    const page = await Page.open(Host);
    const { top } = item('Chess').getBoundingClientRect();
    const places = ['Choir', 'Drama', 'Judo'].map((name) => item(name).getBoundingClientRect().top);
    const drop = await pull(page, 'Chess', 0, 82);
    expect(item('Chess').getBoundingClientRect().top).toBeCloseTo(top + 82, 0);
    expect(item('Chess').matches('.bs-sortable-active')).toBe(true);
    await vi.waitFor(() => {
      const now = ['Choir', 'Drama', 'Judo'].map((name) => item(name).getBoundingClientRect().top);
      expect(now.map((one, index) => Math.round(one - places[index]))).toEqual([-40, -40, 0]);
    });
    expect(shown()).toEqual(['Chess', 'Choir', 'Drama', 'Judo']);
    await drop();
    expect(shown()).toEqual(['Choir', 'Drama', 'Chess', 'Judo']);
    expect(page.host.moves).toMatchObject([{ from: 0, to: 2 }]);
    for (const one of document.querySelectorAll('li')) expect(one.style.transform).toBe('');
    // The click that a browser sends after it picks nothing up.
    handle('Chess').click();
    await page.settle();
    expect(handle('Chess').getAttribute('aria-pressed')).toBe('false');

    const up = await pull(page, 'Judo', 0, -200);
    await up();
    expect(shown()).toEqual(['Judo', 'Choir', 'Drama', 'Chess']);
  });

  it('can go away while someone pulls an item', async () => {
    const page = await Page.open(Host);
    await pull(page, 'Chess', 0, 82);
    expect(() => page.fixture.destroy()).not.toThrow();
    expect(page.host.moves).toEqual([]);
  });

  it('gives up with Escape, or when the browser takes the pointer', async () => {
    const page = await Page.open(Host);
    const drop = await pull(page, 'Chess', 0, 82);
    await drop('pointercancel');
    expect(shown()).toEqual(['Chess', 'Choir', 'Drama', 'Judo']);
    await pull(page, 'Chess', 0, 82);
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await page.settle();
    expect(status()).toBe('Chess is back at place 1 of 4.');
    expect(item('Chess').style.transform).toBe('');
    expect(item('Chess').matches('.bs-sortable-active')).toBe(false);
    expect(page.host.moves).toEqual([]);
  });

  it('moves with two clicks, without pulling', async () => {
    const page = await Page.open(Host);
    await page.click(handle('Judo'));
    expect(status()).toBe('Judo picked up. Place 4 of 4.');
    await page.click(handle('Choir'));
    expect(shown()).toEqual(['Chess', 'Judo', 'Choir', 'Drama']);
    expect(page.host.moves).toMatchObject([{ from: 3, to: 1 }]);
    expect(handle('Judo').getAttribute('aria-pressed')).toBe('false');
    expect(handle('Choir').getAttribute('aria-pressed')).toBe('false');
  });

  it('scrolls what it is in while the pointer is at the end', async () => {
    const page = await Page.open(Host, (host) => {
      host.height.set(120);
      host.clubs.set(Array.from({ length: 12 }, (_, id) => ({ id, name: `Club ${id}` })));
    });
    const drop = await pull(page, 'Club 0', 0, 110);
    await vi.waitFor(() => {
      const box = el('#box');
      expect(box.scrollTop + box.clientHeight).toBeGreaterThanOrEqual(box.scrollHeight - 1);
    }, 10_000);
    await drop();
    expect(shown().indexOf('Club 0')).toBeGreaterThan(8);
  });

  it('takes a move back, also after others', async () => {
    const page = await Page.open(Host);
    handle('Chess').focus();
    // One at a time: the browser sends no click if the handle moves while Space is down.
    for (const key of [' ', '{ArrowDown}', '{ArrowDown}', ' ']) await page.press(key);
    page.host.clubs.update((all) => all.filter(({ name }) => name !== 'Choir'));
    await page.settle();
    page.host.moves[0].revert();
    await page.settle();
    expect(shown()).toEqual(['Chess', 'Drama', 'Judo']);
  });

  it('cannot be sorted while it is disabled', async () => {
    const page = await Page.open(Host, (host) => host.disabled.set(true));
    expect(handle('Chess').disabled).toBe(true);
    const drop = await pull(page, 'Chess', 0, 82);
    await drop();
    expect(shown()).toEqual(['Chess', 'Choir', 'Drama', 'Judo']);
  });

  for (const theme of ['light', 'dark']) {
    it(`is accessible in ${theme}`, async () => {
      document.documentElement.setAttribute('data-bs-theme', theme);
      const page = await Page.open(Host);
      await expectAccessible();
      const id = handle('Chess').getAttribute('aria-describedby')!;
      expect(document.getElementById(id)!.textContent).toContain('arrow keys');
      handle('Chess').focus();
      await page.press(' ');
      await expectAccessible();
      expect(getComputedStyle(item('Chess')).outlineStyle).toBe('solid');
    });
  }
});
