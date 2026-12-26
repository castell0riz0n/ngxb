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
  afterNextRender(() => isApple.set(/Mac|iPhone|iPad/.test(navigator.platform)));
  const keys = computed(() =>
    (shortcut()?.split('+').filter(Boolean) ?? []).map((key) =>
      key === 'Control' && isApple() ? 'Meta' : key,
    ),
  );

  const onKeydown = (event: KeyboardEvent) => {
    if (event.defaultPrevented || event.isComposing) return;
    const wanted = untracked(keys);
    const key = wanted.at(-1)!;
    const isHeld = (name: string) => wanted.slice(0, -1).includes(name);
    if (event.ctrlKey !== isHeld('Control') || event.metaKey !== isHeld('Meta')) return;
    if (event.altKey !== isHeld('Alt')) return;
    const isLatin = (name: string) => /^[a-z]$/i.test(name);
    // The letter of the key, where the keyboard has those of another language.
    const isLetter =
      isLatin(key) && !isLatin(event.key) && event.code === `Key${key.toUpperCase()}`;
    if (event.key.toLowerCase() !== key.toLowerCase() && !isLetter) return;
    // Other signs may need Shift on some keyboards.
    if ((isLatin(key) || wanted.length > 1) && event.shiftKey !== isHeld('Shift')) return;
    // Also where that is inside of a web component.
    const target = event.composedPath()[0] as HTMLElement;
    const isPlain = !event.ctrlKey && !event.metaKey && !event.altKey;
    if (isPlain && (target.isContentEditable || target.matches('input, textarea, select'))) return;
    run(event);
  };
  effect((onCleanup) => {
    if (!keys().length) return;
    document.addEventListener('keydown', onKeydown);
    onCleanup(() => document.removeEventListener('keydown', onKeydown));
  });

  return {
    aria: computed(() => keys().join('+') || null),
    label: computed(() =>
      isApple()
        ? keys()
            .map((key) => ({ Meta: '⌘', Shift: '⇧', Alt: '⌥' })[key] ?? key)
            .join('')
        : keys()
            .map((key) => (key === 'Control' ? 'Ctrl' : key))
            .join('+'),
    ),
  };
}
