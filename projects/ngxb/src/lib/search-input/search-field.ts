import {
  booleanAttribute,
  Component,
  ElementRef,
  forwardRef,
  input,
  model,
  output,
  viewChild,
} from '@angular/core';
import { NG_VALUE_ACCESSOR } from '@angular/forms';
import { ɵFieldBase, ɵinjectBsConfig, ɵonFormReset } from '@whiteink/ngxb';
import { BsSearchInput, BsSearchInputLabels } from './search-input';

const LABELS: BsSearchInputLabels = { clear: 'Clear', loading: 'Searching' };

/** A search field with its icon, a button that empties it and a hint at its shortcut. */
@Component({
  selector: 'bs-search-input',
  exportAs: 'bsSearchField',
  imports: [BsSearchInput],
  templateUrl: './search-field.html',
  styles: `
    :host {
      display: block;
      /* Holds the hidden text, which would stick out of an app's scrolling part. */
      position: relative;
    }
    .disabled {
      color: var(--bs-control-disabled-color);
      background-color: var(--bs-control-disabled-bg);
      border-color: var(--bs-control-disabled-border-color);
    }
  `,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => BsSearchField), multi: true },
  ],
})
export class BsSearchField extends ɵFieldBase<string> {
  readonly value = model('');
  /** How long to wait for the next key, in milliseconds. Default 300. */
  readonly debounce = input<unknown>();
  /** Such as `Control+K`, which is ⌘K on a Mac, or `/`. It moves the focus here. */
  readonly shortcut = input<string>();
  /** Shows that the answer is on its way. */
  readonly loading = input(false, { transform: booleanAttribute });
  /** The text, after the pause, or at once on Enter and when it is emptied. */
  readonly searchChange = output<string>();

  protected readonly labels = { ...LABELS, ...ɵinjectBsConfig().searchInput?.labels };

  private readonly control = viewChild.required<ElementRef<HTMLInputElement>>('control');

  constructor() {
    super();
    ɵonFormReset(() => (this.control().nativeElement.value = this.value()));
  }

  override writeValue(value: string | null): void {
    super.writeValue(value ?? '');
  }
}
