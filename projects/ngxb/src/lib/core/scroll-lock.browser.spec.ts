import { ɵlockScroll } from './scroll-lock';

const root = document.documentElement;

describe('ɵlockScroll', () => {
  // The browsers under test hide their scrollbars, so this stands in for one 15px wide.
  const style = document.createElement('style');
  beforeEach(() => {
    style.textContent = 'html:not(.dialog-open) { margin-right: 15px }';
    document.head.append(style);
  });
  afterEach(() => style.remove());

  it('locks until the last owner lets go', () => {
    const first = ɵlockScroll(document);
    const second = ɵlockScroll(document);
    first();
    first();
    expect(root.classList.contains('dialog-open')).toBe(true);
    second();
    expect(root.classList.contains('dialog-open')).toBe(false);
  });

  it('fills the space of the scrollbar, and puts things back', () => {
    root.style.paddingRight = '3px';
    const unlock = ɵlockScroll(document);
    expect(getComputedStyle(root).paddingRight).toBe('18px');
    unlock();
    expect(root.style.paddingRight).toBe('3px');
    root.style.paddingRight = '';
  });
});
