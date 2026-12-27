import { Directive } from '@angular/core';

let lastId = 0;

/**
 * An `id` for a field that a component draws for itself. Browsers warn about fields without one,
 * and a `name` would send the field with the form of the app.
 */
@Directive({ selector: '[bsInnerField]', host: { '[id]': 'id' } })
export class ɵBsInnerField {
  protected readonly id = `bs-inner-field-${lastId++}`;
}
