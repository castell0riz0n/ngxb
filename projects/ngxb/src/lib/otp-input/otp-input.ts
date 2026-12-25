import {
  afterRenderEffect,
  booleanAttribute,
  computed,
  DestroyRef,
  Directive,
  DOCUMENT,
  ElementRef,
  forwardRef,
  HostAttributeToken,
  inject,
  input,
  model,
  numberAttribute,
  output,
  untracked,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { ɵtoPlainDigits } from '@whiteink/ngxb';

const NOT_ALLOWED = {
  numeric: /[^0-9]/g,
  alphanumeric: /[^A-Za-z0-9]/g,
  alpha: /[^A-Za-z]/g,
};

const optionalNumber = (value: unknown) => (value == null ? undefined : numberAttribute(value));

const MASK = '•';
const SEPARATOR = '·';

/**
 * A field for a code, drawn as one box for each character. It stays one field for screen readers,
 * password managers and codes from a message. Goes on an `input` in an element with the class
 * `otp`.
 */
@Directive({
  selector: 'input[bsOtpInput]',
  exportAs: 'bsOtpInput',
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => BsOtpInput), multi: true },
  ],
  host: {
    class: 'otp-input',
    // A code reads from left to right in every language.
    dir: 'ltr',
    spellcheck: 'false',
    autocomplete: 'one-time-code',
    '[attr.inputmode]': 'characters() === "numeric" ? "numeric" : "text"',
    '[attr.maxlength]': 'size()',
    '(beforeinput)': 'onBeforeInput($event)',
    '(input)': 'onInput($event)',
    '(compositionend)': 'onInput()',
    '(paste)': 'onPaste($event)',
    '(keydown)': 'onKeydown($event)',
    '(click)': 'onClick($event)',
    '(focus)': 'goTo(firstEmpty())',
    '(blur)': 'draw(); onTouched()',
    '(document:selectionchange)': 'draw()',
    '(document:reset)': 'onReset($event)',
  },
})
export class BsOtpInput implements ControlValueAccessor {
  /** The characters so far, without anything that is not allowed. */
  readonly value = model('');
  /** How many characters. If left out, the `maxlength` of the input, or 6. */
  readonly length = input(undefined, { transform: optionalNumber });
  /** Puts a mark between groups of these sizes. The last size is used for the rest. */
  readonly groups = input<readonly number[]>([]);
  /** Draws dots. Only what is drawn: the input still holds the code as text. */
  readonly mask = input(false, { transform: booleanAttribute });
  readonly characters = input<'numeric' | 'alphanumeric' | 'alpha'>('numeric');

  /** The code, whenever someone has entered the last character that was missing. */
  readonly completed = output<string>();

  private readonly input = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
  private readonly document = inject(DOCUMENT);
  private readonly maxLength = numberAttribute(
    inject(new HostAttributeToken('maxlength'), { optional: true }),
    6,
  );
  protected readonly size = computed(() => this.length() ?? this.maxLength);

  /**
   * Whether someone has just completed the code. Told only after drawing: if the page empties the
   * code before that, Angular sees no change, and the old one stays here.
   */
  private isEntered = false;
  /** Phones let people type a code as if it were a word, and end that only later. */
  private isComposing = false;
  private isInForm = false;
  private slots: HTMLElement[] = [];
  private onChange: (value: string) => void = () => {};
  protected onTouched: () => void = () => {};

  constructor() {
    const container = this.document.createElement('div');
    container.className = 'otp-slots';
    container.ariaHidden = 'true';
    container.dir = 'ltr';
    inject(DestroyRef).onDestroy(() => container.remove());
    afterRenderEffect(() => {
      container.replaceChildren(...this.createParts());
      if (container.isConnected) return;
      this.input.after(container);
      container.parentElement!.classList.add('otp-rendered');
    });
    afterRenderEffect(() => {
      const value = this.clean(this.value());
      this.value.set(value);
      const { input } = this;
      // What a keyboard is composing is left alone, unless the page has set something else.
      const isSame = this.isComposing ? this.clean(input.value) === value : input.value === value;
      if (!isSame) input.value = value;
      this.size();
      this.groups();
      this.mask();
      this.draw();
      if (!this.isEntered) return;
      this.isEntered = false;
      // The page may have emptied it already.
      if (value.length === this.size()) untracked(() => this.completed.emit(value));
    });
  }

  writeValue(value: string | null): void {
    this.value.set(this.clean(value ?? ''));
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
    this.isInForm = true;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.input.disabled = isDisabled;
  }

  protected onBeforeInput(event: InputEvent): void {
    const { inputType, data, isComposing } = event;
    if (inputType !== 'insertText' || isComposing || data?.length !== 1) return;
    const { selectionStart, selectionEnd } = this.input;
    if (!this.clean(data)) event.preventDefault();
    // Takes the place of what is there, instead of moving it on.
    else if (selectionStart === selectionEnd) this.select(selectionStart ?? 0);
  }

  protected onInput(event?: Event): void {
    this.isComposing = !!(event as InputEvent | undefined)?.isComposing;
    const { value, selectionStart } = this.input;
    const clean = this.clean(value);
    if (!this.isComposing) {
      if (clean !== value) this.input.value = clean;
      if (this.isFocused()) this.select(this.clean(value.slice(0, selectionStart ?? 0)).length);
    }
    this.commit(clean);
  }

  protected onPaste(event: ClipboardEvent): void {
    const { input } = this;
    if (input.readOnly || !event.clipboardData) return;
    // The browser would cut it to the length first, and then lose a code among other characters.
    event.preventDefault();
    const pasted = this.clean(event.clipboardData.getData('text'));
    if (!pasted) return;
    if (pasted.length === this.size()) input.select();
    const start = input.selectionStart ?? 0;
    // Takes the place of what is there, as typing does.
    const end = Math.max(input.selectionEnd ?? 0, start + pasted.length);
    input.setRangeText(pasted, start, Math.min(end, input.value.length), 'end');
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }

  /**
   * Goes from box to box. By itself, a selected one would only lose its selection, and Safari
   * then takes no more characters when the code is full.
   */
  protected onKeydown(event: KeyboardEvent): void {
    const { key, isComposing, shiftKey, altKey, ctrlKey, metaKey } = event;
    if (isComposing || shiftKey || altKey || ctrlKey || metaKey) return;
    if (key !== 'ArrowLeft' && key !== 'ArrowRight') return;
    const { selectionStart, selectionEnd } = this.input;
    const start = selectionStart ?? 0;
    if ((selectionEnd ?? start) - start > 1) return;
    event.preventDefault();
    const next = key === 'ArrowLeft' ? start - 1 : start + 1;
    this.select(Math.max(0, Math.min(next, this.firstEmpty())));
  }

  /** The text of the input is not where the boxes are. */
  protected onClick({ clientX }: MouseEvent): void {
    const index = this.slots.findIndex((slot) => clientX <= slot.getBoundingClientRect().right);
    this.goTo(index < 0 ? this.firstEmpty() : Math.min(index, this.firstEmpty()));
  }

  protected onReset({ target }: Event): void {
    if (target !== this.input.form) return;
    // The browser empties the input after this event, whatever the value is.
    setTimeout(() => {
      if (this.isInForm) this.input.value = this.value();
      this.commit(this.clean(this.input.value));
    });
  }

  protected firstEmpty(): number {
    return this.input.value.length;
  }

  protected goTo(index: number): void {
    const { value } = this.input;
    this.select(index);
    // Safari selects something else right after a focus or a click.
    setTimeout(() => {
      if (this.isFocused() && this.input.value === value) this.select(index);
    });
  }

  /** Marks a box. A filled one is selected, so that typing replaces it. */
  private select(index: number): void {
    const start = Math.min(index, this.size() - 1);
    this.input.setSelectionRange(start, start + 1);
    this.draw();
  }

  protected draw(): void {
    const { value, placeholder, selectionStart, selectionEnd } = this.input;
    const isFocused = this.isFocused();
    const start = selectionStart ?? 0;
    const end = selectionEnd ?? start;
    const active = Math.min(start, this.size() - 1);
    this.slots.forEach((slot, index) => {
      const character = value[index];
      const text = character ? (this.mask() ? MASK : character) : value ? '' : placeholder[index];
      slot.textContent = text ?? '';
      const isSelected = isFocused && end - start > 1 && index >= start && index < end;
      slot.classList.toggle('otp-slot-filled', !!character);
      slot.classList.toggle('otp-slot-active', isFocused && index === active);
      slot.classList.toggle('otp-slot-selected', isSelected);
    });
  }

  private commit(value: string): void {
    if (value !== this.value()) {
      this.value.set(value);
      this.onChange(value);
      this.isEntered = value.length === this.size();
    }
    this.draw();
  }

  private clean(text: string): string {
    return ɵtoPlainDigits(text).replace(NOT_ALLOWED[this.characters()], '').slice(0, this.size());
  }

  private isFocused(): boolean {
    return this.document.activeElement === this.input;
  }

  private createParts(): HTMLElement[] {
    const create = (className: string, text = '') => {
      const element = this.document.createElement('div');
      element.className = className;
      element.textContent = text;
      return element;
    };
    this.slots = Array.from({ length: this.size() }, () => create('otp-slot'));
    const parts = [...this.slots];
    const groups = this.groups();
    let end = 0;
    for (let i = 0; groups.length; i++) {
      end += Math.max(1, groups[Math.min(i, groups.length - 1)]);
      if (end >= this.size()) break;
      parts.splice(end + i, 0, create('otp-separator', SEPARATOR));
    }
    return parts;
  }
}
