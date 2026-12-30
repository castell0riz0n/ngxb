import {
  breakpointOf,
  firstFit,
  merge,
  move,
  overlaps,
  pack,
  readTier,
  resize,
  Rules,
  sanitize,
  span,
  stack,
  step,
  tidy,
  tierOf,
  writeTier,
} from './layout';
import type { BsDashboardLayout, BsDashboardWidgetItem } from './model';

type Item = BsDashboardWidgetItem;
const item = (id: string, x: number, y: number, cols = 2, rows = 2, more: Partial<Item> = {}) => ({
  ...{ id, x, y, cols, rows },
  ...more,
});
const RULES: Rules = { columns: 6, compact: 'vertical', collision: 'push' };
const rules = (more: Partial<Rules>): Rules => ({ ...RULES, ...more });
const places = (items: readonly Item[] | null) =>
  items && Object.fromEntries(items.map(({ id, x, y }) => [id, [x, y]]));
const sizeOf = (items: readonly Item[] | null, id: string) => {
  const { cols, rows } = items!.find((it) => it.id === id)!;
  return [cols, rows];
};
const clash = (items: readonly Item[]) =>
  items.flatMap((a) => items.filter((b) => overlaps(a, b)).map((b) => `${a.id} ${b.id}`));
const usual = () => ({});

describe('the places on a dashboard', () => {
  it('packs widgets upwards, and not over one that is locked', () => {
    const items = [item('a', 0, 3), item('lock', 2, 2, 2, 1, { locked: true }), item('b', 2, 6)];
    expect(places(pack(items, RULES))).toEqual({ a: [0, 0], lock: [2, 2], b: [2, 3] });
    expect(places(pack(items, rules({ compact: 'none' })))).toEqual(places(items));
  });

  it('packs them to where the line begins', () => {
    const items = [item('a', 3, 0), item('b', 1, 4), item('c', 5, 0, 1)];
    expect(places(pack(items, rules({ compact: 'horizontal' })))).toEqual({
      a: [0, 0],
      b: [0, 4],
      c: [2, 0],
    });
  });

  it('pushes what is in the way, and the rest after it', () => {
    const items = [item('a', 0, 0), item('b', 0, 2), item('c', 2, 0)];
    expect(places(move(items, 'c', 0, 0, RULES))).toEqual({ c: [0, 0], a: [0, 2], b: [0, 4] });
  });

  it('lets a widget pass the one below it', () => {
    const items = [item('a', 0, 0, 2, 1), item('b', 0, 1, 2, 1), item('c', 0, 2, 2, 1)];
    expect(places(move(items, 'a', 0, 1, RULES))).toEqual({ b: [0, 0], a: [0, 1], c: [0, 2] });
    expect(places(move(items, 'a', 0, 9, RULES))).toEqual({ b: [0, 0], c: [0, 1], a: [0, 2] });
  });

  it('pushes over a locked widget, and does not go onto it', () => {
    const items = [
      item('a', 0, 0),
      item('lock', 0, 2, 2, 1, { locked: true }),
      item('b', 2, 0),
      item('c', 0, 3),
    ];
    expect(places(move(items, 'b', 0, 0, RULES))).toEqual({
      ...{ b: [0, 0], lock: [0, 2], a: [0, 3], c: [0, 5] },
    });
    expect(move(items, 'b', 1, 2, RULES)).toBeNull();
    expect(move(items, 'lock', 4, 0, RULES)).toBeNull();
  });

  it('stays inside of the columns', () => {
    const items = [item('a', 0, 0)];
    expect(places(move(items, 'a', 9, -3, RULES))).toEqual({ a: [4, 0] });
    expect(places(move(items, 'a', -9, 0, RULES))).toEqual({ a: [0, 0] });
  });

  it('changes places with one that fits, and pushes one that does not', () => {
    const swap = rules({ collision: 'swap', compact: 'none' });
    const items = [item('a', 0, 0), item('b', 3, 0), item('wide', 0, 4, 6)];
    expect(places(move(items, 'a', 3, 1, swap))).toEqual({ a: [3, 1], b: [0, 0], wide: [0, 4] });
    expect(places(move(items, 'a', 0, 4, swap))).toEqual({ a: [0, 4], b: [3, 0], wide: [0, 2] });
    expect(places(move(items, 'wide', 0, 1, swap))).toEqual({
      ...{ wide: [0, 1], a: [0, 3], b: [3, 3] },
    });
  });

  it('moves along the line, too', () => {
    const across = rules({ compact: 'horizontal' });
    const items = [item('a', 0, 0), item('b', 2, 0), item('c', 4, 0)];
    expect(places(move(items, 'c', 0, 0, across))).toEqual({ c: [0, 0], a: [2, 0], b: [4, 0] });
    expect(places(move(items, 'a', 2, 0, across))).toEqual({ b: [0, 0], a: [2, 0], c: [4, 0] });
  });

  it('changes the size within its limits', () => {
    const items = [item('a', 2, 0), item('b', 2, 2), item('lock', 5, 0, 1, 1, { locked: true })];
    const to = (cols: number, rows: number, limits = {}) =>
      resize(items, 'a', cols, rows, limits, RULES);
    expect(places(to(3, 3))).toEqual({ a: [2, 0], b: [2, 3], lock: [5, 0] });
    expect(to(4, 2)).toBeNull();
    expect(sizeOf(to(0, 0), 'a')).toEqual([1, 1]);
    expect(sizeOf(to(1, 1, { minCols: 2, minRows: 2 }), 'a')).toEqual([2, 2]);
    expect(sizeOf(to(3, 9, { maxRows: 4 }), 'a')).toEqual([3, 4]);
    expect(sizeOf(resize([item('a', 4, 0)], 'a', 5, 1, { minCols: 3 }, RULES), 'a')).toEqual([
      2, 1,
    ]);
  });

  it('goes on with an arrow key until something changes', () => {
    const items = [item('a', 0, 0), item('b', 0, 2), item('c', 4, 0)];
    expect(places(step(items, 'a', 0, 1, RULES))).toMatchObject({ b: [0, 0], a: [0, 2] });
    expect(places(step(items, 'b', 0, -1, RULES))).toMatchObject({ b: [0, 0], a: [0, 2] });
    expect(places(step(items, 'a', 1, 0, RULES))).toMatchObject({ a: [1, 0] });
    expect(step(items, 'a', -1, 0, RULES)).toBeNull();
    expect(step(items, 'c', 1, 0, RULES)).toBeNull();
    expect(step(items, 'b', 0, 1, RULES)).toBeNull();
  });

  it('gives one row to a widget that is collapsed, and its room back', () => {
    const items = [item('a', 0, 0, 2, 3, { collapsed: true }), item('b', 0, 3)];
    expect(places(tidy(items, RULES))).toEqual({ a: [0, 0], b: [0, 1] });
    const open = [{ ...items[0], collapsed: false }, item('b', 0, 1)];
    expect(places(tidy(open, RULES))).toEqual({ a: [0, 0], b: [0, 3] });
    expect(resize(items, 'a', 3, 3, {}, RULES)).toBeNull();
  });

  it('repairs what overlaps or is too wide', () => {
    const items = [item('a', 0, 0), item('b', 0, 0), item('c', 5, 0, 9)];
    const done = tidy(items, RULES);
    expect(places(done)).toEqual({ a: [0, 0], b: [0, 2], c: [0, 4] });
    expect(sizeOf(done, 'c')).toEqual([6, 2]);
    expect(tidy(done, RULES)).toEqual(done);
  });

  it('finds the first free place', () => {
    const items = [item('a', 0, 0), item('b', 3, 0, 3)];
    expect(firstFit(items, 1, 1, 6)).toEqual({ x: 2, y: 0 });
    expect(firstFit(items, 2, 2, 6)).toEqual({ x: 0, y: 2 });
    expect(firstFit(items, 99, 1, 6)).toEqual({ x: 0, y: 2 });
  });

  it.each(['vertical', 'horizontal', 'none'] as const)(
    'never puts one over another, packed %s',
    (compact) => {
      let seed = 7;
      const random = (max: number) => (seed = (seed * 48271) % 2147483647) % max;
      for (const collision of ['push', 'swap'] as const) {
        const all = rules({ compact, collision, columns: 8 });
        let items = tidy(
          Array.from({ length: 12 }, (_, i) =>
            item(`${i}`, random(8), random(9), 1 + random(4), 1 + random(3), {
              locked: i === 3,
              collapsed: i === 5,
            }),
          ),
          all,
        );
        const lock = items[3];
        for (let i = 0; i < 400; i++) {
          const id = `${random(12)}`;
          const next =
            i % 3
              ? move(items, id, random(9), random(14), all)
              : resize(items, id, 1 + random(8), 1 + random(4), {}, all);
          items = next ?? items;
          expect(clash(items)).toEqual([]);
          expect(items.every(({ x, y, cols }) => x >= 0 && y >= 0 && x + cols <= 8)).toBe(true);
          expect(items.map((it) => it.id)).toEqual(Array.from({ length: 12 }, (_, n) => `${n}`));
          expect(items[3]).toEqual(lock);
          expect(tidy(items, all)).toEqual(items);
        }
      }
    },
  );
});

describe('the widths of a dashboard', () => {
  const layout: BsDashboardLayout = {
    version: 1,
    items: [item('a', 2, 0), item('b', 0, 0), item('c', 0, 2)],
  };

  it('has its own names for them', () => {
    expect([300, 576, 768, 1024, 1280, 2000].map(breakpointOf)).toEqual([
      ...['xs', 'sm', 'md', 'lg', 'xl', 'xl'],
    ]);
  });

  it('stacks in reading order, and keeps another order apart', () => {
    expect(stack(readTier(layout, 'sm', 6)).map(({ id }) => id)).toEqual(['b', 'a', 'c']);
    const next = writeTier(layout, 'sm', [item('c', 0, 0), item('b', 0, 1), item('a', 0, 2)]);
    expect(next.items).toBe(layout.items);
    expect(stack(readTier(next, 'sm', 6)).map(({ id }) => id)).toEqual(['c', 'b', 'a']);
    expect(readTier(next, 'lg', 6)).toBe(next.items);
  });

  it('takes the places of the next smaller width, but never of the other kind', () => {
    const wide = { ...layout, breakpoints: { xs: [], md: [item('a', 4, 0)] } };
    expect(tierOf(wide, 'xl')).toBe('md');
    expect(tierOf(wide, 'sm')).toBe('xs');
    expect(tierOf({ ...layout, breakpoints: { lg: [] } }, 'md')).toBeNull();
    expect(tierOf({ ...layout, breakpoints: { md: [] } }, 'xs')).toBeNull();
    // Those that are missing there find a place.
    const items = readTier(wide, 'lg', 6);
    expect(items.map(({ id }) => id)).toEqual(['a', 'b', 'c']);
    expect(places(items)).toMatchObject({ a: [4, 0], b: [0, 0], c: [2, 0] });
    const moved = writeTier(wide, 'lg', move(items, 'a', 0, 9, RULES)!);
    expect(moved.items).toBe(wide.items);
    expect(moved.breakpoints!.md!.map(({ id }) => id)).toEqual(['a', 'b', 'c']);
  });
});

describe('a layout that was saved', () => {
  const defaults: BsDashboardLayout = {
    version: 2,
    items: [
      item('a', 0, 0, 2, 2, { minCols: 2 }),
      item('b', 2, 0, 2, 2, { locked: true }),
      item('new', 0, 0),
    ],
  };

  it('is only taken when it is one', () => {
    for (const raw of [null, 7, 'x', [], {}, { items: 3 }])
      expect(sanitize(raw, usual, 6), JSON.stringify(raw)).toBeNull();
  });

  it('loses what cannot be drawn', () => {
    const raw = {
      version: '1',
      items: [
        ...[null, { id: '' }, { id: 4 }, item('a', 1.4, -2, 0, 2.6)],
        ...[item('a', 5, 5), { id: 'lost', x: null, y: 0, config: 3 }],
        item('odd', 0, 5, 2, 2, { type: 'gone', config: { k: 1 } }),
      ],
      breakpoints: { md: 'x', xs: [item('a', 0, 1), item('nobody', 0, 0)] },
    };
    const layout = sanitize(raw, () => ({ cols: 3, rows: 1 }), 6)!;
    expect(layout).toEqual({
      version: 0,
      items: [
        item('a', 1, 0, 1, 3),
        // In the first free place, and as large as its kind.
        item('lost', 2, 0, 3, 1),
        item('odd', 0, 5, 2, 2, { type: 'gone', config: { k: 1 } }),
      ],
      breakpoints: { xs: [item('a', 0, 1)] },
    });
    expect(sanitize(layout, usual, 6)).toEqual(layout);
  });

  it('gets the widgets that are new, and the limits of today', () => {
    const saved = {
      version: 1,
      items: [
        item('a', 4, 0, 2, 2, { hidden: true, minCols: 1, locked: true }),
        item('b', 0, 0),
        item('own', 2, 0, 1, 1, { minCols: 1 }),
      ],
    };
    const merged = merge(saved, defaults, 6);
    expect(merged).toEqual({
      version: 2,
      items: [
        item('a', 4, 0, 2, 2, { hidden: true, minCols: 2 }),
        item('b', 0, 0, 2, 2, { locked: true }),
        item('own', 2, 0, 1, 1, { minCols: 1 }),
        item('new', 3, 0),
      ],
    });
    expect(merge(merged, defaults, 6)).toEqual(merged);
  });

  it('stays as it is when it is newer than the app', () => {
    const saved = { version: 3, items: [item('later', 0, 0)] };
    expect(merge(saved, defaults, 6)).toBe(saved);
  });

  it('counts a collapsed widget as one row', () => {
    expect(span(item('a', 0, 0, 1, 5, { collapsed: true }))).toBe(1);
  });
});
