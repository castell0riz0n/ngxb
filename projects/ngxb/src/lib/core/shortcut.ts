import {
  afterNextRender,
  computed,
  DOCUMENT,
  effect,
  inject,
  Signal,
  signal,
  untracked,
} from '@angular/core';

export interface ɵShortcut {
  /** For `aria-keyshortcuts`. */
  aria: Signal<string | null>;
  /** For a `<kbd>`, such as `Ctrl+K` or `⌘K`. */
  label: Signal<string>;
}

/** Other names for keys, in lower case. */
const ALIASES: Record<string, string> = {
  ctrl: 'Control',
  mod: 'Control',
  cmd: 'Meta',
  command: 'Meta',
  option: 'Alt',
  esc: 'Escape',
  del: 'Delete',
  return: 'Enter',
  space: ' ',
  plus: '+',
  up: 'ArrowUp',
  down: 'ArrowDown',
  left: 'ArrowLeft',
  right: 'ArrowRight',
};
const MODIFIERS = ['Control', 'Meta', 'Alt', 'Shift'];

/** The keys of `Control+K`, `mod+k` or `shift+?`, with the modifiers before the key itself. */
export function ɵreadShortcut(shortcut: string, isApple: boolean): string[] {
  return shortcut
    .split('+')
    .map((name) => name.trim())
    .filter(Boolean)
    .map((name) => {
      const known = MODIFIERS.find((modifier) => modifier.toLowerCase() === name.toLowerCase());
      const key = ALIASES[name.toLowerCase()] ?? known ?? name;
      return key === 'Control' && isApple ? 'Meta' : key;
    });
}

/** Whether an event is for these keys. */
export function ɵfitsShortcut(event: KeyboardEvent, wanted: readonly string[]): boolean {
  const key = wanted.at(-1);
  if (!key) return false;
  const isHeld = (name: string) => wanted.slice(0, -1).includes(name);
  if (event.ctrlKey !== isHeld('Control') || event.metaKey !== isHeld('Meta')) return false;
  if (event.altKey !== isHeld('Alt')) return false;
  const isLatin = (name: string) => /^[a-z]$/i.test(name);
  // The letter of the key, where the keyboard has those of another language.
  const isLetter = isLatin(key) && !isLatin(event.key) && event.code === `Key${key.toUpperCase()}`;
  if (event.key.toLowerCase() !== key.toLowerCase() && !isLetter) return false;
  // Other signs may need Shift on some keyboards.
  return !(isLatin(key) || wanted.length > 1) || event.shiftKey === isHeld('Shift');
}

/** Whether someone writes in a field, also in one inside of a web component. */
export function ɵisInField(event: KeyboardEvent): boolean {
  const target = event.composedPath()[0] as HTMLElement;
  return target.isContentEditable || !!target.matches?.('input, textarea, select');
}

/** For a `<kbd>`, such as `Ctrl+K` or `⌘K`. */
export function ɵwriteShortcut(keys: readonly string[], isApple: boolean): string {
  const names: Record<string, string> = isApple
    ? { Meta: '⌘', Shift: '⇧', Alt: '⌥', ' ': 'Space' }
    : { Control: 'Ctrl', ' ': 'Space' };
  return keys.map((key) => names[key] ?? key).join(isApple ? '' : '+');
}

export const ɵisApple = (window: Window): boolean =>
  /Mac|iPhone|iPad/.test(window.navigator.platform);

/**
 * Runs something for keys such as `Control+K`, which is ⌘K on a Mac, or `/`. One without a modifier
 * is left to the fields that people write in. Call in an injection context.
 */
export function ɵinjectShortcut(
  shortcut: () => string | undefined,
  run: (event: KeyboardEvent) => void,
): ɵShortcut {
  const document = inject(DOCUMENT);
  const isApple = signal(false);
  afterNextRender(() => isApple.set(ɵisApple(document.defaultView!)));
  const keys = computed(() => ɵreadShortcut(shortcut() ?? '', isApple()));

  const onKeydown = (event: KeyboardEvent) => {
    if (event.defaultPrevented || event.isComposing) return;
    if (!ɵfitsShortcut(event, untracked(keys))) return;
    const isPlain = !event.ctrlKey && !event.metaKey && !event.altKey;
    if (isPlain && ɵisInField(event)) return;
    run(event);
  };
  effect((onCleanup) => {
    if (!keys().length) return;
    document.addEventListener('keydown', onKeydown);
    onCleanup(() => document.removeEventListener('keydown', onKeydown));
  });

  return {
    aria: computed(() => keys().join('+') || null),
    label: computed(() => ɵwriteShortcut(keys(), isApple())),
  };
}
