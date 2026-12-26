import { Listbox, Option } from '@angular/aria/listbox';
import {
  afterRenderEffect,
  booleanAttribute,
  computed,
  contentChildren,
  Directive,
  ElementRef,
  forwardRef,
  inject,
  input,
  model,
  signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { ɵELEMENT_DIRECTIONALITY, ɵsetInput } from '@whiteink/ngxb/aria';
import { ɵinjectForcedColors } from '@whiteink/ngxb';

/** One option of a list. */
@Directive({
  selector: '[bsListboxOption]',
  hostDirectives: [
    { directive: Option, inputs: ['value: bsListboxOption', 'id', 'disabled', 'label'] },
  ],
  host: {
    class: 'list-group-item list-group-item-action',
    '[class.active]': 'aria.selected()',
    '[class.disabled]': 'aria.disabled() || listbox.isDisabled()',
  },
})
export class BsListboxOption<V> {
  /** @internal */
  readonly aria = inject<Option<V>>(Option);
  protected readonly listbox = inject(forwardRef(() => BsListbox));
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private text?: string;

  /**
   * The text is what typing looks for, unless there is a label.
   * @internal
   */
  readText(): void {
    if (this.aria.label() !== this.text) return;
    this.text = this.element.textContent.trim();
    ɵsetInput(this.aria.label, this.text);
  }
}

/** A list in the page to choose from. */
@Directive({
  selector: '[bsListbox]',
  exportAs: 'bsListbox',
  hostDirectives: [
    {
      directive: Listbox,
      inputs: ['id', 'multi', 'orientation', 'wrap', 'softDisabled', 'readonly', 'typeaheadDelay'],
    },
  ],
  providers: [
    ɵELEMENT_DIRECTIONALITY,
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => BsListbox), multi: true },
  ],
  host: {
    class: 'list-group',
    '[class.list-group-horizontal]': "aria.orientation() === 'horizontal'",
    '(focusin)': 'readTexts()',
    '(focusout)': 'onFocusout($event)',
    '(click)': 'take()',
    '(keydown)': 'take()',
  },
})
export class BsListbox<V> implements ControlValueAccessor {
  /** The chosen option, or `null`. With `multi`, an array. */
  readonly value = model<V | readonly V[] | null>(null);
  readonly disabled = input(false, { transform: booleanAttribute });

  protected readonly aria = inject<Listbox<V>>(Listbox);
  private readonly options = contentChildren<BsListboxOption<V>>(BsListboxOption, {
    descendants: true,
  });
  private readonly isDisabledByForm = signal(false);
  /** @internal */
  readonly isDisabled = computed(() => this.disabled() || this.isDisabledByForm());

  private readonly values = computed<readonly V[]>(() => {
    const value = this.value();
    if (this.aria.multi()) return (value as readonly V[] | null) ?? [];
    return value == null ? [] : [value as V];
  });
  /** The chosen values that have an option. Angular Aria drops the others from its own value. */
  private readonly known = computed(() => {
    const all = this.options().map(({ aria }) => aria.value());
    return this.values().filter((value) => all.includes(value));
  });

  private onChange: (value: V | readonly V[] | null) => void = () => {};
  private onTouched: () => void = () => {};

  constructor() {
    ɵinjectForcedColors();
    // Or the first option would be chosen at the start, and every one the arrows pass.
    ɵsetInput(this.aria.selectionMode, 'explicit');
    afterRenderEffect(() => {
      ɵsetInput(this.aria.disabled, this.isDisabled());
      this.aria.value.set([...this.known()]);
    });
  }

  writeValue(value: V | readonly V[] | null): void {
    this.value.set(value);
  }

  registerOnChange(onChange: (value: V | readonly V[] | null) => void): void {
    this.onChange = onChange;
  }

  registerOnTouched(onTouched: () => void): void {
    this.onTouched = onTouched;
  }

  setDisabledState(isDisabled: boolean): void {
    this.isDisabledByForm.set(isDisabled);
  }

  protected readTexts(): void {
    for (const option of this.options()) option.readText();
  }

  protected onFocusout({ currentTarget, relatedTarget }: FocusEvent): void {
    if (!(currentTarget as Element).contains(relatedTarget as Element | null)) this.onTouched();
  }

  /** Takes over what a click or a key has just changed. */
  protected take(): void {
    const known = this.known();
    const next = this.aria.value();
    if (next.length === known.length && next.every((value, index) => value === known[index])) {
      return;
    }
    const unknown = this.values().filter((value) => !known.includes(value));
    const value = this.aria.multi() ? [...unknown, ...next] : (next[0] ?? null);
    this.value.set(value);
    this.onChange(value);
  }
}
