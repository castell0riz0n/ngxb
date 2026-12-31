import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  Component,
  computed,
  contentChild,
  Directive,
  ElementRef,
  forwardRef,
  inject,
  input,
  model,
  numberAttribute,
  signal,
  TemplateRef,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { ɵinjectBsConfig, ɵinjectFrame } from '@whiteink/ngxb';

export interface BsRatingLabels {
  /** What screen readers hear. Without a value, it gets 0. */
  value: (value: number, max: number) => string;
}

export interface BsRatingConfig {
  labels?: Partial<BsRatingLabels>;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    rating?: BsRatingConfig;
  }
}

export interface BsRatingIconContext {
  /** Which icon, from 0. */
  $implicit: number;
  /** How much of it is filled. */
  fill: 0 | 0.5 | 1;
}

/** An icon of your own in place of the star. */
@Directive({ selector: 'ng-template[bsRatingIcon]' })
export class BsRatingIcon {
  readonly template = inject<TemplateRef<BsRatingIconContext>>(TemplateRef);

  static ngTemplateContextGuard(_: BsRatingIcon, context: unknown): context is BsRatingIconContext {
    return true;
  }
}

let count = 0;

/** Stars to give, or to show, a number of points. */
@Component({
  selector: 'bs-rating',
  imports: [NgTemplateOutlet],
  template: `
    @for (fill of fills(); track $index) {
      <span class="icon" aria-hidden="true">
        @if (icon(); as icon) {
          <ng-container
            [ngTemplateOutlet]="icon.template"
            [ngTemplateOutletContext]="{ $implicit: $index, fill }"
          />
        } @else {
          <svg viewBox="0 0 16 16"><path [attr.d]="star" /></svg>
          @if (fill) {
            <span class="part" [style.inline-size.%]="fill * 100">
              <svg class="is-full" viewBox="0 0 16 16"><path [attr.d]="star" /></svg>
            </span>
          }
        }
      </span>
    }
    <span hidden [id]="textId">{{ text() }}</span>
  `,
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => BsRating), multi: true }],
  host: {
    '[attr.role]': 'readonly() ? "img" : "slider"',
    '[attr.tabindex]': 'canChange() ? 0 : null',
    '[attr.aria-label]': 'name()',
    '[attr.aria-labelledby]': 'namedBy()',
    '[attr.aria-valuemin]': 'readonly() ? null : 0',
    '[attr.aria-valuemax]': 'readonly() ? null : max()',
    '[attr.aria-valuenow]': 'readonly() ? null : (value() ?? 0)',
    '[attr.aria-valuetext]': 'readonly() ? null : text()',
    '[attr.aria-disabled]': 'isDisabled() || null',
    '[class.can-change]': 'canChange()',
    '(click)': 'onClick($event)',
    '(pointermove)': 'onMove($event)',
    '(pointerleave)': 'onLeave()',
    '(keydown)': 'onKeydown($event)',
    '(blur)': 'onTouched()',
  },
  styles: `
    :host {
      display: inline-flex;
      color: var(--bs-theme-fg, var(--bs-warning-fg));
      border-radius: var(--bs-radius-3);
    }
    :host(.can-change) {
      cursor: pointer;
    }
    :host([aria-disabled]) {
      opacity: 0.5;
    }
    :host(:focus-visible) {
      outline: var(--bs-focus-ring);
      outline-offset: var(--bs-focus-ring-offset);
    }
    .icon {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      min-inline-size: 1.5rem;
      min-block-size: 1.5rem;
      padding-inline: 0.125em;
    }
    svg {
      flex: none;
      inline-size: 1.25em;
      block-size: 1.25em;
      fill: none;
      stroke: currentcolor;
      stroke-linejoin: round;
    }
    .is-full {
      fill: currentcolor;
    }
    .part {
      position: absolute;
      inset-block: 0;
      inset-inline-start: 0;
      display: flex;
      align-items: center;
      overflow: hidden;
    }
    .part svg {
      margin-inline-start: max(0.125em, (1.5rem - 1.25em) / 2);
    }
    @media (forced-colors: active) {
      :host {
        color: CanvasText;
      }
      :host([aria-disabled]) {
        color: GrayText;
        opacity: 1;
      }
    }
  `,
})
export class BsRating implements ControlValueAccessor {
  readonly value = model<number | null>(null);
  readonly max = input(5, { transform: (value: unknown) => numberAttribute(value, 5) });
  /** `0.5` also gives halves. */
  readonly step = input<1 | 0.5, unknown>(1, {
    transform: (value) => (numberAttribute(value, 1) === 0.5 ? 0.5 : 1),
  });
  /** Only shows the value, also one between the steps. */
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  /** A press on the current value, Delete or Backspace takes it away. */
  readonly clearable = input(true, { transform: booleanAttribute });
  readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });
  readonly ariaLabelledby = input<string | null>(null, { alias: 'aria-labelledby' });

  private readonly frame = ɵinjectFrame();
  protected readonly icon = contentChild(BsRatingIcon);
  protected readonly star =
    'm8 1.6 1.95 4.1 4.45.6-3.25 3.1.8 4.45L8 11.7l-3.95 2.15.8-4.45L1.6 6.3l4.45-.6z';
  protected readonly textId = `bs-rating-${count++}`;
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly label =
    ɵinjectBsConfig().rating?.labels?.value ??
    ((value: number, max: number) => `${value} of ${max}`);

  private readonly disabledByForm = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.disabledByForm());
  protected readonly canChange = computed(() => !this.readonly() && !this.isDisabled());
  /** What a press would give, under the mouse. */
  private readonly hovered = signal<number | null>(null);
  /** Just pressed, so it shows what is, until the mouse is over something else. */
  private pressed: number | null = null;

  protected readonly fills = computed(() => {
    const value = (this.canChange() ? this.hovered() : null) ?? this.value() ?? 0;
    return Array.from(
      { length: this.max() },
      (_, index) => (Math.round(Math.min(Math.max(value - index, 0), 1) * 2) / 2) as 0 | 0.5 | 1,
    );
  });
  protected readonly text = computed(() => this.label(this.value() ?? 0, this.max()));
  /** An image has no value, so its name has to say it. */
  protected readonly name = computed(() =>
    this.readonly() ? [this.ariaLabel(), this.text()].filter(Boolean).join(', ') : this.ariaLabel(),
  );
  protected readonly namedBy = computed(() => {
    const own = this.ariaLabelledby() ?? (this.ariaLabel() ? null : this.frame()?.labelId);
    return own && this.readonly() ? `${own} ${this.textId}` : own;
  });

  private onChange: (value: number | null) => void = () => {};
  protected onTouched: () => void = () => {};

  writeValue(value: number | null): void {
    this.value.set(value ?? null);
  }

  registerOnChange(fn: (value: number | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabledByForm.set(isDisabled);
  }

  protected onClick(event: MouseEvent): void {
    const value = this.valueAt(event);
    if (value === null) return;
    this.pressed = value;
    this.hovered.set(null);
    if (value !== this.value()) this.write(value);
    else if (this.clearable()) this.write(null);
  }

  protected onMove(event: PointerEvent): void {
    if (event.pointerType !== 'mouse') return;
    const value = this.valueAt(event);
    if (value === this.pressed) return;
    this.pressed = null;
    this.hovered.set(value);
  }

  protected onLeave(): void {
    this.pressed = null;
    this.hovered.set(null);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (!this.canChange() || event.ctrlKey || event.altKey || event.metaKey) return;
    const isRtl = getComputedStyle(this.element).direction === 'rtl';
    const value = this.value();
    const [step, max] = [this.step(), this.max()];
    // From a value between the steps, to the next one.
    const more = Math.min((Math.floor((value ?? 0) / step) + 1) * step, max);
    const less = (Math.ceil((value ?? 0) / step) - 1) * step;
    const fewer = less > 0 ? less : this.clearable() ? null : value;
    const next: Record<string, number | null> = {
      ArrowUp: more,
      ArrowDown: fewer,
      ArrowRight: isRtl ? fewer : more,
      ArrowLeft: isRtl ? more : fewer,
      Home: step,
      End: max,
      ...(this.clearable() && { Delete: null, Backspace: null }),
    };
    if (!(event.key in next)) return;
    event.preventDefault();
    this.hovered.set(null);
    if (next[event.key] !== value) this.write(next[event.key]);
  }

  private write(value: number | null): void {
    this.value.set(value);
    this.onChange(value);
  }

  /** The value under the mouse. Half of an icon counts from where the line begins. */
  private valueAt({ clientX }: MouseEvent): number | null {
    if (!this.canChange()) return null;
    const icons = [...this.element.querySelectorAll(':scope > .icon')].map((icon) =>
      icon.getBoundingClientRect(),
    );
    const index = icons.findIndex(({ left, right }) => clientX >= left && clientX < right);
    if (index < 0) return null;
    const { left, right, width } = icons[index];
    const isRtl = getComputedStyle(this.element).direction === 'rtl';
    const part = (isRtl ? right - clientX : clientX - left) / width;
    return index + (this.step() === 0.5 && part < 0.5 ? 0.5 : 1);
  }
}
