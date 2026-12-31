import { Component, signal } from '@angular/core';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import {
  BsSortable,
  BsSortableHandle,
  BsSortableItem,
  BsSortableMove,
  BsSortableTransfer,
} from './public-api';

@Component({
  imports: [BsSortable, BsSortableHandle, BsSortableItem],
  template: `
    <div [dir]="dir()">
      <div
        id="board"
        style="display: flex; gap: 20px"
        orientation="horizontal"
        [(bsSortable)]="columns"
      >
        @for (column of columns(); track column) {
          <section [bsSortableItem]="column" style="inline-size: 160px">
            <button bsSortableHandle class="btn-text btn-sm">⠿</button>
            <ul
              class="list-unstyled"
              style="display: grid; gap: 4px; align-content: start; min-block-size: 40px; overflow: hidden"
              [id]="column"
              [group]="linked() ? 'cards' : undefined"
              [listId]="column"
              [listLabel]="'list ' + column"
              [disabled]="disabled() === column"
              [canReceive]="accepts"
              [bsSortable]="cards()[column]"
              (bsSortableChange)="set(column, $event)"
              (moved)="moves.push($event)"
              (transferred)="transfers.push($event); from.push(column)"
            >
              @for (card of cards()[column]; track card) {
                <li [bsSortableItem]="card" style="block-size: 36px">
                  <button bsSortableHandle class="btn-text btn-sm">⠿</button> {{ card }}
                </li>
              }
            </ul>
          </section>
        }
      </div>
    </div>
    <button id="after" class="btn-outline">After</button>
  `,
})
class Host {
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly linked = signal(true);
  readonly disabled = signal('');
  readonly columns = signal<readonly string[]>(['a', 'b', 'c']);
  readonly cards = signal<Record<string, readonly string[]>>({
    a: ['One', 'Two', 'Three'],
    b: ['Four'],
    c: [],
  });
  readonly refused = signal<readonly string[]>([]);
  readonly accepts = (card: string, from: unknown) => !this.refused().includes(`${card} ${from}`);
  readonly moves: BsSortableMove<string>[] = [];
  readonly transfers: BsSortableTransfer<string>[] = [];
  readonly from: string[] = [];
  set(column: string, cards: readonly string[]): void {
    this.cards.update((all) => ({ ...all, [column]: cards }));
  }
}

const handle = (name: string) => el<HTMLButtonElement>(`button[aria-label="Move ${name}"]`);
/** What was said last. Each list has a place of its own for it. */
let said = '';
const status = () => said;
const shown = () =>
  Object.fromEntries(
    [...document.querySelectorAll('#board ul')].map((list) => [
      list.id,
      [...list.children]
        .filter((one) => !one.ariaHidden)
        .map((one) => one.textContent!.replace('⠿', '').trim())
        .join(' '),
    ]),
  );
const centre = (one: Element) => {
  const { left, top, width, height } = one.getBoundingClientRect();
  return [left + width / 2, top + height / 2];
};

function send(type: string, target: Element, [x, y]: number[]) {
  const init = { bubbles: true, cancelable: true, pointerId: 3, clientX: x, clientY: y };
  target.dispatchEvent(new PointerEvent(type, init));
}

/** Presses a handle and pulls it to a place in the window. */
async function pull(page: Page<Host>, name: string, ...way: number[][]) {
  const target = handle(name);
  send('pointerdown', target, centre(target));
  for (const point of way) {
    send('pointermove', target, point);
    await page.settle();
  }
  return async (type = 'pointerup') => {
    send(type, target, way.at(-1)!);
    await page.settle();
  };
}

describe('sortable lists with a group', () => {
  const observer = new MutationObserver((changes) => {
    for (const { target } of changes) {
      if ((target as Element).role === 'status') said = target.textContent!;
    }
  });
  beforeEach(() => {
    said = '';
    observer.observe(document.body, { childList: true, subtree: true });
  });
  afterEach(() => observer.disconnect());

  it('take an item with the keyboard to the next list and place', async () => {
    const page = await Page.open(Host);
    handle('Two').focus();
    for (const key of [' ', '{ArrowRight}']) await page.press(key);
    expect(shown()).toEqual({ a: 'One Three', b: 'Four Two', c: '' });
    expect(status()).toBe('Two, now in list b, place 2 of 2.');
    expect(document.activeElement).toBe(handle('Two'));
    expect(handle('Two').getAttribute('aria-pressed')).toBe('true');
    for (const key of ['{ArrowUp}', '{ArrowRight}', '{ArrowRight}']) await page.press(key);
    expect(shown()).toEqual({ a: 'One Three', b: 'Four', c: 'Two' });
    expect(page.host.transfers).toEqual([]);
    await page.press(' ');
    expect(status()).toBe('Two dropped at place 1 of 1.');
    expect(page.host.transfers).toMatchObject([
      { item: 'Two', from: 1, to: 0, fromList: 'a', toList: 'c' },
    ]);
    expect(page.host.from).toEqual(['c']);
    expect(page.host.moves).toEqual([]);

    page.host.transfers[0].revert();
    await page.settle();
    expect(shown()).toEqual({ a: 'One Two Three', b: 'Four', c: '' });
  });

  it('put an item back into its first list with Escape', async () => {
    const page = await Page.open(Host);
    handle('Two').focus();
    for (const key of [' ', '{ArrowRight}', '{ArrowRight}', '{Escape}']) await page.press(key);
    expect(shown()).toEqual({ a: 'One Two Three', b: 'Four', c: '' });
    expect(status()).toBe('Two is back at place 2 of 3.');
    expect(document.activeElement).toBe(handle('Two'));
    expect(handle('Two').getAttribute('aria-pressed')).toBe('false');
    expect(page.host.transfers).toEqual([]);
    // Back by hand is no move either.
    for (const key of [' ', '{ArrowRight}', '{ArrowLeft}', ' ']) await page.press(key);
    expect(page.host.transfers).toEqual([]);
    expect(page.host.moves).toEqual([]);
  });

  it('drop it where it is when the focus goes away', async () => {
    const page = await Page.open(Host);
    handle('One').focus();
    for (const key of [' ', '{ArrowRight}']) await page.press(key);
    el('#after').focus();
    await page.settle();
    expect(shown()).toEqual({ a: 'Two Three', b: 'One Four', c: '' });
    expect(page.host.transfers).toMatchObject([{ fromList: 'a', toList: 'b', to: 0 }]);
  });

  it('go the way the arrows point from right to left', async () => {
    const page = await Page.open(Host, (host) => host.dir.set('rtl'));
    handle('One').focus();
    for (const key of [' ', '{ArrowLeft}', ' ']) await page.press(key);
    expect(shown()).toEqual({ a: 'Two Three', b: 'One Four', c: '' });
  });

  it('are passed over when they refuse the item or are off', async () => {
    const page = await Page.open(Host, (host) => host.refused.set(['Two a']));
    handle('Two').focus();
    for (const key of [' ', '{ArrowRight}']) await page.press(key);
    expect(shown()).toEqual({ a: 'One Two Three', b: 'Four', c: '' });
    expect(status()).toBe('Two, place 2 of 3.');
    await page.press('{Escape}');
    page.host.disabled.set('b');
    page.host.refused.set([]);
    await page.settle();
    handle('Two').focus();
    for (const key of [' ', '{ArrowRight}', ' ']) await page.press(key);
    expect(shown()).toEqual({ a: 'One Three', b: 'Four', c: 'Two' });
  });

  it('take an item with two clicks, also an empty list', async () => {
    const page = await Page.open(Host);
    await page.click(handle('One'));
    await page.click(handle('Four'));
    expect(shown()).toEqual({ a: 'Two Three', b: 'One Four', c: '' });
    expect(handle('Four').getAttribute('aria-pressed')).toBe('false');
    await page.click(handle('One'));
    await page.click('#c');
    expect(shown()).toEqual({ a: 'Two Three', b: 'Four', c: 'One' });
    expect(page.host.transfers).toHaveLength(2);
    await page.click('#c');
    expect(page.host.transfers).toHaveLength(2);
  });

  it.each(['ltr', 'rtl'] as const)('follow the pointer and show the gap in %s', async (dir) => {
    const page = await Page.open(Host, (host) => host.dir.set(dir));
    const before = shown();
    const size = handle('One').closest('li')!.getBoundingClientRect();
    const [x, y] = centre(handle('Four').closest('li')!);
    const drop = await pull(page, 'One', [x, y], [x, y + 30]);
    const moving = handle('One').closest('li')!;
    const [midX] = centre(handle('One'));
    expect(midX).toBeCloseTo(x, 0);
    expect(moving.getBoundingClientRect().width).toBeCloseTo(size.width, 0);
    expect(getComputedStyle(moving).position).toBe('fixed');
    const gap = el('#b .bs-sortable-gap');
    expect(gap.getBoundingClientRect().height).toBeCloseTo(size.height, 0);
    expect(gap.previousElementSibling!.textContent).toContain('Four');
    expect(el('#b').matches('.bs-sortable-over')).toBe(true);
    // Nothing is written before it is dropped.
    expect(page.host.cards()['b']).toEqual(['Four']);
    await drop();
    expect(shown()).toEqual({ ...before, a: 'Two Three', b: 'Four One' });
    expect(document.querySelector('.bs-sortable-gap, .bs-sortable-over')).toBeNull();
    expect(handle('One').closest('li')!.style.position).toBe('');
    expect(page.host.transfers).toMatchObject([{ from: 0, to: 1, fromList: 'a', toList: 'b' }]);
  });

  it('take a pulled item into an empty list, and below a short one', async () => {
    const page = await Page.open(Host);
    await (
      await pull(page, 'Three', centre(el('#c')))
    )();
    expect(shown()).toEqual({ a: 'One Two', b: 'Four', c: 'Three' });
    const [x, y] = centre(el('#b'));
    await (
      await pull(page, 'Three', [x, y + 200])
    )();
    expect(shown()).toEqual({ a: 'One Two', b: 'Four Three', c: '' });
  });

  it('sort their own items with the pointer, too', async () => {
    const page = await Page.open(Host);
    const [x, y] = centre(handle('Three').closest('li')!);
    await (
      await pull(page, 'One', [x, y + 10])
    )();
    expect(shown()).toEqual({ a: 'Two Three One', b: 'Four', c: '' });
    expect(page.host.moves).toMatchObject([{ from: 0, to: 2 }]);
    expect(page.host.transfers).toEqual([]);
  });

  it('open no gap for what they refuse, and send it back', async () => {
    const page = await Page.open(Host, (host) => host.refused.set(['One a']));
    const drop = await pull(page, 'One', centre(el('#b')));
    expect(el('#b').matches('.bs-sortable-refused')).toBe(true);
    expect(el('.bs-sortable-gap').parentElement).toBe(el('#a'));
    await drop();
    expect(shown()).toEqual({ a: 'One Two Three', b: 'Four', c: '' });
    expect(status()).toBe('One is back at place 1 of 3.');
    expect(document.querySelector('.bs-sortable-refused')).toBeNull();
  });

  it('give up with Escape or when the page goes', async () => {
    const page = await Page.open(Host);
    await pull(page, 'One', centre(el('#c')));
    document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await page.settle();
    expect(shown()).toEqual({ a: 'One Two Three', b: 'Four', c: '' });
    expect(document.querySelector('.bs-sortable-gap')).toBeNull();
    await pull(page, 'One', centre(el('#c')));
    expect(() => page.fixture.destroy()).not.toThrow();
    expect(page.host.transfers).toEqual([]);
  });

  it('do not mind the list around them', async () => {
    const page = await Page.open(Host);
    handle('a').focus();
    for (const key of [' ', '{ArrowRight}', ' ']) await page.press(key);
    expect(page.host.columns()).toEqual(['b', 'a', 'c']);
    expect(status()).toBe('a dropped at place 2 of 3.');
    expect(page.host.cards()['a']).toEqual(['One', 'Two', 'Three']);
  });

  it('are apart without a group', async () => {
    const page = await Page.open(Host, (host) => host.linked.set(false));
    handle('Two').focus();
    for (const key of [' ', '{ArrowRight}', ' ']) await page.press(key);
    expect(shown()).toEqual({ a: 'One Two Three', b: 'Four', c: '' });
  });

  it('are accessible and tell how it works', async () => {
    const page = await Page.open(Host);
    const id = handle('One').getAttribute('aria-describedby')!;
    expect(document.getElementById(id)!.textContent).toContain('another one');
    handle('One').focus();
    for (const key of [' ', '{ArrowRight}']) await page.press(key);
    await expectAccessible();
  });
});
