import {
  afterEveryRender,
  afterNextRender,
  computed,
  DestroyRef,
  Directive,
  DOCUMENT,
  effect,
  ElementRef,
  inject,
  input,
  numberAttribute,
  output,
  signal,
} from '@angular/core';
import { ɵinjectBsConfig } from '@whiteink/ngxb';

export interface BsSearchInputLabels {
  /** The button that empties the field. */
  clear: string;
  /** Read out while `loading`. */
  loading: string;
}

export interface BsSearchInputConfig {
  /** How long to wait for the next key, in milliseconds. Default 300. */
  debounce?: number;
  labels?: Partial<BsSearchInputLabels>;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    searchInput?: BsSearchInputConfig;
  }
}

/** Tells what someone searches for once they stop typing, and can be reached with a shortcut. */
@Directive({
  selector: 'input[bsSearchInput]',
  exportAs: 'bsSearchInput',
  host: {
    autocomplete: 'off',
    '[attr.aria-keyshortcuts]': 'ariaShortcut()',
    '(input)': 'onInput()',
    '(keydown)': 'onKeydown($event)',
  },
})
export class BsSearchInput {
  /** How long to wait for the next key, in milliseconds. Default 300. */
  readonly debounce = input(undefined, {
    transform: (value: unknown) => (value == null ? undefined : numberAttribute(value)),
  });
  /** Such as `Control+K`, which is ⌘K on a Mac, or `/`. It moves the focus here. */
  readonly shortcut = input<string>();
  /** The text, after the pause, or at once on Enter and when it is emptied. */
  readonly searchChange = output<string>();

  private readonly config = ɵinjectBsConfig().searchInput ?? {};
  private readonly input = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
  private readonly document = inject(DOCUMENT);
  private readonly text = signal('');
  readonly isEmpty = computed(() => !this.text());
  private readonly isApple = signal(false);
  private readonly keys = computed(() => {
    const keys = this.shortcut()?.split('+').filter(Boolean) ?? [];
    return keys.map((key) => (key === 'Control' && this.isApple() ? 'Meta' : key));
  });
  protected readonly ariaShortcut = computed(() => this.keys().join('+') || null);
  /** For a `<kbd>` beside the field. */
  readonly shortcutLabel = computed(() =>
    this.isApple()
      ? this.keys()
          .map((key) => ({ Meta: '⌘', Shift: '⇧', Alt: '⌥' })[key] ?? key)
          .join('')
      : this.keys()
          .map((key) => (key === 'Control' ? 'Ctrl' : key))
          .join('+'),
  );

  private timer: ReturnType<typeof setTimeout> | undefined;
  private last = '';

  constructor() {
    afterNextRender(() => {
      this.isApple.set(/Mac|iPhone|iPad/.test(navigator.platform));
    });
    // The app and its forms set the text in their own ways.
    afterEveryRender({
      earlyRead: () => {
        const { value } = this.input;
        // They know it then, unless it is how they write what someone is typing.
        if (value !== this.text() && !this.timer) this.last = value;
        this.text.set(value);
      },
    });
    effect((onCleanup) => {
      if (!this.keys().length) return;
      this.document.addEventListener('keydown', this.onShortcut);
      onCleanup(() => this.document.removeEventListener('keydown', this.onShortcut));
    });
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  /** Empties the field, as someone who deletes the text. */
  clear(): void {
    this.input.value = '';
    // For the form that it may belong to.
    this.input.dispatchEvent(new Event('input', { bubbles: true }));
    this.tell();
    this.input.focus();
  }

  protected onInput(): void {
    this.text.set(this.input.value);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.tell(), this.debounce() ?? this.config.debounce ?? 300);
  }

  protected onKeydown(event: KeyboardEvent): void {
    // Safari ends the composing before this event, and then only the old key code tells.
    if (event.isComposing || event.keyCode === 229) return;
    if (event.key === 'Enter') this.tell();
    // An empty one leaves Escape to the dialog around it.
    if (event.key !== 'Escape' || !this.input.value || this.input.readOnly) return;
    event.preventDefault();
    this.clear();
  }

  private tell(): void {
    clearTimeout(this.timer);
    this.timer = undefined;
    const { value } = this.input;
    if (value === this.last) return;
    this.last = value;
    this.searchChange.emit(value);
  }

  private readonly onShortcut = (event: KeyboardEvent) => {
    if (event.defaultPrevented || event.isComposing) return;
    const keys = this.keys();
    const key = keys.at(-1)!;
    const isHeld = (name: string) => keys.slice(0, -1).includes(name);
    if (event.ctrlKey !== isHeld('Control') || event.metaKey !== isHeld('Meta')) return;
    if (event.altKey !== isHeld('Alt')) return;
    const isLatin = (name: string) => /^[a-z]$/i.test(name);
    // The letter of the key, where the keyboard has those of another language.
    const isLetter =
      isLatin(key) && !isLatin(event.key) && event.code === `Key${key.toUpperCase()}`;
    if (event.key.toLowerCase() !== key.toLowerCase() && !isLetter) return;
    // Other signs may need Shift on some keyboards.
    if ((isLatin(key) || keys.length > 1) && event.shiftKey !== isHeld('Shift')) return;
    // Also where that is inside of a web component.
    const target = event.composedPath()[0] as HTMLElement;
    const isPlain = !event.ctrlKey && !event.metaKey && !event.altKey;
    if (isPlain && (target.isContentEditable || target.matches('input, textarea, select'))) return;
    // Behind a dialog it cannot be used, and a hidden one cannot take the focus.
    this.input.focus();
    if (this.document.activeElement !== this.input) return;
    event.preventDefault();
    this.input.select();
  };
}
