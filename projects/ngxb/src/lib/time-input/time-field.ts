import {
  afterRenderEffect,
  booleanAttribute,
  Component,
  computed,
  ElementRef,
  forwardRef,
  input,
  model,
  untracked,
  viewChild,
} from '@angular/core';
import {
  AbstractControl,
  NG_VALIDATORS,
  NG_VALUE_ACCESSOR,
  ValidationErrors,
  Validator,
} from '@angular/forms';
import { ɵFieldBase, ɵinjectBsConfig, ɵvalidateOnChange } from '@whiteink/ngxb';
import { BsMenu, BsMenuToggle } from '@whiteink/ngxb/menu';
import { BsTimeInput, ɵminutesAttribute, ɵvalidateTime } from './time-input';
import { BsHourCycle, LAST_MINUTE, toMinutes, toValue } from './time-text';

/** A field for a time of the day, with a button that opens a list of times. */
@Component({
  selector: 'bs-time-input',
  exportAs: 'bsTimeField',
  imports: [BsMenu, BsMenuToggle, BsTimeInput],
  template: `
    <div
      #field
      class="form-control form-adorn"
      [class.form-control-sm]="size() === 'sm'"
      [class.form-control-lg]="size() === 'lg'"
      [class.disabled]="isDisabled()"
      (click)="onClick($event, control)"
    >
      <ng-content select="[bsFieldStart]" />
      <input
        #control
        bsTimeInput
        type="text"
        class="form-ghost"
        [id]="inputId()"
        [class.is-invalid]="frame.isWrong()"
        [value]="value()"
        [minTime]="minTime()"
        [maxTime]="maxTime()"
        [step]="step()"
        [locale]="locale()"
        [hourCycle]="hourCycle()"
        [disabled]="isDisabled()"
        [readonly]="readonly()"
        [placeholder]="placeholder()"
        [attr.aria-label]="ariaLabel()"
        [attr.aria-labelledby]="ariaLabelledby()"
        [attr.aria-describedby]="frame.description()"
        [attr.aria-invalid]="frame.isWrong() || null"
        (valueChange)="write($event)"
        (keydown.alt.arrowdown)="open($event)"
        (blur)="onTouched()"
      />
      <ng-content select="[bsFieldEnd]" />
      @if (showList()) {
        <button
          type="button"
          class="btn-icon"
          [bsMenuToggle]="menu"
          [disabled]="isDisabled() || readonly()"
          [attr.aria-label]="label"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 16 16"
            fill="none"
            stroke="currentColor"
            stroke-width="1.5"
            stroke-linecap="round"
            aria-hidden="true"
          >
            <circle cx="8" cy="8" r="6" />
            <path d="M8 4.5V8l2.25 1.5" />
          </svg>
        </button>
      }
      <span class="visually-hidden" role="status">{{ time().stepText() }}</span>
    </div>
    <div #menu="bsMenu" #list bsMenu [anchor]="field" [class]="panelClass()">
      <!-- A list for each field would be long. -->
      @if (menu.open()) {
        @for (option of options(); track option) {
          <button
            type="button"
            class="menu-item"
            [class]="itemClass()"
            [class.active]="option === chosen()"
            [attr.aria-current]="option === chosen() || null"
            (click)="write(option); onTouched()"
          >
            <bdi class="font-tabular-nums">{{ textOf(option) }}</bdi>
          </button>
        }
      }
    </div>
    <ng-content />
  `,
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
    .menu:not([data-bs-menu-stacked]) {
      max-block-size: 16rem;
      overflow-y: auto;
    }
  `,
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => BsTimeField), multi: true },
    { provide: NG_VALIDATORS, useExisting: forwardRef(() => BsTimeField), multi: true },
  ],
})
export class BsTimeField extends ɵFieldBase<string | null> implements Validator {
  /** Such as `'21:30'`, or null for an empty field and for a text that is no time. */
  readonly value = model<string | null>(null);
  /** An earlier time is an error. The list begins there. */
  readonly minTime = input<string>();
  /** A later time is an error. The list ends there. */
  readonly maxTime = input<string>();
  /** The minutes between two times of the list, and for the arrow keys. Any minute can be typed. */
  readonly step = input(undefined, { transform: ɵminutesAttribute });
  /** Such as `'de-DE'`. */
  readonly locale = input<string>();
  readonly hourCycle = input<BsHourCycle>();
  /** The button with the list of times. */
  readonly showList = input(true, { transform: booleanAttribute });

  private readonly config = ɵinjectBsConfig().timeInput ?? {};
  /** Classes for the list that opens. */
  readonly panelClass = input(this.config.panelClass ?? '');
  /** Classes for each time in it. */
  readonly itemClass = input(this.config.itemClass ?? '');
  protected readonly label = this.config.labels?.choose ?? 'Choose a time';
  private readonly drawn = viewChild(BsTimeInput);
  protected readonly time = viewChild.required(BsTimeInput);
  private readonly menu = viewChild.required(BsMenu);
  private readonly list = viewChild.required<unknown, ElementRef<HTMLElement>>('list', {
    read: ElementRef,
  });
  private onValidatorChange: () => void = () => {};

  protected readonly options = computed(() => {
    const first = toMinutes(this.minTime()) ?? 0;
    const last = toMinutes(this.maxTime()) ?? LAST_MINUTE;
    const step = this.time().minutesOfStep();
    const length = Math.max(0, Math.floor((last - first) / step) + 1);
    return Array.from({ length }, (_, index) => toValue(first + index * step));
  });

  /** As the list writes it: the value may have seconds. */
  protected readonly chosen = computed(() => {
    const minutes = toMinutes(this.value());
    return minutes === null ? null : toValue(minutes);
  });

  constructor() {
    super();
    ɵvalidateOnChange(
      () => [this.minTime(), this.maxTime(), this.drawn()?.invalidText()],
      () => this.onValidatorChange(),
    );
    afterRenderEffect({
      // After the menu has shown itself.
      read: () => {
        if (this.menu().open()) untracked(() => this.focusNearest());
      },
    });
  }

  override writeValue(value: string | null): void {
    super.writeValue(value);
    // A wrong text is none for the form, and so stays when that says none, too.
    this.drawn()?.writeValue(value);
  }

  registerOnValidatorChange(fn: () => void): void {
    this.onValidatorChange = fn;
  }

  validate({ value }: AbstractControl<string | null>): ValidationErrors | null {
    return untracked(() => {
      // A form asks before the field is drawn.
      const text = this.drawn()?.invalidText() ?? null;
      return ɵvalidateTime(value, this.minTime(), this.maxTime(), text);
    });
  }

  protected textOf(option: string): string {
    return this.time().write(toMinutes(option)!);
  }

  protected open(event: Event): void {
    if (!this.showList() || this.isDisabled() || this.readonly()) return;
    event.preventDefault();
    this.menu().open.set(true);
  }

  /** The chosen time, or the last one before it. */
  private focusNearest(): void {
    const value = this.chosen() ?? '';
    const index = this.options().filter((option) => option <= value).length - 1;
    const items = this.list().nativeElement.querySelectorAll<HTMLElement>('.menu-item');
    items[Math.max(0, index)]?.focus();
  }
}
