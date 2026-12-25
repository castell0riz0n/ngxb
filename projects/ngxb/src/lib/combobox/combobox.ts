import { NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect,
  booleanAttribute,
  Component,
  computed,
  contentChild,
  DestroyRef,
  DOCUMENT,
  ElementRef,
  forwardRef,
  inject,
  input,
  linkedSignal,
  model,
  numberAttribute,
  output,
  signal,
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import {
  BsOverlayStackService,
  BsPlacement,
  ɵholdDisplay,
  ɵinjectBsConfig,
  ɵopenPopup,
  ɵtransitionsEnd,
} from '@whiteink/ngxb';
import { normalize } from './normalize';
import { BsOption } from './option';

export interface BsComboboxLabels {
  /** The button in a chip. */
  remove: (label: string) => string;
  removed: (label: string) => string;
  /** `maxItems` is reached. */
  full: (maxItems: number) => string;
  loading: string;
  noResults: string;
}

export interface BsComboboxConfig {
  /** Default `'bottom-start'`. */
  placement?: BsPlacement;
  labels?: Partial<BsComboboxLabels>;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    combobox?: BsComboboxConfig;
  }
}

const DEFAULT_LABELS: BsComboboxLabels = {
  remove: (label) => `Remove ${label}`,
  removed: (label) => `${label} removed`,
  full: (maxItems) => `No more than ${maxItems}`,
  loading: 'Loading…',
  noResults: 'No results',
};

interface Choice {
  value: unknown;
  label: string;
  isDisabled: boolean;
}

interface Row<T> extends Choice {
  option: T;
}

const optionalNumber = (value: unknown) => (value == null ? undefined : numberAttribute(value));

let lastId = 0;

/**
 * Chooses from a list of options: a button, or an input with `search`, `multiple` or `allowCustom`.
 * Focus stays on it while the arrow keys move through the options.
 */
@Component({
  selector: 'bs-combobox',
  exportAs: 'bsCombobox',
  imports: [NgTemplateOutlet],
  templateUrl: './combobox.html',
  styles: ':host { display: block; }',
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => BsCombobox), multi: true },
  ],
  host: {
    // They are for the control inside.
    '[attr.aria-label]': 'null',
    '[attr.aria-labelledby]': 'null',
    '[attr.aria-describedby]': 'null',
    '(focusout)': 'onFocusOut($event)',
  },
})
export class BsCombobox<T, V = T> implements ControlValueAccessor {
  readonly options = input<readonly T[]>([]);
  readonly optionLabel = input<(option: T) => string>(String);
  /** What `value` holds for an option. Must return the same each time, such as an id. */
  readonly optionValue = input<(option: T) => unknown>((option) => option);
  readonly optionDisabled = input<(option: T) => boolean>(() => false);
  /** The value of the chosen option or null, or with `multiple` an array of them. */
  readonly value = model<V>(null as V);

  /** Lets you type to find an option. */
  readonly search = input(false, { transform: booleanAttribute });
  readonly multiple = input(false, { transform: booleanAttribute });
  /** Also takes the text itself. Only for values that are strings. */
  readonly allowCustom = input(false, { transform: booleanAttribute });
  readonly maxItems = input(undefined, { transform: optionalNumber });
  /** Which options to show for a text. With `false`, always all: your code changes them itself. */
  readonly filter = input<false | ((option: T, query: string) => boolean)>();
  readonly loading = input(false, { transform: booleanAttribute });

  readonly disabled = input(false, { transform: booleanAttribute });
  /** Draws the red border. A form binds `invalid` itself, before anyone has touched the field. */
  readonly showInvalid = input(false, { transform: booleanAttribute });
  readonly size = input<'sm' | 'lg'>();
  readonly placeholder = input('');
  readonly placement = input<BsPlacement>();
  /** For the `for` of a label. */
  readonly inputId = input(`bs-combobox-${++lastId}`);
  readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });
  readonly ariaLabelledby = input<string | null>(null, { alias: 'aria-labelledby' });
  readonly ariaDescribedby = input<string | null>(null, { alias: 'aria-describedby' });

  /** What was typed, also when it becomes empty after a choice. */
  readonly searchChange = output<string>();

  private readonly config = ɵinjectBsConfig().combobox ?? {};
  protected readonly labels = { ...DEFAULT_LABELS, ...this.config.labels };
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly document = inject(DOCUMENT);
  private readonly stack = inject(BsOverlayStackService);
  protected readonly optionTemplate = contentChild(BsOption);
  private readonly anchor = viewChild.required<ElementRef<HTMLElement>>('anchor');
  private readonly control = viewChild<ElementRef<HTMLElement>>('control');
  private readonly menu = viewChild.required<ElementRef<HTMLElement>>('menu');
  private readonly chips = viewChildren<ElementRef<HTMLElement>>('chip');

  private readonly disabledByForm = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.disabledByForm());
  protected readonly isEditable = computed(
    () => this.search() || this.multiple() || this.allowCustom(),
  );

  private readonly all = computed(() => {
    const [label, value, isDisabled] = [
      this.optionLabel(),
      this.optionValue(),
      this.optionDisabled(),
    ];
    return this.options().map((option): Row<T> => ({
      option,
      value: value(option),
      label: label(option),
      isDisabled: isDisabled(option),
    }));
  });
  private readonly values = computed((): readonly unknown[] => {
    const value: unknown = this.value();
    if (this.multiple()) return Array.isArray(value) ? value : [];
    return value == null ? [] : [value];
  });
  /** Also remembers those whose option has gone since, which happens while searching. */
  protected readonly chosen = linkedSignal<
    { values: readonly unknown[]; all: readonly Choice[] },
    readonly Choice[]
  >({
    source: () => ({ values: this.values(), all: this.all() }),
    computation: ({ values, all }, previous) =>
      values.map(
        (value) =>
          all.find((choice) => Object.is(choice.value, value)) ??
          previous?.value.find((choice) => Object.is(choice.value, value)) ?? {
            value,
            label: String(value),
            isDisabled: false,
          },
      ),
  });
  private readonly isFull = computed(
    () => this.multiple() && this.values().length >= (this.maxItems() ?? Infinity),
  );

  /** What was typed since the last choice. */
  private readonly query = signal<string | null>(null);
  protected readonly text = computed(
    () => this.query() ?? (this.multiple() ? '' : (this.chosen()[0]?.label ?? '')),
  );
  private readonly matches = computed(() => {
    const query = this.query();
    const filter = this.filter();
    if (!query || filter === false) return this.all();
    if (filter) return this.all().filter(({ option }) => filter(option, query));
    const wanted = normalize(query);
    return this.all().filter(({ label }) => normalize(label).includes(wanted));
  });

  private readonly isWanted = signal(false);
  readonly isOpen = computed(() => {
    if (!this.isWanted() || this.isDisabled()) return false;
    // Where any text will do, it does not matter that nothing is found.
    return !this.allowCustom() || this.loading() || this.matches().length > 0;
  });
  /** What is in the menu. Stays as it is while the menu fades out. */
  protected readonly rows = linkedSignal<
    { isOpen: boolean; matches: readonly Row<T>[]; isLoading: boolean; query: string },
    { matches: readonly Row<T>[]; isLoading: boolean; query: string }
  >({
    source: () => ({
      isOpen: this.isOpen(),
      matches: this.matches(),
      isLoading: this.loading(),
      query: this.query() ?? '',
    }),
    computation: (now, previous) => (now.isOpen || !previous ? now : previous.value),
  });
  /** Until the menu has faded out. */
  protected readonly isDrawn = linkedSignal<boolean, boolean>({
    source: this.isOpen,
    computation: (isOpen, previous) => isOpen || (previous?.value ?? false),
  });

  private readonly active = signal<Choice | null>(null);
  protected readonly activeIndex = computed(() => {
    const active = this.active();
    if (!active || !this.isOpen()) return -1;
    return this.matches().findIndex(({ value }) => Object.is(value, active.value));
  });
  protected readonly menuId = computed(() => `${this.inputId()}-menu`);
  protected readonly activeId = computed(() => {
    const index = this.activeIndex();
    return index < 0 ? null : `${this.menuId()}-${index}`;
  });

  private readonly message = signal('');
  protected readonly status = computed(() => {
    if (!this.isOpen()) return this.message();
    if (this.loading()) return this.labels.loading;
    if (!this.matches().length) return this.labels.noResults;
    return this.isFull() ? this.labels.full(this.maxItems()!) : this.message();
  });
  /** The text of the label, which also names the options. */
  protected readonly labelText = signal<string | null>(null);

  private onChange: (value: V) => void = () => {};
  private onTouched: () => void = () => {};
  /** Stops everything that runs only while the menu is open. */
  private stop: (() => void) | null = null;
  /** Changes with every opening and closing, so that what waits for an older one can tell. */
  private run = 0;

  constructor() {
    afterRenderEffect(() => {
      const isOpen = this.isOpen();
      const isDisabled = this.isDisabled();
      untracked(() => {
        if (isOpen && !this.stop) this.show();
        else if (!isOpen && this.stop) this.hide();
        // Or it would open by itself once it is enabled again.
        if (isDisabled) this.close();
      });
    });
    afterRenderEffect(() => {
      const id = this.activeId();
      if (id) this.document.getElementById(id)?.scrollIntoView({ block: 'nearest' });
    });
    inject(DestroyRef).onDestroy(() => {
      this.run++;
      this.stop?.();
    });
  }

  open(): void {
    // Or an effect that opens it would do so again when someone closes it.
    untracked(() => {
      if (this.isOpen() || this.isDisabled()) return;
      this.message.set('');
      this.active.set(this.multiple() ? null : (this.chosen()[0] ?? null));
      this.isWanted.set(true);
    });
  }

  close(): void {
    this.isWanted.set(false);
  }

  focus(options?: FocusOptions): void {
    this.control()!.nativeElement.focus(options);
  }

  writeValue(value: V): void {
    this.value.set(value);
    // Also when the value stays the same: resetting a form must remove what was typed.
    this.setQuery(null);
  }

  registerOnChange(fn: (value: V) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabledByForm.set(isDisabled);
  }

  protected isChosen(value: unknown): boolean {
    return this.values().some((other) => Object.is(other, value));
  }

  protected isBlocked({ value, isDisabled }: Choice): boolean {
    return isDisabled || (this.isFull() && !this.isChosen(value));
  }

  protected choose(choice: Choice): void {
    const { value } = choice;
    if (this.isDisabled() || this.isBlocked(choice)) return;
    if (!this.multiple()) {
      if (!this.isChosen(value)) this.write([value]);
      this.close();
    } else if (this.isChosen(value)) {
      this.write(this.values().filter((other) => !Object.is(other, value)));
    } else {
      this.write([...this.values(), value]);
    }
    this.setQuery(null);
  }

  protected remove(choice: Choice, next: HTMLElement): void {
    if (this.isDisabled() || choice.isDisabled) return;
    // Before the chip goes, or focus would be lost with it.
    next.focus();
    this.write(this.values().filter((other) => !Object.is(other, choice.value)));
    this.message.set(this.labels.removed(choice.label));
  }

  /** Beside the input it would lose focus, and in Safari also with a press on a button. */
  protected onControlPress(event: Event): void {
    const isButton = (event.target as Element).closest('button');
    if (isButton || event.target === event.currentTarget) event.preventDefault();
  }

  protected onControlClick({ target }: Event): void {
    if ((target as Element).closest('.chip')) return;
    this.focus();
    this.open();
  }

  protected onButtonClick({ detail }: MouseEvent): void {
    // Safari does not focus a button that is clicked.
    this.focus();
    const active = this.matches()[this.activeIndex()];
    // Enter and Space also click.
    if (detail === 0 && active) this.choose(active);
    else if (this.isOpen()) this.close();
    else this.open();
  }

  protected onButtonKeydown(event: KeyboardEvent): void {
    if (this.moveActive(event) || !this.isOpen()) return;
    if (event.key !== 'Home' && event.key !== 'End') return;
    event.preventDefault();
    this.active.set(this.usable().at(event.key === 'Home' ? 0 : -1) ?? null);
  }

  protected onInput(event: Event): void {
    if ((event as InputEvent).isComposing) return;
    const text = (event.target as HTMLInputElement).value;
    this.setQuery(text);
    if (!text && !this.multiple() && this.values().length) this.write([]);
    this.open();
    this.active.set(null);
  }

  protected onInputKeydown(event: KeyboardEvent): void {
    // Safari ends the composing before this event, and then only the old key code tells.
    if (event.isComposing || event.keyCode === 229 || this.moveActive(event)) return;
    const input = event.target as HTMLInputElement;
    if (event.key === 'Enter') {
      const active = this.matches()[this.activeIndex()];
      const text = this.query()?.trim();
      if (active) this.choose(active);
      else if (this.allowCustom() && text) this.addText(text);
      else return;
    } else {
      const isAtStart = input.selectionStart === 0 && input.selectionEnd === 0;
      const isBack =
        event.key === 'Backspace' || (event.key === this.arrows().previous && !hasModifier(event));
      const last = this.chips().at(-1);
      if (!isBack || !isAtStart || !last) return;
      last.nativeElement.focus();
    }
    event.preventDefault();
  }

  protected onChipKeydown(event: KeyboardEvent, choice: Choice, index: number): void {
    if (hasModifier(event)) return;
    const chips = this.chips().map(({ nativeElement }) => nativeElement);
    const input = this.control()!.nativeElement;
    const { previous, next } = this.arrows();
    const { key } = event;
    if (key === 'Backspace' || key === 'Delete') {
      this.remove(choice, chips[index + 1] ?? chips[index - 1] ?? input);
    } else if (key === previous) (chips[index - 1] ?? chips[0]).focus();
    else if (key === next) (chips[index + 1] ?? input).focus();
    else if (key === 'Home') chips[0].focus();
    else if (key === 'End' || key === 'Escape') input.focus();
    else return;
    event.preventDefault();
  }

  protected onFocusOut({ relatedTarget }: FocusEvent): void {
    // Switching to another window also takes focus away, but the page still remembers it.
    const target = (relatedTarget as Node | null) ?? this.document.activeElement;
    if (this.host.contains(target)) return;
    const text = this.query()?.trim();
    if (text && this.allowCustom() && !this.multiple()) this.addText(text);
    this.setQuery(null);
    this.close();
    this.onTouched();
  }

  private addText(text: string): void {
    const choice = this.all().find(({ label }) => label === text) ?? {
      value: text,
      label: text,
      isDisabled: false,
    };
    if (!this.isChosen(choice.value)) return this.choose(choice);
    this.setQuery(null);
    if (!this.multiple()) this.close();
  }

  private write(values: readonly unknown[]): void {
    const value = (this.multiple() ? values : (values[0] ?? null)) as V;
    this.value.set(value);
    // Remembers the label now: what listens to the change may take the option away.
    this.chosen();
    this.onChange(value);
  }

  private setQuery(query: string | null): void {
    const before = this.query() ?? '';
    this.query.set(query);
    // The template misses a text that came and went before it was drawn.
    const control = this.control()?.nativeElement;
    if (query === null && control instanceof HTMLInputElement) control.value = this.text();
    if (before !== (query ?? '')) this.searchChange.emit(query ?? '');
  }

  /** Up and down open the menu, and then move through it. */
  private moveActive(event: KeyboardEvent): boolean {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step || hasModifier(event)) return false;
    event.preventDefault();
    const wasOpen = this.isOpen();
    this.open();
    const usable = this.usable();
    const active = this.active();
    const index = usable.findIndex(({ value }) => Object.is(value, active?.value));
    if (wasOpen || index < 0) {
      const next = index < 0 ? (step > 0 ? 0 : -1) : (index + step) % usable.length;
      this.active.set(usable.at(next) ?? null);
    }
    return true;
  }

  private usable(): readonly Row<T>[] {
    return this.matches().filter((row) => !this.isBlocked(row));
  }

  private arrows(): { previous: string; next: string } {
    return getComputedStyle(this.host).direction === 'rtl'
      ? { previous: 'ArrowRight', next: 'ArrowLeft' }
      : { previous: 'ArrowLeft', next: 'ArrowRight' };
  }

  private show(): void {
    this.run++;
    const { labels } = this.control()!.nativeElement as HTMLInputElement;
    this.labelText.set(labels?.[0]?.textContent?.trim() || null);
    const element = this.menu().nativeElement;
    const anchor = this.anchor().nativeElement;
    const fit = () => (element.style.minWidth = `${anchor.offsetWidth}px`);
    element.inert = false;
    element.style.display = '';
    element.classList.add('show');
    fit();
    this.stop = ɵopenPopup({
      anchor,
      element,
      stack: this.stack,
      placement: () => this.placement() ?? this.config.placement ?? 'bottom-start',
      gap: 2,
      onPlaced: fit,
      onEscape: () => this.close(),
      onPressOutside: ({ target }) => {
        if (!this.host.contains(target as Node)) this.close();
      },
    });
  }

  private hide(): void {
    const run = ++this.run;
    const element = this.menu().nativeElement;
    this.stop?.();
    this.stop = null;
    const letGo = ɵholdDisplay(element);
    element.classList.remove('show');
    // Nothing in it may be used while it fades out.
    element.inert = true;
    ɵtransitionsEnd(element).then(() => {
      if (run !== this.run) return;
      element.hidePopover();
      letGo();
      this.isDrawn.set(false);
    });
  }
}

const hasModifier = (event: KeyboardEvent) =>
  event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;
