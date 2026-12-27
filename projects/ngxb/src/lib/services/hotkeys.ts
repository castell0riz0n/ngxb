import { computed, DestroyRef, ElementRef, inject, Service, Signal, signal } from '@angular/core';
import {
  ɵBsBrowser,
  ɵcallerDestroyRef,
  ɵfitsShortcut,
  ɵisApple,
  ɵisInField,
  ɵlisten,
  ɵreadShortcut,
  ɵwriteShortcut,
} from '@whiteink/ngxb';

export interface BsHotkey {
  /**
   * Such as `Control+K` or `mod+k`, which are ⌘K on a Mac, `esc`, `shift+?`, or a sequence such as
   * `g i`.
   */
  keys: string;
  /** What it does, for a list of the shortcuts. */
  description?: string;
  /** Under which title it stands in such a list. */
  group?: string;
  /** Also while someone writes in a field. Default false. */
  allowInInputs?: boolean;
  /** Keeps the browser from doing what it does with these keys. Default true. */
  preventDefault?: boolean;
  /** Only while the focus is in this element. Without it, the whole page counts. */
  within?: Element | ElementRef<Element>;
}

export interface BsRegisteredHotkey extends BsHotkey {
  /** For a `<kbd>`, such as `Ctrl+K`, `⌘K` or `g i`. */
  label: string;
}

interface Entry {
  hotkey: BsHotkey;
  run: (event: KeyboardEvent) => void;
}

/** How long people may take between the keys of a sequence, in milliseconds. */
const PAUSE = 1000;

/** Shortcuts for the keyboard. Of several for the same keys, the last one counts. */
@Service()
export class BsHotkeysService {
  private readonly browser = inject(ɵBsBrowser);
  private readonly entries = signal<readonly Entry[]>([]);
  private readonly isApple = this.browser.watch(false, ɵisApple, () => {});
  private pressed: KeyboardEvent[] = [];

  readonly shortcuts: Signal<readonly BsRegisteredHotkey[]> = computed(() =>
    this.entries().map(({ hotkey }) => ({
      ...hotkey,
      label: this.steps(hotkey)
        .map((step) => ɵwriteShortcut(step, this.isApple()))
        .join(' '),
    })),
  );

  constructor() {
    const { window, document } = this.browser;
    if (!window) return;
    const end = ɵlisten(document, ['keydown'], (event) => this.onKeydown(event as KeyboardEvent));
    inject(DestroyRef).onDestroy(end);
  }

  /**
   * Gives back the function that ends it. In an injection context, or with a `destroyRef`, it also
   * ends by itself with the component.
   */
  register(
    hotkey: BsHotkey,
    run: (event: KeyboardEvent) => void,
    destroyRef: DestroyRef | null = ɵcallerDestroyRef(),
  ): () => void {
    const entry = { hotkey, run };
    this.entries.update((entries) => [...entries, entry]);
    const end = () => this.entries.update((entries) => entries.filter((it) => it !== entry));
    destroyRef?.onDestroy(end);
    return end;
  }

  /** The same as `shortcuts()`. */
  getRegisteredShortcuts(): readonly BsRegisteredHotkey[] {
    return this.shortcuts();
  }

  private steps({ keys }: BsHotkey): string[][] {
    return keys
      .trim()
      .split(/\s+/)
      .map((step) => ɵreadShortcut(step, this.isApple()));
  }

  private onKeydown(event: KeyboardEvent): void {
    if (event.defaultPrevented || event.isComposing) return;
    // On their way to a shortcut.
    if (['Control', 'Shift', 'Alt', 'Meta', 'AltGraph'].includes(event.key)) return;
    const last = this.pressed.at(-1);
    if (last && event.timeStamp - last.timeStamp > PAUSE) this.pressed = [];
    if (!event.repeat) this.pressed = [...this.pressed.slice(-4), event];
    const isInField = ɵisInField(event);
    const path = event.composedPath();
    const pressed = event.repeat ? [event] : this.pressed;

    let found: { entry: Entry; length: number } | undefined;
    for (const entry of this.entries()) {
      const { allowInInputs, within } = entry.hotkey;
      if (isInField && !allowInInputs) continue;
      if (within && !path.includes('nativeElement' in within ? within.nativeElement : within))
        continue;
      const steps = this.steps(entry.hotkey);
      const last = pressed.slice(-steps.length);
      if (last.length < steps.length || !steps.every((step, i) => ɵfitsShortcut(last[i], step)))
        continue;
      if (steps.length >= (found?.length ?? 0)) found = { entry, length: steps.length };
    }
    if (!found) return;
    if (found.entry.hotkey.preventDefault ?? true) event.preventDefault();
    // Held down, it would save the page many times.
    if (event.repeat) return;
    this.pressed = [];
    found.entry.run(event);
  }
}
