import { ɵcountText } from './count';

describe('ɵcountText', () => {
  it.each([
    ['', 0, 0],
    ['One, two.', 2, 9],
    ['می‌روم خانه', 2, 11 - 1],
    ['👨‍👩‍👧 é', 1, 3],
    ['## a - b', 2, 8],
    ['سلام world', 2, 10],
  ])('%s', (text, words, characters) => {
    expect(ɵcountText(text, 'fa')).toEqual({ words, characters });
  });

  it('is quick', () => {
    const start = performance.now();
    ɵcountText('A line with some words in it, and more.\n'.repeat(5000), 'en');
    expect(performance.now() - start).toBeLessThan(1500);
  });
});
