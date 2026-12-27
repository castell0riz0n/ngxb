import { ɵfitsShortcut, ɵreadShortcut, ɵwriteShortcut } from './shortcut';

const press = (key: string, init: KeyboardEventInit = {}) =>
  new KeyboardEvent('keydown', { key, ...init });

describe('shortcuts', () => {
  it.each([
    ['Control+K', false, ['Control', 'K']],
    ['mod+k', true, ['Meta', 'k']],
    ['esc', false, ['Escape']],
    ['shift+?', false, ['Shift', '?']],
    ['ctrl+plus', false, ['Control', '+']],
  ] as const)('reads %s', (text, isApple, keys) =>
    expect(ɵreadShortcut(text, isApple)).toEqual(keys),
  );

  it.each([
    ['Control+K', press('k', { ctrlKey: true }), true],
    ['Control+K', press('K', { ctrlKey: true, shiftKey: true }), false],
    ['Control+K', press('ن', { ctrlKey: true, code: 'KeyK' }), true],
    ['shift+?', press('?', { shiftKey: true }), true],
    ['?', press('?', { shiftKey: true }), true],
    ['k', press('k', { metaKey: true }), false],
    ['', press('k'), false],
  ] as const)('%s fits', (text, event, fits) =>
    expect(ɵfitsShortcut(event, ɵreadShortcut(text, false))).toBe(fits),
  );

  it('writes them for people', () => {
    expect(ɵwriteShortcut(['Control', 'K'], false)).toBe('Ctrl+K');
    expect(ɵwriteShortcut(['Meta', 'Shift', 'K'], true)).toBe('⌘⇧K');
  });
});
