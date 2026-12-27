import { ɵBsInnerField } from '@whiteink/ngxb';
import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  computed,
  ElementRef,
  input,
  linkedSignal,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { BsInputDatepicker } from '@whiteink/ngxb/datepicker';
import { BsMultiselect } from '@whiteink/ngxb/multiselect';
import { BsNumberInput } from '@whiteink/ngxb/number-input';
import { BsSelect } from '@whiteink/ngxb/select';
import type { BsEditCell } from './column';
import type { BsGridLabels } from './labels';
import type { BsGridColumnType, BsGridOption } from './query';

/** The field of a cell that someone edits, drawn after the type of its column. */
@Component({
  selector: 'bs-grid-editor',
  imports: [
    ɵBsInnerField,
    BsInputDatepicker,
    BsMultiselect,
    BsNumberInput,
    BsSelect,
    NgTemplateOutlet,
  ],
  template: `
    @if (slot(); as slot) {
      <ng-container [ngTemplateOutlet]="slot.template" [ngTemplateOutletContext]="context()" />
    } @else {
      @switch (kind()) {
        @case ('number') {
          <input
            bsInnerField
            bsNumberInput
            class="form-control form-control-sm"
            [locale]="locale()"
            [attr.aria-label]="label()"
            [value]="$any(draft())"
            (valueChange)="draft.set($event)"
            (keydown.enter)="onEnter($event)"
          />
        }
        @case ('date') {
          <input
            bsInnerField
            bsDatepicker
            class="form-control form-control-sm"
            [class.is-invalid]="isRefused()"
            [attr.aria-invalid]="isRefused() || null"
            [attr.aria-label]="label()"
            [value]="$any(draft() ?? null)"
            (valueChange)="draft.set($event)"
            (keydown.enter)="onEnter($event)"
          />
        }
        @case ('text') {
          <input
            bsInnerField
            class="form-control form-control-sm"
            autocomplete="off"
            [attr.aria-label]="label()"
            [value]="draft() ?? ''"
            (input)="draft.set($any($event.target).value)"
            (keydown.enter)="onEnter($event)"
          />
        }
        @case ('multiselect') {
          <bs-multiselect
            size="sm"
            [maxChips]="1"
            [options]="options()"
            [optionLabel]="labelOf"
            [optionValue]="valueOf"
            [aria-label]="label()"
            [value]="$any(draft())"
            (valueChange)="draft.set($event)"
          />
        }
        @default {
          <bs-select
            size="sm"
            [options]="options()"
            [optionLabel]="labelOf"
            [optionValue]="valueOf"
            [aria-label]="label()"
            [value]="$any(draft() ?? null)"
            (valueChange)="commit.emit($event)"
          />
        }
      }
      @if (hasSave()) {
        <button
          type="button"
          [attr.aria-label]="labels().save"
          [title]="labels().save"
          (click)="save()"
        >
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
            <path d="m3 8.5 3 3 7-7" />
          </svg>
        </button>
      }
      <button
        type="button"
        [attr.aria-label]="labels().cancel"
        [title]="labels().cancel"
        (click)="cancel.emit()"
      >
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <path d="m4 4 8 8m0-8-8 8" />
        </svg>
      </button>
    }
  `,
  styles: `
    :host {
      display: flex;
      gap: 0.25rem;
      align-items: center;
      min-inline-size: 9rem;
    }
    input,
    bs-multiselect,
    bs-select {
      flex: 1 1 0;
      min-inline-size: 0;
    }
    button {
      display: grid;
      flex: none;
      place-items: center;
      inline-size: 1.5rem;
      block-size: 1.5rem;
      padding: 0;
      color: inherit;
      background: none;
      border: 0;
      border-radius: var(--bs-radius-3);
    }
    button:hover {
      background: var(--bs-bg-3);
    }
    path {
      fill: none;
      stroke: currentColor;
      stroke-width: 1.75;
      stroke-linecap: round;
      stroke-linejoin: round;
    }
  `,
})
export class GridEditor {
  readonly type = input.required<BsGridColumnType>();
  readonly label = input.required<string>();
  readonly labels = input.required<BsGridLabels>();
  readonly choices = input.required<readonly BsGridOption[]>();
  readonly locale = input.required<string>();
  readonly slot = input<BsEditCell>();
  readonly row = input.required<unknown>();
  readonly value = input.required<unknown>();
  readonly commit = output<unknown>();
  readonly cancel = output();

  /** What someone writes stays when the row is loaded again meanwhile. */
  protected readonly draft = linkedSignal<unknown, unknown>({
    source: this.value,
    computation: (value, previous) => (previous ? previous.value : value),
  });
  /** A choice is one step, and what is typed is not. */
  protected readonly hasSave = computed(() => !['select', 'boolean'].includes(this.kind()));
  /** A column whose filter takes several values may still have one in each row. */
  protected readonly kind = computed(() =>
    this.type() === 'multiselect' && !Array.isArray(this.value()) ? 'select' : this.type(),
  );
  private readonly date = viewChild(BsInputDatepicker);
  private readonly dateField = viewChild<unknown, ElementRef<HTMLElement>>(BsInputDatepicker, {
    read: ElementRef,
  });
  private readonly hasWrongDate = computed(() => (this.date()?.invalidText() ?? null) !== null);
  private readonly wasSaved = signal(false);
  protected readonly isRefused = computed(() => this.wasSaved() && this.hasWrongDate());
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
  protected readonly context = computed(() => ({
    $implicit: this.row(),
    value: this.value(),
    commit: (value: unknown) => this.commit.emit(value),
    cancel: () => this.cancel.emit(),
  }));

  protected onEnter(event: Event): void {
    // Then Enter only chooses what an input method offers. Safari tells with the old code.
    const { isComposing, keyCode } = event as KeyboardEvent;
    if (isComposing || keyCode === 229) return;
    // It would press the button that gets the focus next, or send a form around the grid.
    event.preventDefault();
    this.save();
  }

  /** Not a text that is no date: its value is none, and would take away the date there was. */
  protected save(): void {
    this.wasSaved.set(true);
    if (this.hasWrongDate()) this.dateField()!.nativeElement.focus();
    else this.commit.emit(this.draft());
  }
}
