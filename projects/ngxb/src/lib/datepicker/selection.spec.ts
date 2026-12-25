import { BsDatepickerMode, choose, hoverState, selectedState, Selection } from './selection';

const s = (days: number[], pending: number | null = null): Selection => ({ days, pending });

describe('choose', () => {
  it.each<[string, Selection, BsDatepickerMode, number, Selection, boolean, boolean]>([
    ['selects a day', s([]), 'single', 10, s([10]), true, true],
    ['replaces a day', s([10]), 'single', 12, s([12]), true, true],
    ['clears the selected day', s([10]), 'single', 10, s([]), true, false],
    ['starts a range', s([]), 'range', 10, s([], 10), false, false],
    ['completes a range', s([], 10), 'range', 15, s([10, 15]), true, true],
    ['swaps a reversed range', s([], 10), 'range', 5, s([5, 10]), true, true],
    ['allows a one-day range', s([], 10), 'range', 10, s([10, 10]), true, true],
    [
      'keeps the old range while a new one starts',
      s([5, 10]),
      'range',
      20,
      s([5, 10], 20),
      false,
      false,
    ],
    ['adds a day in date order', s([5]), 'multiple', 3, s([3, 5]), true, false],
    ['removes a day', s([5]), 'multiple', 5, s([]), true, false],
  ])('%s', (_, start, mode, day, next, changed, complete) => {
    expect(choose(start, mode, day)).toEqual({ next, changed, complete });
  });
});

describe('selectedState', () => {
  const states = (selection: Selection, mode: BsDatepickerMode, days: number[]) =>
    days.map((day) => selectedState(selection, mode, day));

  it('marks single and multiple days', () => {
    expect(states(s([5]), 'single', [4, 5])).toEqual([null, '']);
    expect(states(s([3, 5]), 'multiple', [3, 4, 5])).toEqual(['', null, '']);
  });
  it('marks the parts of a range', () => {
    expect(states(s([5, 8]), 'range', [4, 5, 6, 7, 8, 9])).toEqual([
      ...[null, 'first', 'middle', 'middle', 'last', null],
    ]);
    expect(states(s([5, 5]), 'range', [5])).toEqual(['first-and-last']);
    expect(states(s([]), 'range', [5])).toEqual([null]);
  });
  it('shows only the first day while a range is unfinished', () => {
    expect(states(s([5, 8], 7), 'range', [5, 6, 7, 8])).toEqual([
      ...[null, null, 'first-and-last', null],
    ]);
  });
});

describe('hoverState', () => {
  const states = (selection: Selection, hovered: number | null, days: number[]) =>
    days.map((day) => hoverState(selection, hovered, day));

  it('previews forwards and backwards', () => {
    expect(states(s([], 10), 13, [9, 10, 11, 12, 13, 14])).toEqual([
      ...[null, 'first', '', '', 'last', null],
    ]);
    expect(states(s([], 10), 8, [8, 9, 10])).toEqual(['first', '', 'last']);
    expect(states(s([], 10), 10, [10])).toEqual(['first-and-last']);
  });
  it('shows nothing without an unfinished range or a hovered day', () => {
    expect(states(s([5, 8]), 6, [6])).toEqual([null]);
    expect(states(s([], 10), null, [10])).toEqual([null]);
  });
});
