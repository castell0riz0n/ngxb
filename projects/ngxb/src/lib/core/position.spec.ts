import { BsPlacement, ɵcomputePosition, ɵPositionInput } from './position';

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

  describe('at a point', () => {
    const point = (x: number, y: number, rtl = false) => at({ rtl }, { x, y, width: 0, height: 0 });

    it('starts right there', () => expect(point(500, 100)).toMatchObject({ x: 500, y: 100 }));
    it('goes to the left in RTL', () => expect(point(500, 100, true).x).toBe(200));
    it('flips near the edges', () => {
      expect(point(1200, 100).x).toBe(900);
      expect(point(100, 100, true).x).toBe(100);
      expect(point(500, 700)).toMatchObject({ side: 'top', y: 380 });
    });
    it('stays in the window when neither side fits', () =>
      expect(
        at({ viewport: { width: 320, height: 800 } }, { x: 160, y: 100, width: 0, height: 0 }).x,
      ).toBe(12));
  });

  it('keeps the gap that is asked for', () => {
    expect(at({ gap: 10 })).toMatchObject({ y: 150, maxHeight: 642 });
    expect(at({ gap: 10, placement: 'top' }, { y: 500 }).y).toBe(170);
  });

  it.each<[BsPlacement, boolean, number, number, string, number]>([
    ['end', false, 704, 160, 'right', 568],
    ['end-start', false, 704, 300, 'right-start', 568],
    ['end-end', false, 704, 20, 'right-end', 568],
    ['start', false, 196, 160, 'left', 488],
    ['end-start', true, 196, 300, 'left-start', 488],
    ['start', true, 704, 160, 'right', 568],
  ])('places at the side: %s, RTL %s', (placement, rtl, x, y, physical, maxWidth) => {
    const input = { placement, rtl, viewport: { width: 1280, height: 1000 } };
    expect(at(input, { y: 300 })).toMatchObject({ x, y, placement: physical, maxWidth });
  });

  it.each<[string, object, object, number]>([
    ['above', { placement: 'top' }, { y: 600 }, 150],
    ['at the side', { placement: 'end' }, { y: 300 }, 160],
    ['when the popup is pushed in from the left', { placement: 'top' }, { x: 0, y: 600 }, 92],
    ['when it is pushed in from the right', { placement: 'top' }, { x: 1080, y: 600 }, 208],
    ['in line with an edge', { placement: 'top-start' }, { y: 600 }, 100],
    ['in line with an edge in RTL', { placement: 'top-start', rtl: true }, { y: 600 }, 200],
  ])('says where the middle of the anchor is: %s', (_, input, anchor, center) => {
    expect(at(input, anchor).center).toBe(center);
  });

  it('moves to the other side, or above or below, when the side has no room', () => {
    const side = (anchor: object, width = 1280) =>
      at({ placement: 'end-start', viewport: { width, height: 800 } }, anchor).placement;
    expect(side({ x: 1000 })).toBe('left-start');
    expect(side({ x: 50 }, 400)).toBe('bottom-start');
    expect(side({ x: 50, y: 600 }, 400)).toBe('top-start');
  });

  it('tells where it is without regard to the direction of the text', () => {
    expect(at().placement).toBe('bottom-start');
    expect(at({ rtl: true }).placement).toBe('bottom-end');
    expect(at({ placement: 'top' }, { y: 500 }).placement).toBe('top');
  });
});
