import {
  afterRenderEffect,
  booleanAttribute,
  Directive,
  ElementRef,
  inject,
  input,
  numberAttribute,
} from '@angular/core';
import { ɵinjectLocale, ɵlisten, ɵtoPlainDigits } from '@whiteink/ngxb';

/**
 * Moves the focus here when the element comes onto the page, or when the condition becomes true.
 * Use it where people asked for something, and not when a page opens: screen readers would begin in
 * the middle. Dialogs of this library take `autofocus`.
 */
@Directive({ selector: '[bsAutoFocus]' })
export class BsAutoFocus {
  readonly bsAutoFocus = input(true, {
    transform: (value: unknown) => value === '' || booleanAttribute(value),
  });
  /** In milliseconds, such as until something has slid in. */
  readonly focusDelay = input(0, { transform: numberAttribute });
  /** Whether the text in the field is chosen, too. */
  readonly focusSelect = input(false, { transform: booleanAttribute });

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterRenderEffect((onCleanup) => {
      if (!this.bsAutoFocus()) return;
      const isSelecting = this.focusSelect();
      const timer = setTimeout(() => {
        host.focus();
        if (isSelecting) (host as Partial<HTMLInputElement>).select?.();
      }, this.focusDelay());
      onCleanup(() => clearTimeout(timer));
    });
  }
}

type Field = HTMLInputElement | HTMLTextAreaElement;

/** Tells forms of a change that did not come from people. */
const tell = (field: Field) => field.dispatchEvent(new Event('input', { bubbles: true }));

/**
 * Takes away the spaces around a text when people leave the field, or send the form with Enter. Works
 * with all kinds of forms.
 */
@Directive({ selector: 'input[bsTrim], textarea[bsTrim]' })
export class BsTrim {
  constructor() {
    const field = inject<ElementRef<Field>>(ElementRef).nativeElement;
    // `change` comes with Enter. Before the forms hear of it, which may take the value only then.
    ɵlisten(
      field,
      ['change', 'blur'],
      () => {
        const text = field.value.trim();
        if (text === field.value) return;
        field.value = text;
        tell(field);
      },
      { capture: true },
    );
  }
}

/**
 * Lets only digits into a field, of any script, however they come: typed, pasted or dropped. They
 * stay as they were typed. For codes and numbers of things. Amounts are better in `bsNumberInput`,
 * which gives a number. Needs `type="text"`.
 */
@Directive({
  selector: 'input[bsNumericOnly]',
  host: { '[attr.inputmode]': 'keyboard()' },
})
export class BsNumericOnly {
  /** Lets one decimal separator through: that of the language, or a point if it is not used for groups. */
  readonly allowDecimal = input(false, { transform: booleanAttribute });
  /** Lets a minus through at the start. */
  readonly allowNegative = input(false, { transform: booleanAttribute });
  private readonly separators = separatorsOf(ɵinjectLocale());

  constructor() {
    const field = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
    const clean = (event: Event) => {
      // Some keyboards still work on the text.
      if ((event as InputEvent).isComposing) return;
      const { value, selectionStart } = field;
      const text = this.clean(value);
      if (text === value) return;
      const caret = this.clean(value.slice(0, selectionStart ?? value.length)).length;
      field.value = text;
      if (field.ownerDocument.activeElement === field) field.setSelectionRange(caret, caret);
      if (event.type === 'compositionend') tell(field);
    };
    // Before the forms hear of it.
    field.addEventListener('input', clean, true);
    field.addEventListener('compositionend', clean, true);
  }

  protected keyboard(): string | null {
    // On iPhones, the others have no minus.
    if (this.allowNegative()) return null;
    return this.allowDecimal() ? 'decimal' : 'numeric';
  }

  private clean(text: string): string {
    let kept = '';
    let hasSeparator = !this.allowDecimal();
    for (const sign of text) {
      if (/\d/.test(ɵtoPlainDigits(sign))) kept += sign;
      else if (/[-−]/.test(sign) && !kept && this.allowNegative()) kept += sign;
      else if (!hasSeparator && this.separators.includes(sign)) {
        kept += sign;
        hasSeparator = true;
      }
    }
    return kept;
  }
}

function separatorsOf(locale: string): string[] {
  const parts = new Intl.NumberFormat(locale).formatToParts(12345.6);
  const of = (type: string) => parts.find((part) => part.type === type)?.value;
  return [of('decimal') ?? '.', ...(of('group') === '.' ? [] : ['.'])];
}
