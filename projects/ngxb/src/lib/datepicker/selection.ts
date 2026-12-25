export type BsDatepickerMode = 'single' | 'range' | 'multiple';

export interface Selection {
  /** Julian Day Numbers in order. Empty, or `[start, end]`, for a range. */
  days: readonly number[];
  /** The first day of a range that has no end yet. */
  pending: number | null;
}

/** The part of a range a day belongs to. `''` is a plain match and `null` is none. */
export type EdgeState = '' | 'first' | 'middle' | 'last' | 'first-and-last' | null;

export function choose(
  { days, pending }: Selection,
  mode: BsDatepickerMode,
  jdn: number,
): { next: Selection; changed: boolean; complete: boolean } {
  if (mode === 'range') {
    if (pending === null) return { next: { days, pending: jdn }, changed: false, complete: false };
    return { next: { days: order(pending, jdn), pending: null }, changed: true, complete: true };
  }
  const others = days.filter((day) => day !== jdn);
  const isNew = others.length === days.length;
  if (mode === 'single') {
    return { next: { days: isNew ? [jdn] : [], pending: null }, changed: true, complete: isNew };
  }
  const next = isNew ? [...days, jdn].sort((a, b) => a - b) : others;
  return { next: { days: next, pending: null }, changed: true, complete: false };
}

export function selectedState(
  { days, pending }: Selection,
  mode: BsDatepickerMode,
  jdn: number,
): EdgeState {
  if (mode !== 'range') return days.includes(jdn) ? '' : null;
  if (pending !== null) return jdn === pending ? 'first-and-last' : null;
  return days.length ? edge(days[0], days[1], jdn, 'middle') : null;
}

/** The preview of an unfinished range, from its first day to the hovered one. */
export function hoverState({ pending }: Selection, hovered: number | null, jdn: number): EdgeState {
  if (pending === null || hovered === null) return null;
  const [start, end] = order(pending, hovered);
  return edge(start, end, jdn, '');
}

function edge(start: number, end: number, jdn: number, between: '' | 'middle'): EdgeState {
  if (jdn < start || jdn > end) return null;
  if (start === end) return 'first-and-last';
  return jdn === start ? 'first' : jdn === end ? 'last' : between;
}

function order(a: number, b: number): [number, number] {
  return a <= b ? [a, b] : [b, a];
}
