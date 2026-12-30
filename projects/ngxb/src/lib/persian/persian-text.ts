import { Directive, ElementRef, inject, input } from '@angular/core';
import { ɵcleanField } from '@whiteink/ngxb';
import { bsNormalizePersian } from './texts';

/**
 * Changes the letters that some keyboards write into the Persian ones, while people type or paste,
 * and the digits if you want. Works with all kinds of forms, and with `bsNumericOnly`.
 */
@Directive({ selector: 'input[bsPersianText], textarea[bsPersianText]' })
export class BsPersianText {
  /** `latn` for 0 to 9, `arabext` for ۰ to ۹. Without it, digits stay as they were typed. */
  readonly digits = input<'latn' | 'arabext'>();

  constructor() {
    const field = inject<ElementRef<HTMLInputElement | HTMLTextAreaElement>>(ElementRef);
    ɵcleanField(field.nativeElement, (text) => bsNormalizePersian(text, { digits: this.digits() }));
  }
}
