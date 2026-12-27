import { ɵBsInnerField } from '@whiteink/ngxb';
import {
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import { BsMultiselect } from '@whiteink/ngxb/multiselect';
import { BsInputDatepicker } from '@whiteink/ngxb/datepicker';
import { BsNumberInput } from '@whiteink/ngxb/number-input';
import { BsSearchInput } from '@whiteink/ngxb/search-input';
import { BsSelect } from '@whiteink/ngxb/select';
import type { BsGridLabels } from './labels';
import type {
  BsGridColumnType,
  BsGridNumberFilter,
  BsGridNumberOperator,
  BsGridOption,
} from './query';

/** The filter of one column, drawn after its type. */
@Component({
  selector: 'bs-grid-filter',
  imports: [
    ɵBsInnerField,
    BsInputDatepicker,
    BsMultiselect,
    BsNumberInput,
    BsSearchInput,
    BsSelect,
  ],
  template: `
    @switch (type()) {
      @case ('number') {
        <select
          bsInnerField
          class="form-control form-control-sm"
          [attr.aria-label]="labels().comparison"
          (change)="setOperator($event)"
        >
          @for (one of operators(); track one.op) {
            <option [value]="one.op" [selected]="one.op === operator()">{{ one.text }}</option>
          }
        </select>
        <input
          bsInnerField
          bsNumberInput
          class="form-control form-control-sm"
          [locale]="locale()"
          [attr.aria-label]="operator() === 'between' ? labels().from : label()"
          [value]="from()"
          (valueChange)="from.set($event); writeNumber()"
        />
        @if (operator() === 'between') {
          <input
            bsInnerField
            bsNumberInput
            class="form-control form-control-sm"
            [locale]="locale()"
            [attr.aria-label]="labels().to"
            [value]="to()"
            (valueChange)="to.set($event); writeNumber()"
          />
        }
      }
      @case ('multiselect') {
        <bs-multiselect
          size="sm"
          [maxChips]="1"
          [options]="options()"
          [optionLabel]="labelOf"
          [optionValue]="valueOf"
          [aria-label]="label()"
          [value]="$any(value() ?? [])"
          (valueChange)="write.emit($event)"
        />
      }
      @case ('date') {
        <input
          bsInnerField
          bsDatepicker
          mode="range"
          class="form-control form-control-sm"
          [attr.aria-label]="label()"
          [value]="$any(value() ?? null)"
          (valueChange)="write.emit($event)"
        />
        @if (value()) {
          <button
            type="button"
            class="btn-close"
            [attr.aria-label]="labels().clearFilter"
            (click)="write.emit(null)"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
              <path d="m4 4 8 8m0-8-8 8" />
            </svg>
          </button>
        }
      }
      @case ('text') {
        <input
          bsInnerField
          bsSearchInput
          class="form-control form-control-sm"
          [attr.aria-label]="label()"
          [debounce]="debounce()"
          [value]="value() ?? ''"
          (searchChange)="write.emit($event)"
        />
      }
      @default {
        <bs-select
          size="sm"
          clearable
          [options]="options()"
          [optionLabel]="labelOf"
          [optionValue]="valueOf"
          [aria-label]="label()"
          [value]="$any(value() ?? null)"
          (valueChange)="write.emit($event)"
        />
      }
    }
  `,
  styles: `
    :host {
      display: flex;
      gap: 0.25rem;
      align-items: center;
      min-inline-size: 7rem;
    }
    :host > * {
      flex: 1 1 0;
      min-inline-size: 0;
    }
    :host > select {
      flex: none;
      inline-size: auto;
    }
    select:dir(rtl) {
      --bs-control-select-bg-position: left 0.75rem center;
    }
    @media (prefers-color-scheme: dark) {
      :host-context(:root:not([data-bs-theme])) select {
        background-image: var(--bs-control-select-bg-dark);
      }
    }
    .btn-close {
      flex: none;
    }
    path {
      fill: none;
      stroke: currentColor;
      stroke-width: 2;
      stroke-linecap: round;
    }
  `,
})
export class GridFilter {
  readonly type = input.required<BsGridColumnType>();
  readonly label = input.required<string>();
  readonly labels = input.required<BsGridLabels>();
  readonly choices = input.required<readonly BsGridOption[]>();
  readonly locale = input.required<string>();
  readonly debounce = input.required<number>();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  readonly value = input<any>();
  readonly write = output<unknown>();

  protected readonly labelOf = ({ label }: BsGridOption) => label;
  protected readonly valueOf = ({ value }: BsGridOption) => value;
  protected readonly options = computed<readonly BsGridOption[]>(() =>
    this.type() === 'boolean'
      ? [
          { value: true, label: this.labels().yes },
          { value: false, label: this.labels().no },
        ]
      : this.choices(),
  );

  protected readonly operators = computed(() =>
    Object.entries(this.labels().operators).map(([op, text]) => ({ op, text })),
  );
  /** What is written so far may not be a filter yet. */
  private readonly number = computed(() => this.value() as BsGridNumberFilter | undefined);
  protected readonly operator = linkedSignal<BsGridNumberFilter | undefined, BsGridNumberOperator>({
    source: this.number,
    // It stays when someone empties the field.
    computation: (filter, previous) => filter?.op ?? previous?.value ?? 'eq',
  });
  protected readonly from = this.draft((filter) => filter.value);
  protected readonly to = this.draft((filter) => filter.to);
  /** The filter went because one of its fields is empty, and the other one stays. */
  private isUnfinished = false;
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  private draft(read: (filter: BsGridNumberFilter) => number | undefined) {
    return linkedSignal<BsGridNumberFilter | undefined, number | null>({
      source: this.number,
      computation: (filter, previous) => {
        if (filter) return read(filter) ?? null;
        return this.isUnfinished ? (previous?.value ?? null) : null;
      },
    });
  }

  protected setOperator(event: Event): void {
    this.operator.set((event.target as HTMLSelectElement).value as BsGridNumberOperator);
    this.tellNumber();
  }

  protected writeNumber(): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.tellNumber(), this.debounce());
  }

  private tellNumber(): void {
    clearTimeout(this.timer);
    const [op, value, to] = [this.operator(), this.from(), this.to()];
    const isBetween = op === 'between';
    this.isUnfinished = value === null || (isBetween && to === null);
    if (this.isUnfinished) {
      if (this.number()) this.write.emit(undefined);
    } else this.write.emit(isBetween ? { op, value, to } : { op, value });
  }
}
