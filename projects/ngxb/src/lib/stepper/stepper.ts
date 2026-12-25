import {
  booleanAttribute,
  computed,
  contentChild,
  contentChildren,
  Directive,
  forwardRef,
  inject,
  input,
  model,
  untracked,
} from '@angular/core';
import { ɵinjectForcedColors } from '@whiteink/ngxb';

/** The steps of something longer. Goes on an element with the class `stepper`. */
@Directive({ selector: '[bsStepper]', exportAs: 'bsStepper' })
export class BsStepper {
  /** The number of the step someone is at, from 0. */
  readonly active = model(0);
  /** A step can only be reached when all before it are valid. */
  readonly linear = input(false, { transform: booleanAttribute });

  /** @internal */
  readonly steps = contentChildren<BsStep>(
    forwardRef(() => BsStep),
    { descendants: true },
  );

  readonly isFirst = computed(() => this.find(this.active(), -1) < 0);
  readonly isLast = computed(() => this.find(this.active(), 1) < 0);

  constructor() {
    ɵinjectForcedColors();
  }

  /** Goes on to the next step that is not disabled. Tells whether it could. */
  next(): boolean {
    return untracked(() => this.goTo(this.find(this.active(), 1)));
  }

  /** Goes back to the last step that is not disabled. Tells whether it could. */
  previous(): boolean {
    return untracked(() => this.goTo(this.find(this.active(), -1)));
  }

  /** Goes to a step. Tells whether it could. */
  goTo(index: number): boolean {
    return untracked(() => {
      if (!this.canGoTo(index)) return false;
      this.active.set(index);
      return true;
    });
  }

  /** Whether a step can be reached now. */
  canGoTo(index: number): boolean {
    const steps = this.steps();
    if (!steps[index] || steps[index].disabled()) return false;
    if (!this.linear() || index <= this.active()) return true;
    return steps.slice(0, index).every((step) => step.disabled() || step.valid());
  }

  private find(from: number, way: 1 | -1): number {
    const steps = this.steps();
    for (let index = from + way; steps[index]; index += way) {
      if (!steps[index].disabled()) return index;
    }
    return -1;
  }
}

/** One step. Goes on an element with the class `stepper-item`. */
@Directive({
  selector: '[bsStep]',
  exportAs: 'bsStep',
  host: {
    '[class.active]': 'index() <= stepper.active()',
    '[attr.aria-current]': 'isCurrent() && !button() ? "step" : null',
  },
})
export class BsStep {
  /** Whether it is done. Only matters with `linear`. */
  readonly valid = input(true, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });

  protected readonly stepper = inject(BsStepper);
  protected readonly button = contentChild<unknown>(forwardRef(() => BsStepButton));
  /** Its number, from 0. */
  readonly index = computed(() => this.stepper.steps().indexOf(this));
  readonly isCurrent = computed(() => this.index() === this.stepper.active());
  readonly canOpen = computed(() => this.stepper.canGoTo(this.index()));

  open(): void {
    this.stepper.goTo(untracked(this.index));
  }
}

/** Goes to the step around it. */
@Directive({
  selector: 'button[bsStepButton]',
  host: {
    type: 'button',
    // Looks like the text of the step.
    style:
      'padding: 0; border: 0; background: none; color: inherit; font: inherit; text-align: inherit',
    '[disabled]': 'step.disabled()',
    '[attr.aria-current]': 'step.isCurrent() ? "step" : null',
    // It can still be found, to hear that it is there.
    '[attr.aria-disabled]': 'step.canOpen() ? null : "true"',
    '[style.cursor]': 'step.canOpen() ? "pointer" : "not-allowed"',
    '(click)': 'step.open()',
  },
})
export class BsStepButton {
  protected readonly step = inject(BsStep);
}
