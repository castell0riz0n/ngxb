import {
  booleanAttribute,
  contentChild,
  Directive,
  inject,
  input,
  model,
  numberAttribute,
  Signal,
  TemplateRef,
} from '@angular/core';
import type { BsGridAggregate, BsGridColumnType, BsGridOption } from './query';

export interface BsCellContext<T = unknown> {
  $implicit: T;
  /** What the column reads from the row. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  value: any;
}

/** Draws the cells of a column. Pass the rows to it for the type of `$implicit`. */
@Directive({ selector: 'ng-template[bsCell]' })
export class BsCell<T = unknown> {
  readonly bsCell = input<readonly T[] | ''>('');
  readonly template = inject<TemplateRef<BsCellContext<T>>>(TemplateRef);

  static ngTemplateContextGuard<T>(_: BsCell<T>, context: unknown): context is BsCellContext<T> {
    return true;
  }
}

export interface BsEditCellContext<T = unknown> extends BsCellContext<T> {
  /** Writes a value and closes the field. */
  commit: (value: unknown) => void;
  /** Closes it, as Escape does. */
  cancel: () => void;
}

/** The field for a column that is `editable`. Pass the rows to it for the type of `$implicit`. */
@Directive({ selector: 'ng-template[bsEditCell]' })
export class BsEditCell<T = unknown> {
  readonly bsEditCell = input<readonly T[] | ''>('');
  readonly template = inject<TemplateRef<BsEditCellContext<T>>>(TemplateRef);

  static ngTemplateContextGuard<T>(
    _: BsEditCell<T>,
    context: unknown,
  ): context is BsEditCellContext<T> {
    return true;
  }
}

/** Draws the head of a column. Around it is the button that sorts, if there is one. */
@Directive({ selector: 'ng-template[bsHeaderCell]' })
export class BsHeaderCell {
  readonly template = inject<TemplateRef<void>>(TemplateRef);
}

/** Draws the total of a column. `let-total` is what `aggregate` or the server says. */
@Directive({ selector: 'ng-template[bsFooterCell]' })
export class BsFooterCell {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  readonly template = inject<TemplateRef<{ $implicit: any }>>(TemplateRef);

  static ngTemplateContextGuard(
    _: BsFooterCell,
    context: unknown,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ): context is { $implicit: any } {
    return true;
  }
}

/** What a template for a filter can use. */
export interface BsGridFilterRef {
  /** `undefined` when nothing is filtered. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  value: Signal<any>;
  /** An empty text, an empty list, `null` and `undefined` take the filter away. */
  set: (value: unknown) => void;
}

/** Draws the filter of a column. */
@Directive({ selector: 'ng-template[bsFilterCell]' })
export class BsFilterCell {
  readonly template = inject<TemplateRef<{ $implicit: BsGridFilterRef }>>(TemplateRef);

  static ngTemplateContextGuard(
    _: BsFilterCell,
    context: unknown,
  ): context is { $implicit: BsGridFilterRef } {
    return true;
  }
}

/** Stands over the table, before the search field. */
@Directive({ selector: 'ng-template[bsGridToolbar]' })
export class BsGridToolbar {
  readonly template = inject<TemplateRef<void>>(TemplateRef);
}

/** In place of the text when there are no rows. */
@Directive({ selector: 'ng-template[bsGridEmpty]' })
export class BsGridEmpty {
  readonly template = inject<TemplateRef<void>>(TemplateRef);
}

/** In place of the grey rows while there are none yet. */
@Directive({ selector: 'ng-template[bsGridLoading]' })
export class BsGridLoading {
  readonly template = inject<TemplateRef<void>>(TemplateRef);
}

export interface BsGridErrorContext {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  $implicit: any;
  /** Tells the app to load again, as the button of the grid does. */
  retry: () => void;
}

/** In place of the text and the button when the rows could not be loaded. */
@Directive({ selector: 'ng-template[bsGridError]' })
export class BsGridError {
  readonly template = inject<TemplateRef<BsGridErrorContext>>(TemplateRef);

  static ngTemplateContextGuard(_: BsGridError, context: unknown): context is BsGridErrorContext {
    return true;
  }
}

/** More about a row, under it. Pass the rows to it for the type of `$implicit`. */
@Directive({ selector: 'ng-template[bsRowDetail]' })
export class BsRowDetail<T = unknown> {
  readonly bsRowDetail = input<readonly T[] | ''>('');
  readonly template = inject<TemplateRef<{ $implicit: T }>>(TemplateRef);

  static ngTemplateContextGuard<T>(
    _: BsRowDetail<T>,
    context: unknown,
  ): context is { $implicit: T } {
    return true;
  }
}

export interface BsGroupHeaderContext<T = unknown> {
  /** What the rows have in common. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  $implicit: any;
  /** The same as the grid writes it. */
  text: string;
  /** Those of all pages. */
  rows: readonly T[];
}

/** Draws the head of a group. Around it is the button that closes it. */
@Directive({ selector: 'ng-template[bsGroupHeader]' })
export class BsGroupHeader<T = unknown> {
  readonly bsGroupHeader = input<readonly T[] | ''>('');
  readonly template = inject<TemplateRef<BsGroupHeaderContext<T>>>(TemplateRef);

  static ngTemplateContextGuard<T>(
    _: BsGroupHeader<T>,
    context: unknown,
  ): context is BsGroupHeaderContext<T> {
    return true;
  }
}

type EditableOf<T> = boolean | ((row: T) => boolean);

/** A column of `bs-data-grid`. Put it on an `ng-container`. */
@Directive({ selector: '[bsColumn]', exportAs: 'bsColumn' })
export class BsColumn<T = unknown> {
  /** The field of a row, and the name of the column in the query. */
  readonly field = input.required<string>({ alias: 'bsColumn' });
  readonly header = input('');
  /** What the values are: how they are drawn, compared and filtered. */
  readonly type = input<BsGridColumnType>('text');
  /** Reads the value, where it is not in a field of that name. */
  readonly value = input<(row: T) => unknown>();
  readonly sortable = input(false, { transform: booleanAttribute });
  readonly filterable = input(false, { transform: booleanAttribute });
  /** For `select` and `multiselect`. Its labels are also what the cells show. */
  readonly filterOptions = input<readonly BsGridOption[]>([]);
  /** Which of two values comes first, as for `Array.sort`. */
  readonly compare = input<(a: never, b: never) => number>();
  /** Its cells have buttons, links or fields. Enter goes into them and Escape comes back. */
  readonly interactive = input(false, { transform: booleanAttribute });
  /**
   * Whether someone can change its values: with a click, Enter or F2. A function tells for each
   * row. The grid asks for it with `cellEdit`, and never changes `data` itself.
   */
  readonly editable = input<EditableOf<T>, EditableOf<T> | '' | 'true' | 'false'>(false, {
    transform: (value) => (typeof value === 'function' ? value : booleanAttribute(value)),
  });
  /** What a CSV file gets in place of the value. */
  readonly exportValue = input<(row: T) => string>();
  /** The side at which it stays in view when the table scrolls. */
  readonly sticky = input<'start' | 'end' | null>(null);
  /** Such as `'12rem'`. */
  readonly width = model<string>();
  /** Default is `end` for numbers and `start` for all others. */
  readonly align = input<'start' | 'center' | 'end'>();
  readonly headerClass = input<string>();
  /** For all cells, or a function that gives the classes of one. */
  readonly cellClass = input<string | ((row: T, value: unknown) => string)>();
  readonly hidden = model(false);
  /** What stands under it, for all rows that pass the filters. From a server, use `totals`. */
  readonly aggregate = input<BsGridAggregate<T> | null>();
  /** Not, when the others are `resizable`. */
  readonly resizable = input(true, { transform: booleanAttribute });
  /** How narrow someone can make it, in pixels. */
  readonly minWidth = input(64, { transform: numberAttribute });

  /** @internal */
  readonly cell = contentChild(BsCell);
  /** @internal */
  readonly headerCell = contentChild(BsHeaderCell);
  /** @internal */
  readonly filterCell = contentChild(BsFilterCell);
  /** @internal */
  readonly editCell = contentChild(BsEditCell);
  /** @internal */
  readonly footerCell = contentChild(BsFooterCell);

  /** @internal */
  classOf(row: T): string {
    const classes = this.cellClass() ?? '';
    return typeof classes === 'function' ? classes(row, this.read(row)) : classes;
  }

  /** @internal */
  canEdit(row: T): boolean {
    const editable = this.editable();
    return typeof editable === 'function' ? editable(row) : editable;
  }

  /** @internal */
  read(row: T): unknown {
    return (this.value() ?? ((one: T) => one?.[this.field() as keyof T]))(row);
  }
}
