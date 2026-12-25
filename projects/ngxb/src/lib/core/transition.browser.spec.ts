import { ɵtransitionsEnd } from './transition';

describe('ɵtransitionsEnd', () => {
  const element = document.createElement('div');
  const start = (transition: string) => {
    element.style.cssText = `opacity: 0; transition: ${transition}`;
    document.body.append(element);
    getComputedStyle(element).opacity;
    element.style.opacity = '1';
    const begin = performance.now();
    return () => performance.now() - begin;
  };
  afterEach(() => element.remove());

  it('waits for a transition', async () => {
    const elapsed = start('opacity 150ms 50ms');
    await ɵtransitionsEnd(element);
    expect(elapsed()).toBeGreaterThan(150);
    expect(getComputedStyle(element).opacity).toBe('1');
  });

  it('waits for nothing without one', async () => {
    const elapsed = start('none');
    await ɵtransitionsEnd(element);
    expect(elapsed()).toBeLessThan(100);
  });

  it('does not wait for ever when the page is hidden, where transitions stand still', async () => {
    const elapsed = start('opacity 150ms');
    element.getAnimations().forEach((animation) => animation.pause());
    await ɵtransitionsEnd(element);
    expect(elapsed()).toBeLessThan(1000);
  });
});
