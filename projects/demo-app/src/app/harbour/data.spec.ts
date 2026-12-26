import {
  ANCHOR,
  CALLS,
  CARGO,
  clashes,
  clock,
  HIGH_WATER,
  isImo,
  QUAY,
  SHIPS,
  tide,
  underKeel,
} from './data';

describe('the data of the harbour', () => {
  it('has water that rises and falls', () => {
    expect(tide(HIGH_WATER)).toBeCloseTo(5.4);
    expect(tide(HIGH_WATER - 372.5)).toBeCloseTo(0.6);
    // The deepest ship sits too low at low water, and floats at high water.
    expect(underKeel(SHIPS[0], HIGH_WATER - 372.5)).toBeLessThan(0);
    expect(underKeel(SHIPS[0], HIGH_WATER)).toBeGreaterThan(1);
    expect(clock(HIGH_WATER)).toBe('12:20');
  });

  it('has ships with real numbers that do not lie on each other', () => {
    let free = 0;
    for (const { at, length, imo } of SHIPS) {
      expect(at).toBeGreaterThanOrEqual(free);
      free = at + length;
      expect(isImo(imo), imo).toBe(true);
    }
    expect(free).toBeLessThanOrEqual(QUAY);
  });

  it('knows an IMO number by its last digit', () => {
    expect(['9074728', '907472', '90747290', ''].map(isImo)).toEqual(Array(4).fill(false));
  });

  it('knows which calls are at one berth at once', () => {
    expect([...clashes(CALLS)]).toEqual(['osprey', 'vesna']);
    expect(clashes(CALLS.map((call) => ({ ...call, berth: ANCHOR }))).size).toBe(0);
  });

  it('has cargo with a reason for all that is held', () => {
    expect(new Set(CARGO.map(({ number }) => number)).size).toBe(CARGO.length);
    expect(CARGO.every(({ state, reason }) => (state === 'Held') === !!reason)).toBe(true);
  });
});
