import { ɵtrackPosition } from './position';

const frames = async (count: number) => {
  for (let i = 0; i < count; i++) await new Promise(requestAnimationFrame);
};

describe('ɵtrackPosition', () => {
  let box: HTMLElement;
  let anchor: HTMLElement;
  let popup: HTMLElement;
  let stop: (() => void) | undefined;

  beforeEach(() => {
    box = document.createElement('div');
    box.innerHTML = `
      <div style="height: 1000px">
        <button style="margin-top: 200px; width: 200px; height: 40px">Anchor</button>
        <div popover="manual" style="margin: 0; border: 0; padding: 0; width: 300px; height: 100px"></div>
      </div>`;
    box.style.cssText =
      'position: fixed; inset: 50px auto auto 100px; width: 400px; height: 400px; overflow: auto';
    document.body.append(box);
    anchor = box.querySelector('button')!;
    popup = box.querySelector('[popover]')!;
    popup.showPopover();
  });
  afterEach(() => {
    stop?.();
    box.remove();
  });

  const gap = () => popup.getBoundingClientRect().top - anchor.getBoundingClientRect().bottom;

  it('follows the anchor while a surrounding box scrolls, until stopped', async () => {
    const placed = vi.fn();
    stop = ɵtrackPosition(anchor, popup, () => 'bottom-start', placed);
    expect(gap()).toBeCloseTo(4);
    expect(popup.getBoundingClientRect().left).toBeCloseTo(anchor.getBoundingClientRect().left);
    expect(placed.mock.lastCall?.[0].side).toBe('bottom');

    box.scrollTop = 50;
    await frames(3);
    expect(gap()).toBeCloseTo(4);

    stop();
    const top = popup.getBoundingClientRect().top;
    box.scrollTop = 100;
    await frames(3);
    expect(popup.getBoundingClientRect().top).toBe(top);
  });

  it('only makes the popup scroll when it does not fit', async () => {
    popup.style.overflow = 'visible';
    stop = ɵtrackPosition(
      anchor,
      popup,
      () => 'bottom-start',
      () => {},
    );
    expect(popup.style.overflow).toBe('visible');
    popup.style.height = '5000px';
    await vi.waitFor(() => expect(popup.style.overflow).toBe('auto'));
    popup.style.height = '100px';
    // WebKit on Linux draws no frame for an empty box that shrinks, until something asks for one.
    await frames(3);
    expect(popup.style.overflow).toBe('visible');
  });

  it('places again when what is around the anchor has stopped moving', async () => {
    box.style.transform = 'translateY(-40px)';
    box.getBoundingClientRect();
    box.style.transition = 'transform 100ms';
    box.style.transform = 'none';
    stop = ɵtrackPosition(
      anchor,
      popup,
      () => 'bottom-start',
      () => {},
    );
    expect(anchor.getBoundingClientRect().top).toBeLessThan(250);
    await vi.waitFor(() => expect(anchor.getBoundingClientRect().top).toBe(250));
    await vi.waitFor(() => expect(gap()).toBeCloseTo(4));
  });

  it('places again when the popup grows', async () => {
    stop = ɵtrackPosition(
      anchor,
      popup,
      () => 'top-start',
      () => {},
    );
    const bottom = popup.getBoundingClientRect().bottom;
    popup.style.height = '150px';
    await frames(3);
    expect(popup.getBoundingClientRect().height).toBe(150);
    expect(popup.getBoundingClientRect().bottom).toBeCloseTo(bottom);
  });

  it('keeps its own scroll position when it is taller than the screen', async () => {
    popup.style.height = 'auto';
    popup.innerHTML = '<div style="height: 3000px"></div>';
    stop = ɵtrackPosition(
      anchor,
      popup,
      () => 'bottom-start',
      () => {},
    );
    expect(popup.getBoundingClientRect().bottom).toBeLessThanOrEqual(innerHeight - 8);

    popup.scrollTop = 120;
    await frames(3);
    box.scrollTop = 10;
    await frames(3);
    expect(popup.scrollTop).toBe(120);
  });

  it('is not disturbed by scrolling inside the popup', async () => {
    popup.style.height = 'auto';
    popup.innerHTML = '<div style="height: 3000px"></div>';
    const placed = vi.fn();
    stop = ɵtrackPosition(anchor, popup, () => 'bottom-start', placed);
    await frames(3);
    placed.mockClear();
    popup.scrollTop = 120;
    await frames(3);
    expect(placed).not.toHaveBeenCalled();
  });

  it('uses the direction of the anchor', () => {
    box.dir = 'rtl';
    stop = ɵtrackPosition(
      anchor,
      popup,
      () => 'bottom-start',
      () => {},
    );
    expect(popup.getBoundingClientRect().right).toBeCloseTo(anchor.getBoundingClientRect().right);
  });

  it('leaves a smaller limit of the stylesheet alone', async () => {
    popup.style.height = 'auto';
    popup.innerHTML = '<div style="height: 3000px"></div>';
    const sheet = document.createElement('style');
    sheet.textContent = '[popover] { max-height: 60px }';
    popup.after(sheet);
    stop = ɵtrackPosition(
      anchor,
      popup,
      () => 'bottom-start',
      () => {},
    );
    await frames(3);
    expect(popup.getBoundingClientRect().height).toBe(60);
  });
});
