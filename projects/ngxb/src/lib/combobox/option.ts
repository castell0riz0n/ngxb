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

/** Draws the name of each group of a combobox with `groupBy`. */
@Directive({ selector: 'ng-template[bsOptionGroup]' })
export class BsOptionGroup {
  readonly template = inject<TemplateRef<{ $implicit: string }>>(TemplateRef);

  static ngTemplateContextGuard(
    _: BsOptionGroup,
    context: unknown,
  ): context is { $implicit: string } {
    return true;
  }
}

/**
 * Draws the chosen options in the button of a combobox, in place of the text or the chips. Pass the
 * options to it for the type of `$implicit`.
 */
@Directive({ selector: 'ng-template[bsComboboxTrigger]' })
export class BsComboboxTrigger<T = unknown> {
  readonly bsComboboxTrigger = input<readonly T[] | ''>('');
  readonly template = inject<TemplateRef<{ $implicit: readonly T[] }>>(TemplateRef);

  static ngTemplateContextGuard<T>(
    _: BsComboboxTrigger<T>,
    context: unknown,
  ): context is { $implicit: readonly T[] } {
    return true;
  }
}

/**
 * What stands in the menu of a combobox when nothing is found. Only to look at: screen readers
 * read out `labels.noResults`, and what can be pressed does not belong here.
 */
@Directive({ selector: 'ng-template[bsComboboxEmpty]' })
export class BsComboboxEmpty {
  /** `$implicit` is what was typed. */
  readonly template = inject<TemplateRef<{ $implicit: string }>>(TemplateRef);

  static ngTemplateContextGuard(
    _: BsComboboxEmpty,
    context: unknown,
  ): context is { $implicit: string } {
    return true;
  }
}

/** The same while it is `loading`. */
@Directive({ selector: 'ng-template[bsComboboxLoading]' })
export class BsComboboxLoading {
  readonly template = inject(TemplateRef);
}
