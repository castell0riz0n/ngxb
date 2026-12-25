import { Directive, inject, input, TemplateRef } from '@angular/core';

/** What an option template can use. */
export interface BsOptionContext<T = unknown> {
  $implicit: T;
  selected: boolean;
  /** The arrow keys are on it. */
  active: boolean;
  /** What was typed, if anything. */
  query: string;
}

/** Draws each option of a combobox. Pass the options to it for the type of `$implicit`. */
@Directive({ selector: 'ng-template[bsOption]' })
export class BsOption<T = unknown> {
  readonly bsOption = input<readonly T[] | ''>('');
  readonly template = inject<TemplateRef<BsOptionContext<T>>>(TemplateRef);

  static ngTemplateContextGuard<T>(
    _: BsOption<T>,
    context: unknown,
  ): context is BsOptionContext<T> {
    return true;
  }
}
