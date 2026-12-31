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
  ɵBsInnerField,
  BsOverlayStackService,
  BsPlacement,
  BsSheetOnMobile,
  ɵholdDisplay,
  ɵinjectBsConfig,
  ɵjoinFrame,
  ɵinjectForcedColors,
  ɵinjectSheetMode,
  ɵnormalize,
  ɵonFormReset,
  ɵopenPopup,
  ɵsheetAttribute,
  ɵtransitionsEnd,
} from '@whiteink/ngxb';
import { BsHighlight } from './highlight';
import {
  BsComboboxEmpty,
  BsComboboxLoading,
  BsComboboxTrigger,
  BsOption,
  BsOptionGroup,
} from './option';

export interface BsComboboxLabels {
  /** The button in a chip. */
  remove: (label: string) => string;
  removed: (label: string) => string;
  /** `maxItems` is reached. */
  full: (maxItems: number) => string;
  loading: string;
  noResults: string;
  /** The button of `clearable`. */
  clear: string;
  /** The row of `selectAll`. */
  selectAll: string;
  /** The chip for those that `maxChips` leaves out. */
  more: (count: number) => string;
  /** The field inside the menu. */
  search: string;
}

export interface BsComboboxConfig {
  /** Default `'bottom-start'`. */
  placement?: BsPlacement;
  panelClass?: string;
  itemClass?: string;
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
  clear: 'Clear',
  selectAll: 'Select all',
  more: (count) => `+${count} more`,
  search: 'Search',
};

interface Choice {
  value: unknown;
  label: string;
  isDisabled: boolean;
}

interface Row<T> extends Choice {
  /** The row for all of them has none. */
  option?: T;
}

interface Group<T> {
  name: string | null;
  /** The place of its first row among all rows. */
  start: number;
  rows: Row<T>[];
}

/** Stands for the row that chooses all. */
const ALL = Symbol();

/** What the other tags start with. Each is an input that can be bound all the same. */
const DEFAULTS: Record<string, { [name: string]: boolean | undefined }> = {
  'bs-select': { inPopup: true },
  'bs-multiselect': { inPopup: true, multiple: true, selectAll: true, checkboxes: true },
  'bs-autocomplete': { search: true, allowCustom: true, isText: true },
  'bs-tags-input': { multiple: true, allowCustom: true },
};

const optionalNumber = (value: unknown) => (value == null ? undefined : numberAttribute(value));

let lastId = 0;

/**
 * Chooses from a list of options: a button, or an input with `search`, `multiple` or `allowCustom`.
 * Focus stays on it while the arrow keys move through the options. The other tags are the same
 * thing with other defaults.
 */
@Component({
  selector: 'bs-combobox, bs-select, bs-multiselect, bs-autocomplete, bs-tags-input',
  exportAs: 'bsCombobox',
  imports: [ɵBsInnerField, BsHighlight, NgTemplateOutlet],
  templateUrl: './combobox.html',
  styles: `
    :host {
      display: block;
      /* Holds the hidden text, which would stick out of an app's scrolling part. */
      position: relative;
    }
    :host(.bs-combobox-clearable) {
      position: relative;
    }
    .btn-close {
      --bs-btn-close-size: 1rem;
      position: absolute;
      inset-block: 0;
      inset-inline-end: var(--bs-btn-input-padding-x);
      block-size: 1rem;
      margin-block: auto;
    }
    .combobox.bs-combobox-filled > .combobox-input,
    .combobox-control.bs-combobox-filled,
    .combobox-control.bs-combobox-filled > .combobox-toggle,
    .combobox-toggle.bs-combobox-filled {
      padding-inline-end: calc(var(--bs-btn-input-padding-x) + 1.5rem);
    }
    /* The button lies behind the chips, over all of the control, so that its arrow stays in the
       middle however many lines there are. */
    .combobox-control:has(> .combobox-toggle) {
      position: relative;
      isolation: isolate;
      padding-inline-end: calc(var(--bs-btn-input-padding-x) + 1.25rem);
    }
    .combobox-control.bs-combobox-filled:has(> .combobox-toggle) {
      padding-inline-end: calc(var(--bs-btn-input-padding-x) + 2.75rem);
    }
    .combobox-control > .chip {
      z-index: 1;
      max-inline-size: 100%;
    }
    .chip > span {
      overflow: hidden;
      text-overflow: ellipsis;
    }
    .combobox-control > .combobox-toggle {
      position: absolute;
      inset: 0;
      padding-block: 0;
      padding-inline: var(--bs-btn-input-padding-x);
      color: inherit;
      background: none;
      border: 0;
      outline: 0;
    }
    .bs-combobox-options {
      display: contents;
    }
    .check {
      pointer-events: none;
    }
  `,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => BsCombobox), multi: true },
  ],
  host: {
    // They are for the control inside.
    '[attr.aria-label]': 'null',
    '[attr.aria-labelledby]': 'null',
    '[attr.aria-describedby]': 'null',
    '[class.bs-combobox-clearable]': 'clearable()',
    '(focusout)': 'onFocusOut($event)',
  },
})
export class BsCombobox<T, V = T> implements ControlValueAccessor {
  private readonly config = ɵinjectBsConfig().combobox ?? {};
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly defaults = DEFAULTS[this.host.localName] ?? {};

  readonly options = input<readonly T[]>([]);
  readonly optionLabel = input<(option: T) => string>(String);
  /** What `value` holds for an option. Must return the same each time, such as an id. */
  readonly optionValue = input<(option: T) => unknown>((option) =>
    this.defaults['isText'] ? this.optionLabel()(option) : option,
  );
  readonly optionDisabled = input<(option: T) => boolean>(() => false);
  /** The value of the chosen option or null, or with `multiple` an array of them. */
  readonly value = model<V>(null as V);

  /** Lets you type to find an option. */
  readonly search = input(this.defaults['search'] ?? false, { transform: booleanAttribute });
  readonly multiple = input(this.defaults['multiple'] ?? false, { transform: booleanAttribute });
  /** Also takes the text itself. Only for values that are strings. */
  readonly allowCustom = input(this.defaults['allowCustom'] ?? false, {
    transform: booleanAttribute,
  });
  readonly maxItems = input(undefined, { transform: optionalNumber });
  /** Which options to show for a text. With `false`, always all: your code changes them itself. */
  readonly filter = input<false | ((option: T, query: string) => boolean)>();
  readonly loading = input(false, { transform: booleanAttribute });
  /** Where to type: in the control, or at the top of the menu. The control is then a button. */
  readonly searchIn = input<'control' | 'popup'>(this.defaults['inPopup'] ? 'popup' : 'control');
  /** The name of the group that an option belongs to. */
  readonly groupBy = input<(option: T) => string>();
  /** Shows a button that takes the value away. */
  readonly clearable = input(false, { transform: booleanAttribute });
  /** With `multiple`, a first row that chooses all, unless there is a `maxItems`. */
  readonly selectAll = input(this.defaults['selectAll'] ?? false, { transform: booleanAttribute });
  /** With `multiple`, a check box for each option in place of the mark. */
  readonly checkboxes = input(this.defaults['checkboxes'] ?? false, {
    transform: booleanAttribute,
  });
  /** How many chips to show. One more then tells how many are left. */
  readonly maxChips = input(undefined, { transform: optionalNumber });

  readonly disabled = input(false, { transform: booleanAttribute });
  /** Draws the red border. A form binds `invalid` itself, before anyone has touched the field. */
  readonly showInvalid = input(false, { transform: booleanAttribute });
  readonly size = input<'sm' | 'lg'>();
  readonly placeholder = input('');
  readonly placement = input<BsPlacement>();
  /** For the list that opens. */
  readonly panelClass = input(this.config.panelClass ?? '');
  /** For every option. */
  readonly itemClass = input(this.config.itemClass ?? '');
  /** Whether it opens as a sheet at the bottom of a small window. The search is then in there. */
  readonly sheetOnMobile = input<BsSheetOnMobile, unknown>('auto', { transform: ɵsheetAttribute });
  /** For the `for` of a label. */
  readonly inputId = input(`bs-combobox-${++lastId}`);
  readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });
  readonly ariaLabelledby = input<string | null>(null, { alias: 'aria-labelledby' });
  readonly ariaDescribedby = input<string | null>(null, { alias: 'aria-describedby' });
  /** With what a `bs-form-field` around it says. */
  protected readonly frame = ɵjoinFrame(this);

  /** What was typed, also when it becomes empty after a choice. */
  readonly searchChange = output<string>();

  protected readonly labels = { ...DEFAULT_LABELS, ...this.config.labels };
  private readonly document = inject(DOCUMENT);
  private readonly stack = inject(BsOverlayStackService);
  protected readonly optionTemplate = contentChild(BsOption);
  protected readonly groupTemplate = contentChild(BsOptionGroup);
  protected readonly emptyTemplate = contentChild(BsComboboxEmpty);
  protected readonly loadingTemplate = contentChild(BsComboboxLoading);
  protected readonly triggerTemplate = contentChild(BsComboboxTrigger);
  /** What stands around the control, if anything does. */
  private readonly box = viewChild<ElementRef<HTMLElement>>('box');
  private readonly control = viewChild<ElementRef<HTMLElement>>('control');
  private readonly menu = viewChild.required<ElementRef<HTMLElement>>('menu');
  private readonly chips = viewChildren<ElementRef<HTMLElement>>('chip');
  /** The one in the menu. */
  private readonly searchField = viewChild<ElementRef<HTMLInputElement>>('searchField');

  private readonly disabledByForm = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.disabledByForm());
  private readonly isSmall = ɵinjectSheetMode(this.sheetOnMobile);
  /** Does not change while it is open. */
  private readonly isSheet = linkedSignal<{ isSmall: boolean; isWanted: boolean }, boolean>({
    source: () => ({ isSmall: this.isSmall(), isWanted: this.isWanted() }),
    computation: (now, previous) => (now.isWanted && previous ? previous.value : now.isSmall),
  });
  private readonly hasPopupSearch = computed(() => this.isSheet() || this.searchIn() === 'popup');
  protected readonly isEditable = computed(
    () => !this.hasPopupSearch() && (this.search() || this.multiple() || this.allowCustom()),
  );
  protected readonly hasSearchField = computed(
    () =>
      this.hasPopupSearch() &&
      (this.search() ||
        this.allowCustom() ||
        // In a sheet: what someone could type into the control elsewhere.
        (this.multiple() && this.searchIn() === 'control')),
  );
  protected readonly hasChips = computed(
    () => this.multiple() && (this.isEditable() || !this.triggerTemplate()),
  );
  /** The value is the text itself, letter by letter. */
  protected readonly isText = computed(
    () => !!this.defaults['isText'] && this.allowCustom() && !this.multiple(),
  );

  private readonly all = computed(() => {
    const [label, value, isDisabled] = [
      this.optionLabel(),
      this.optionValue(),
      this.optionDisabled(),
    ];
    const rows = this.options().map((option): Row<T> => ({
      option,
      value: value(option),
      label: label(option),
      isDisabled: isDisabled(option),
    }));
    const groupBy = this.groupBy();
    if (!groupBy) return rows;
    const groups = new Map<string, Row<T>[]>();
    for (const row of rows) {
      const name = groupBy(row.option!);
      groups.set(name, [...(groups.get(name) ?? []), row]);
    }
    return [...groups.values()].flat();
  });
  private readonly values = computed((): readonly unknown[] => {
    const value: unknown = this.value();
    if (this.multiple()) return Array.isArray(value) ? value : [];
    return value == null || (value === '' && this.isText()) ? [] : [value];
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
  /** What was typed since the last choice. */
  private readonly query = signal<string | null>(null);
  protected readonly shownChips = computed(() => this.chosen().slice(0, this.maxChips()));
  protected readonly chosenOptions = computed(() =>
    this.chosen().flatMap((choice: Row<T>) => ('option' in choice ? [choice.option!] : [])),
  );
  protected readonly chosenText = computed(() =>
    this.chosen()
      .map(({ label }) => label)
      .join(', '),
  );
  protected readonly canClear = computed(
    () =>
      this.clearable() &&
      !this.isDisabled() &&
      (this.chosen().some(({ isDisabled }) => !isDisabled) || !!this.query()),
  );
  private readonly isFull = computed(
    () => this.multiple() && this.values().length >= (this.maxItems() ?? Infinity),
  );

  protected readonly text = computed(
    () =>
      this.query() ??
      (this.multiple() || (this.hasSearchField() && !this.isText())
        ? ''
        : (this.chosen()[0]?.label ?? '')),
  );
  private readonly matches = computed(() => {
    const query = this.query();
    const filter = this.filter();
    if (!query || filter === false) return this.all();
    if (filter) return this.all().filter(({ option }) => filter(option!, query));
    const wanted = ɵnormalize(query);
    return this.all().filter(({ label }) => ɵnormalize(label).includes(wanted));
  });
  /** What the arrow keys move through. */
  private readonly lines = computed((): readonly Row<T>[] => {
    const matches = this.matches();
    const hasAll = this.selectAll() && this.multiple() && this.maxItems() === undefined;
    if (!hasAll || !matches.some(({ isDisabled }) => !isDisabled)) return matches;
    return [{ value: ALL, label: this.labels.selectAll, isDisabled: false }, ...matches];
  });

  private readonly isWanted = signal(false);
  readonly isOpen = computed(() => {
    if (!this.isWanted() || this.isDisabled()) return false;
    // Where any text will do, it does not matter that nothing is found.
    const isOptional = this.allowCustom() && !this.hasSearchField();
    return !isOptional || this.loading() || this.matches().length > 0;
  });
  /** What is in the menu. Stays as it is while the menu fades out. */
  protected readonly rows = linkedSignal<
    { isOpen: boolean; lines: readonly Row<T>[]; isLoading: boolean; query: string },
    { lines: readonly Row<T>[]; isLoading: boolean; query: string }
  >({
    source: () => ({
      isOpen: this.isOpen(),
      lines: this.lines(),
      isLoading: this.loading(),
      query: this.query() ?? '',
    }),
    computation: (now, previous) => (now.isOpen || !previous ? now : previous.value),
  });
  protected readonly ALL = ALL;
  protected readonly groups = computed(() => {
    const groupBy = this.groupBy();
    const groups: Group<T>[] = [];
    this.rows().lines.forEach((row, start) => {
      const name = groupBy && row.value !== ALL ? groupBy(row.option!) : null;
      const last = groups.at(-1);
      if (last?.name === name) last.rows.push(row);
      else groups.push({ name, start, rows: [row] });
    });
    return groups;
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
    return this.lines().findIndex(({ value }) => Object.is(value, active.value));
  });
  protected readonly menuId = computed(() => `${this.inputId()}-menu`);
  /** With a field in the menu, the options have an element of their own. */
  protected readonly listId = computed(
    () => this.menuId() + (this.hasSearchField() ? '-options' : ''),
  );
  protected readonly activeId = computed(() => {
    const index = this.activeIndex();
    return index < 0 ? null : `${this.menuId()}-${index}`;
  });

  private readonly message = signal('');
  protected readonly status = computed(() => {
    if (!this.isOpen()) return this.message();
    if (this.loading()) return this.labels.loading;
    if (!this.matches().length && !this.allowCustom()) return this.labels.noResults;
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
    ɵinjectForcedColors();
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
    ɵonFormReset(() => {
      const control = this.control()?.nativeElement;
      if (control instanceof HTMLInputElement) control.value = this.text();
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
    if (value === ALL) {
      return this.matches().every((row) => row.isDisabled || this.isChosen(row.value));
    }
    return this.values().some((other) => Object.is(other, value));
  }

  protected isBlocked({ value, isDisabled }: Choice): boolean {
    return isDisabled || (this.isFull() && !this.isChosen(value));
  }

  protected choose(choice: Choice): void {
    const { value } = choice;
    if (this.isDisabled() || this.isBlocked(choice)) return;
    if (value === ALL) return this.toggleAll();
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

  /** Leaves what is disabled as it is, and what the search has hidden. */
  private toggleAll(): void {
    const all = this.matches().flatMap(({ value, isDisabled }) => (isDisabled ? [] : [value]));
    const others = this.values().filter((value) => !all.some((other) => Object.is(other, value)));
    this.write(this.isChosen(ALL) ? others : [...others, ...all]);
  }

  protected clear(): void {
    this.focus();
    const fixed = this.chosen().filter(({ isDisabled }) => isDisabled);
    this.setQuery(null);
    this.write(fixed.map(({ value }) => value));
  }

  protected remove(choice: Choice, next = this.control()!.nativeElement): void {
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
    // The button beside the chips has a listener of its own.
    if ((target as Element).closest('[role=group], .combobox-toggle')) return;
    this.focus();
    this.open();
  }

  protected onButtonClick({ detail }: MouseEvent): void {
    // Safari does not focus a button that is clicked.
    this.focus();
    const active = this.lines()[this.activeIndex()];
    // Enter and Space also click.
    if (detail === 0 && active) this.choose(active);
    else if (this.isOpen()) this.close();
    else this.open();
  }

  protected onButtonKeydown(event: KeyboardEvent): void {
    if (this.moveActive(event) || this.enterChips(event) || !this.isOpen()) return;
    if (event.key !== 'Home' && event.key !== 'End') return;
    event.preventDefault();
    this.active.set(this.usable().at(event.key === 'Home' ? 0 : -1) ?? null);
  }

  protected onInput(event: Event): void {
    if ((event as InputEvent).isComposing) return;
    const text = (event.target as HTMLInputElement).value;
    this.setQuery(text);
    if (this.isText()) this.write([text]);
    else if (!text && !this.multiple() && !this.hasSearchField() && this.values().length) {
      this.write([]);
    }
    this.open();
    this.active.set(null);
  }

  protected onInputKeydown(event: KeyboardEvent): void {
    // Safari ends the composing before this event, and then only the old key code tells.
    if (event.isComposing || event.keyCode === 229 || this.moveActive(event)) return;
    const input = event.target as HTMLInputElement;
    if (event.key === 'Enter') {
      const active = this.lines()[this.activeIndex()];
      const text = this.query()?.trim();
      if (active) this.choose(active);
      else if (this.allowCustom() && text) this.addText(text);
      // In the menu it must not submit the form.
      else if (!this.hasSearchField()) return;
      else if (this.isText()) this.close();
    } else {
      const isAtStart = input.selectionStart === 0 && input.selectionEnd === 0;
      if (isAtStart && !this.hasSearchField()) this.enterChips(event);
      return;
    }
    event.preventDefault();
  }

  private enterChips(event: KeyboardEvent): boolean {
    const isBack =
      event.key === 'Backspace' || (event.key === this.arrows().previous && !hasModifier(event));
    const last = this.chips().at(-1);
    if (!isBack || !last) return false;
    event.preventDefault();
    last.nativeElement.focus();
    return true;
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

  /** Neither a press in the menu nor Tab must take focus from the control, but the field may. */
  protected onMenuPress(event: Event): void {
    if (event.target !== this.searchField()?.nativeElement) event.preventDefault();
  }

  protected onFocusOut({ relatedTarget }: FocusEvent): void {
    // Switching to another window also takes focus away, but the page still remembers it.
    const target = (relatedTarget as Node | null) ?? this.document.activeElement;
    if (this.host.contains(target)) return;
    this.keepText();
    this.setQuery(null);
    this.close();
    this.onTouched();
  }

  /** Leaving is as good as Enter for a text that may be the value. */
  private keepText(): void {
    const text = this.query()?.trim();
    if (text && this.allowCustom() && !this.multiple()) this.addText(text);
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
    const value = (this.multiple() ? values : (values[0] ?? (this.isText() ? '' : null))) as V;
    this.value.set(value);
    // Remembers the label now: what listens to the change may take the option away.
    this.chosen();
    this.onChange(value);
  }

  private setQuery(query: string | null): void {
    const before = this.query() ?? '';
    this.query.set(query);
    // The template misses a text that came and went before it was drawn.
    const field = this.searchField()?.nativeElement ?? this.control()?.nativeElement;
    if (query === null && field instanceof HTMLInputElement) field.value = this.text();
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
    return this.lines().filter((row) => !this.isBlocked(row));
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
    const anchor = (this.box() ?? this.control()!).nativeElement;
    const isSheet = this.isSheet();
    const fit = () => (element.style.minWidth = isSheet ? '' : `${anchor.offsetWidth}px`);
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
      isSheet,
      onPlaced: fit,
      onEscape: () => this.close(),
      onPressOutside: ({ target }) => {
        if (this.host.contains(target as Node)) return;
        this.keepText();
        this.close();
      },
    });
    this.searchField()?.nativeElement.focus({ preventScroll: true });
  }

  private hide(): void {
    const run = ++this.run;
    const element = this.menu().nativeElement;
    this.stop?.();
    this.stop = null;
    if (element.contains(this.document.activeElement)) this.focus();
    if (this.hasSearchField()) this.setQuery(null);
    const letGo = ɵholdDisplay(element);
    element.classList.remove('show');
    // Nothing in it may be used while it fades out.
    element.inert = true;
    ɵtransitionsEnd(element).then(() => {
      if (run !== this.run) return;
      element.hidePopover();
      letGo();
      // Someone may have opened it again just now, and `show` comes with the next drawing.
      this.isDrawn.set(this.isOpen());
    });
  }
}

const hasModifier = (event: KeyboardEvent) =>
  event.altKey || event.ctrlKey || event.metaKey || event.shiftKey;
