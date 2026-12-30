import type {
  BsDashboardBreakpoint,
  BsDashboardCollision,
  BsDashboardCompact,
  BsDashboardLayout,
  BsDashboardWidgetItem,
} from './model';

type Item = BsDashboardWidgetItem;

export interface Rules {
  columns: number;
  compact: BsDashboardCompact;
  collision: BsDashboardCollision;
}
export type Limits = Pick<Item, 'minCols' | 'maxCols' | 'minRows' | 'maxRows'>;

/** From this width on, there is a grid, and below it one widget above the other. Also in the CSS. */
export const GRID_WIDTH = 768;
const WIDTHS: [BsDashboardBreakpoint, number][] = [
  ['xl', 1280],
  ['lg', 1024],
  ['md', GRID_WIDTH],
  ['sm', 576],
];

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
/** How many rows it takes now. */
export const span = ({ collapsed, rows }: Item): number => (collapsed ? 1 : rows);
const endOf = (item: Item) => item.y + span(item);
const byRow = (a: Item, b: Item) => a.y - b.y || a.x - b.x;
const byColumn = (a: Item, b: Item) => a.x - b.x || a.y - b.y;

/** Whether two widgets want the same place. */
export const overlaps = (a: Item, b: Item): boolean =>
  a.id !== b.id && a.x < b.x + b.cols && b.x < a.x + a.cols && a.y < endOf(b) && b.y < endOf(a);
const isFree = (item: Item, others: readonly Item[]) => !others.some((it) => overlaps(it, item));

/** The same widgets at new places. Their order stays: it is that of the DOM. */
function replace(items: readonly Item[], placed: readonly Item[]): Item[] {
  const places = new Map(placed.map((item) => [item.id, item]));
  return items.map((item) => {
    const place = places.get(item.id) ?? item;
    const isSame = (['x', 'y', 'cols', 'rows'] as const).every((key) => place[key] === item[key]);
    return isSame ? item : { ...item, x: place.x, y: place.y, cols: place.cols, rows: place.rows };
  });
}

/** Each widget goes on until something is in its way. It never jumps over one that is locked. */
export function pack(items: readonly Item[], { compact }: Pick<Rules, 'compact'>): Item[] {
  if (compact === 'none') return [...items];
  const axis = compact === 'vertical' ? 'y' : 'x';
  const placed = items.filter(({ locked }) => locked);
  const others = items.filter(({ locked }) => !locked);
  for (let item of others.sort(axis === 'y' ? byRow : byColumn)) {
    for (;;) {
      const next = { ...item, [axis]: item[axis] - 1 };
      if (next[axis] < 0 || !isFree(next, placed)) break;
      item = next;
    }
    placed.push(item);
  }
  return replace(items, placed);
}

/**
 * Makes room: locked widgets stay, then `first` has its place, and the others go out of the way.
 * `before` is where it came from: what it has passed takes the room that it left.
 */
function settle(items: readonly Item[], rules: Rules, first?: Item, before?: Item): Item[] {
  const isAcross = rules.compact === 'horizontal';
  const placed = items.filter(({ locked }) => locked);
  if (first) placed.push(first);
  const rest = items.filter((item) => !placed.some(({ id }) => id === item.id));
  for (let item of rest.sort(isAcross ? byColumn : byRow)) {
    if (first && before && overlaps(item, first)) {
      const passed = isAcross
        ? first.x > before.x && { ...item, x: first.x - item.cols }
        : first.y > before.y && { ...item, y: first.y - span(item) };
      if (passed && passed.x >= 0 && passed.y >= 0) {
        const others = [...placed, ...rest.filter(({ id }) => id !== item.id)];
        if (isFree(passed, others)) item = passed;
      }
    }
    if (isAcross) {
      let next = item;
      for (let hit; (hit = placed.find((it) => overlaps(it, next)));)
        next = { ...next, x: hit.x + hit.cols };
      if (next.x + next.cols <= rules.columns) item = next;
    }
    for (let hit; (hit = placed.find((it) => overlaps(it, item)));)
      item = { ...item, y: endOf(hit) };
    placed.push(item);
  }
  return replace(items, placed);
}

/** No widget over another one or outside of the columns, whatever was saved. */
export function tidy(items: readonly Item[], rules: Rules): Item[] {
  const { columns } = rules;
  const inside = items.map((item) => {
    const cols = clamp(item.cols, 1, columns);
    const x = clamp(item.x, 0, columns - cols);
    return cols === item.cols && x === item.x ? item : { ...item, cols, x };
  });
  return pack(settle(inside, rules), rules);
}

/**
 * Moves a widget to a place. Always from where all were at first, so what is shown does not depend
 * on the way of the pointer. `null` where a locked widget is.
 */
export function move(
  start: readonly Item[],
  id: string,
  x: number,
  y: number,
  rules: Rules,
): Item[] | null {
  const before = start.find((item) => item.id === id);
  if (!before || before.locked) return null;
  const moved = { ...before, x: clamp(x, 0, rules.columns - before.cols), y: Math.max(0, y) };
  const hits = start.filter((item) => overlaps(item, moved));
  if (hits.some(({ locked }) => locked)) return null;
  if (rules.collision === 'swap' && hits.length === 1) {
    const other = { ...hits[0], x: before.x, y: before.y };
    const rest = start.filter((item) => item.id !== id && item.id !== other.id);
    if (other.x + other.cols <= rules.columns && isFree(other, [...rest, moved]))
      return pack(replace(start, [moved, other]), rules);
  }
  return pack(settle(start, rules, moved, before), rules);
}

/** The other widgets make room, or come closer. `null` where a locked widget is. */
export function resize(
  start: readonly Item[],
  id: string,
  cols: number,
  rows: number,
  limits: Limits,
  rules: Rules,
): Item[] | null {
  const before = start.find((item) => item.id === id);
  if (!before || before.locked || before.collapsed) return null;
  const { minCols = 1, maxCols = Infinity, minRows = 1, maxRows = Infinity } = limits;
  const most = rules.columns - before.x;
  const resized = {
    ...before,
    cols: clamp(cols, Math.min(minCols, most), Math.min(Math.max(maxCols, minCols), most)),
    rows: clamp(rows, minRows, Math.max(maxRows, minRows)),
  };
  if (start.some((item) => item.locked && overlaps(item, resized))) return null;
  return pack(settle(start, rules, resized), rules);
}

const isSamePlace = (a: Item | undefined, b: Item | undefined) => a?.x === b?.x && a?.y === b?.y;

/**
 * One step of an arrow key. Where widgets go back up at once, one step can change nothing, so it
 * goes on until the widget is somewhere else. `null` when there is no such place.
 */
export function step(
  start: readonly Item[],
  id: string,
  dx: number,
  dy: number,
  rules: Rules,
): Item[] | null {
  const before = start.find((item) => item.id === id);
  if (!before) return null;
  const bottom = Math.max(0, ...start.map(endOf));
  for (let n = 1; ; n++) {
    const [x, y] = [before.x + dx * n, before.y + dy * n];
    if (x < 0 || y < 0 || x + before.cols > rules.columns || y > bottom) return null;
    const next = move(start, id, x, y, rules);
    const after = next?.find((item) => item.id === id);
    if (next && !isSamePlace(before, after)) return next;
  }
}

/** The first place from the top that is large enough. */
export function firstFit(
  items: readonly Item[],
  cols: number,
  rows: number,
  columns: number,
): { x: number; y: number } {
  const wide = Math.min(cols, columns);
  for (let y = 0; ; y++)
    for (let x = 0; x + wide <= columns; x++)
      if (isFree({ id: '', x, y, cols: wide, rows }, items)) return { x, y };
}

/** One above the other, in the order in which people read. */
export const stack = (items: readonly Item[]): Item[] => [...items].sort(byRow);

// ---- Widths ----

export function breakpointOf(width: number): BsDashboardBreakpoint {
  return WIDTHS.find(([, from]) => width >= from)?.[0] ?? 'xs';
}
export const isStacked = (breakpoint: BsDashboardBreakpoint): boolean =>
  breakpoint === 'xs' || breakpoint === 'sm';

/** Which places count for a width: its own, or those of the next smaller one of the same kind. */
export function tierOf(
  layout: BsDashboardLayout,
  breakpoint: BsDashboardBreakpoint,
): BsDashboardBreakpoint | null {
  const all: BsDashboardBreakpoint[] = isStacked(breakpoint) ? ['sm', 'xs'] : ['xl', 'lg', 'md'];
  const smaller = all.slice(all.indexOf(breakpoint));
  return smaller.find((name) => layout.breakpoints?.[name]) ?? null;
}

/** All widgets, at their places for a width. */
export function readTier(
  layout: BsDashboardLayout,
  breakpoint: BsDashboardBreakpoint,
  columns: number,
): readonly Item[] {
  const tier = tierOf(layout, breakpoint);
  if (!tier) return layout.items;
  const placed = replace(layout.items, layout.breakpoints![tier]!);
  const known = new Set(layout.breakpoints![tier]!.map(({ id }) => id));
  const items = placed.filter(({ id }) => known.has(id));
  // Added on another width, after these places were saved.
  for (const item of placed)
    if (!known.has(item.id))
      items.push({
        ...item,
        ...(isStacked(breakpoint)
          ? { x: 0, y: Math.max(0, ...items.map(endOf)) }
          : firstFit(items, item.cols, span(item), columns)),
      });
  return replace(layout.items, items);
}

/** New places for a width. They never change those of the other kind. */
export function writeTier(
  layout: BsDashboardLayout,
  breakpoint: BsDashboardBreakpoint,
  placed: readonly Item[],
): BsDashboardLayout {
  const tier = tierOf(layout, breakpoint) ?? (isStacked(breakpoint) ? 'xs' : null);
  if (!tier) return { ...layout, items: replace(layout.items, placed) };
  const old = layout.breakpoints?.[tier] ?? layout.items;
  const isNew = ({ id }: Item) => !old.some((item) => item.id === id);
  const items = [...replace(old, placed), ...placed.filter(isNew)];
  return {
    ...layout,
    breakpoints: {
      ...layout.breakpoints,
      [tier]: items.map(({ id, x, y, cols, rows }) => ({ id, x, y, cols, rows })),
    },
  };
}

// ---- What was saved ----

const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const whole = (value: unknown, min: number): number | undefined =>
  typeof value === 'number' && Number.isFinite(value)
    ? Math.max(min, Math.round(value))
    : undefined;

/** Widgets that can be drawn, out of whatever this is. One without a place gets the first free one. */
function readItems(
  raw: readonly unknown[],
  usual: (item: Item) => Partial<Item>,
  columns: number,
): Item[] {
  const items: Item[] = [];
  const homeless: Item[] = [];
  const ids = new Set<string>();
  for (const one of raw) {
    if (!isObject(one) || typeof one['id'] !== 'string' || !one['id'] || ids.has(one['id']))
      continue;
    ids.add(one['id']);
    const given = one as unknown as Item;
    const { cols = 4, rows = 2 } = usual(given);
    const item: Item = {
      ...given,
      x: whole(given.x, 0) ?? 0,
      y: whole(given.y, 0) ?? 0,
      cols: whole(given.cols, 1) ?? cols,
      rows: whole(given.rows, 1) ?? rows,
    };
    for (const name of ['minCols', 'maxCols', 'minRows', 'maxRows'] as const)
      if (name in item) item[name] = whole(item[name], 1);
    if ('config' in item && !isObject(item.config)) delete item.config;
    if (whole(given.x, 0) === undefined || whole(given.y, 0) === undefined) homeless.push(item);
    items.push(item);
  }
  const placed = items.filter((item) => !homeless.includes(item));
  for (const item of homeless) {
    Object.assign(item, firstFit(placed, item.cols, span(item), columns));
    placed.push(item);
  }
  return items;
}

/** A layout from outside, or `null` when it is none. */
export function sanitize(
  raw: unknown,
  usual: (item: Item) => Partial<Item>,
  columns: number,
): BsDashboardLayout | null {
  if (!isObject(raw) || !Array.isArray(raw['items'])) return null;
  const items = readItems(raw['items'], usual, columns);
  const layout = { ...raw, version: whole(raw['version'], 0) ?? 0, items } as BsDashboardLayout;
  delete layout.breakpoints;
  if (isObject(raw['breakpoints'])) {
    const known = (item: Item) => items.some(({ id }) => id === item.id);
    const tiers = Object.entries(raw['breakpoints']).flatMap(([name, tier]) =>
      Array.isArray(tier) ? [[name, readItems(tier, usual, columns).filter(known)]] : [],
    );
    if (tiers.length) layout.breakpoints = Object.fromEntries(tiers);
  }
  return layout;
}

/**
 * What was saved, brought up to date: widgets that the app has got since are added, and it decides
 * again how large they may be and which are locked. Something newer than the app stays as it is.
 */
export function merge(
  saved: BsDashboardLayout,
  defaults: BsDashboardLayout,
  columns: number,
): BsDashboardLayout {
  if (saved.version > defaults.version) return saved;
  const items = saved.items.map((item) => {
    const now = defaults.items.find(({ id }) => id === item.id);
    if (!now) return item;
    const { minCols, maxCols, minRows, maxRows, locked, type } = now;
    const ruled = { ...item, type, minCols, maxCols, minRows, maxRows, locked };
    // JSON has no `undefined`, and what is saved should not change by being read.
    return Object.fromEntries(
      Object.entries(ruled).filter(([, value]) => value !== undefined),
    ) as unknown as Item;
  });
  const shown = items.filter(({ hidden }) => !hidden);
  for (const item of defaults.items) {
    if (items.some(({ id }) => id === item.id)) continue;
    const place = item.locked ? {} : firstFit(shown, item.cols, span(item), columns);
    const added = { ...item, ...place };
    items.push(added);
    if (!added.hidden) shown.push(added);
  }
  return { ...saved, version: defaults.version, items };
}
