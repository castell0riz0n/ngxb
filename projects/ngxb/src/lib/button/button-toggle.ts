import { Directive, model } from '@angular/core';
import { ɵinjectForcedColors } from '@whiteink/ngxb';

/** A button that stays pressed until the next click. */
@Directive({
  selector: 'button[bsButtonToggle]',
  host: {
    // Or it would submit a form around it.
    type: 'button',
    '[class.active]': 'pressed()',
    '[attr.aria-pressed]': 'pressed()',
    '(click)': 'pressed.set(!pressed())',
  },
})
export class BsButtonToggle {
  readonly pressed = model(false);

  constructor() {
    ɵinjectForcedColors();
  }
}
