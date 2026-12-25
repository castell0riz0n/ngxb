import { ɵcomputePosition, ɵPositionInput } from './position';

const at = (input: Partial<ɵPositionInput> = {}, anchor: Partial<ɵPositionInput['anchor']> = {}) =>
  ɵcomputePosition({
    popup: { width: 300, height: 320 },
    viewport: { width: 1280, height: 800 },
    placement: 'bottom-start',
    rtl: false,
    ...input,
    anchor: { x: 500, y: 100, width: 200, height: 40, ...anchor },
  });

describe('ɵcomputePosition', () => {
  it('places the popup below, aligned to the start edge', () => {
    expect(at()).toMatchObject({ x: 500, y: 144, side: 'bottom', maxWidth: 1264 });
  });
  it('uses the right edge as start in RTL', () => expect(at({ rtl: true }).x).toBe(400));
  it('aligns to the end edge', () => expect(at({ placement: 'bottom-end' }).x).toBe(400));
  it('swaps the end edge in RTL', () =>
    expect(at({ placement: 'bottom-end', rtl: true }).x).toBe(500));
  it('centres', () => expect(at({ placement: 'bottom' }).x).toBe(450));
  it('flips to the top when there is no room below', () =>
    expect(at({}, { y: 700 })).toMatchObject({ side: 'top', y: 376 }));
  it('flips to the bottom when there is no room above', () =>
    expect(at({ placement: 'top-start' })).toMatchObject({ side: 'bottom', y: 144 }));
  it('limits the height when neither side fits', () =>
    expect(at({ viewport: { width: 1280, height: 300 } })).toMatchObject({
      side: 'bottom',
      y: 144,
      maxHeight: 148,
    }));
  it('shifts back from the right edge', () => expect(at({}, { x: 1200 }).x).toBe(972));
  it('shifts back from the left edge', () =>
    expect(at({ placement: 'bottom-end' }, { x: 0 }).x).toBe(8));
});
