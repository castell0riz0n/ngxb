import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  Component,
  computed,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  HostAttributeToken,
  inject,
  input,
  inputBinding,
  model,
  numberAttribute,
  output,
  signal,
  TemplateRef,
  untracked,
} from '@angular/core';
import { ɵbuttonType, ɵinjectBsConfig, ɵinjectStatus } from '@whiteink/ngxb';
import { BsSpinnerType, ɵSpinnerSign } from '@whiteink/ngxb/spinner';
import { BsTooltip } from '@whiteink/ngxb/tooltip';
import { from, isObservable, Observable, Subscription } from 'rxjs';

export type BsButtonState = 'idle' | 'busy' | 'success' | 'error';

/** What a button does. Without a promise or an observable, it is over at once. */
export type BsButtonAction<T = unknown> = () => PromiseLike<T> | Observable<T> | void;

export interface BsButtonLabels {
  /** What screen readers hear while it is busy, unless there is a `busyText`. */
  busy: string;
  success: string;
  error: string;
}

export interface BsButtonConfig {
  /** Default `'border'`. */
  spinner?: BsSpinnerType;
  /** Where the sign stands beside the `busyText`. Default `'start'`. */
  iconPosition?: 'start' | 'end';
  /** Default true. */
  preserveSize?: boolean;
  /** In milliseconds. Default 2000. */
  resetAfter?: number;
  labels?: Partial<BsButtonLabels>;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    button?: BsButtonConfig;
  }
}

/** Says why the button cannot be used. */
@Directive()
export class ɵReasonTip extends BsTooltip {
  readonly reason = signal<string | null>(null);
  protected override readonly canOpen = computed(() => !!this.reason());

  /** The button always has it as its description, not only while the tip is there. */
  protected override connect() {
    return () => {};
  }

  protected override getBindings() {
    return [inputBinding('content', this.reason)];
  }
}

/**
 * A button that shows what it is doing. It has no look of its own: give it a class of Bootstrap,
 * such as `btn-solid theme-primary`.
 */
@Component({
  selector: 'button[bsButton], a[bsButton]',
  exportAs: 'bsButton',
  imports: [NgTemplateOutlet, ɵSpinnerSign],
  template: `
    <span class="contents" [class.away]="look() !== 'idle'"><ng-content /></span>
    @for (state of shownStates(); track state) {
      <span
        class="sign"
        aria-hidden="true"
        [class.away]="look() !== state"
        [class.at-end]="iconPosition() === 'end'"
      >
        @if (look() === state) {
          @if (signTemplate(); as template) {
            <ng-container
              [ngTemplateOutlet]="template"
              [ngTemplateOutletContext]="{ $implicit: state }"
            />
          } @else if (state === 'busy') {
            <bs-spinner-sign [type]="spinner()" />
          } @else {
            <svg viewBox="0 0 16 16"><path [attr.d]="paths[state]" /></svg>
          }
        } @else {
          <span class="room"></span>
        }
        @if (state === 'busy') {
          {{ busyText() }}
        }
      </span>
    }
  `,
  hostDirectives: [ɵReasonTip],
  host: {
    '[attr.type]': 'type',
    '[attr.disabled]': 'disabled() && !isReachable() ? "" : null',
    '[attr.aria-disabled]': 'isBlocked() || null',
    '[attr.aria-description]': 'disabled() ? disabledReason() : null',
    '[attr.aria-busy]': 'look() === "busy" || null',
    '[attr.tabindex]': 'isLink && disabled() && !isReachable() ? -1 : tabindex',
    '[class.is-faded]': 'disabled() && (isLink || isReachable())',
    '[class.is-busy]': 'look() === "busy"',
    '(click)': 'run()',
  },
  styles: `
    /* All that it may show lies in one place, so that it is always as large as the largest. */
    :host {
      display: inline-grid;
      font-variant-numeric: tabular-nums;
    }
    .contents,
    .sign {
      display: inline-flex;
      grid-area: 1 / 1;
      gap: var(--bs-btn-gap, 0.375rem);
      align-items: center;
      justify-content: center;
    }
    .at-end {
      flex-direction: row-reverse;
    }
    .contents.away {
      opacity: 0;
    }
    .sign.away {
      visibility: hidden;
    }
    .room {
      inline-size: 1em;
    }
    svg {
      inline-size: 1em;
      block-size: 1em;
      overflow: visible;
      fill: none;
      stroke: currentcolor;
      stroke-width: 2;
      stroke-linecap: round;
      stroke-linejoin: round;
      animation: pop 0.2s ease-out;
    }
    @keyframes pop {
      from {
        opacity: 0;
        transform: scale(0.5);
      }
    }
    /* Not Bootstrap's .disabled, which would also take away the tooltip. */
    :host(.is-faded) {
      cursor: not-allowed;
      opacity: var(--bs-btn-disabled-opacity, 0.65);
    }
    :host(.is-busy) {
      cursor: progress;
    }
    @media (prefers-reduced-motion: reduce) {
      svg {
        animation: none;
      }
    }
    @media (forced-colors: active) {
      :host(.is-faded) {
        color: GrayText;
        opacity: 1;
      }
    }
  `,
})
export class BsButton<T = unknown> {
  private readonly config = ɵinjectBsConfig().button ?? {};

  /** Something is going on that the app started. For what the button starts, use `action`. */
  readonly busy = input(false, { transform: booleanAttribute });
  /** What it shows. `'success'` and `'error'` go back to `'idle'` after `resetAfter`. */
  readonly state = model<BsButtonState>('idle');
  /** What a click does. The button is busy until its promise or observable is over. */
  readonly action = input<BsButtonAction<T>>();
  /** How long an outcome stays, in milliseconds. With 0, `action` shows none. */
  readonly resetAfter = input(this.config.resetAfter ?? 2000, {
    transform: (value: unknown) => numberAttribute(value, 2000),
  });

  readonly disabled = input(false, { transform: booleanAttribute });
  /** Says why it is disabled, in a tooltip. The button then can still have the focus. */
  readonly disabledReason = input<string | null>();
  /** Whether it can have the focus while it is disabled, also without a reason. */
  readonly focusableWhenDisabled = input(false, { transform: booleanAttribute });

  /** Stands beside the sign while it is busy. */
  readonly busyText = input('');
  readonly spinner = input<BsSpinnerType>(this.config.spinner ?? 'border');
  /** Draws the sign of the state that it is given. */
  readonly signTemplate = input<TemplateRef<{ $implicit: Exclude<BsButtonState, 'idle'> }>>();
  readonly iconPosition = input<'start' | 'end'>(this.config.iconPosition ?? 'start');
  /** Keeps room for the `busyText` from the beginning, so that the button never changes size. */
  readonly preserveSize = input(this.config.preserveSize ?? true, { transform: booleanAttribute });

  /** Gives the value of the promise, or the last one of the observable. */
  readonly actionSuccess = output<T>();
  readonly actionError = output<unknown>();

  /** What it shows now. */
  readonly look = computed<BsButtonState>(() => (this.busy() ? 'busy' : this.state()));
  protected readonly isReachable = computed(
    () => this.focusableWhenDisabled() || !!this.disabledReason(),
  );
  protected readonly isBlocked = computed(() => this.disabled() || this.look() === 'busy');
  protected readonly shownStates = computed(() => {
    const all = ['busy', 'success', 'error'] as const;
    return this.preserveSize() ? all : all.filter((state) => state === this.look());
  });
  protected readonly paths = { success: 'M3.5 8.5l3 3 6-7', error: 'M4 4l8 8M12 4l-8 8' };

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly type = ɵbuttonType();
  protected readonly tabindex = inject(new HostAttributeToken('tabindex'), { optional: true });
  protected readonly isLink = this.element.tagName === 'A';
  private readonly say = ɵinjectStatus();
  private running?: Subscription;

  constructor() {
    const tip = inject(ɵReasonTip);
    // Before all other listeners of the button, and without a submit or a link.
    this.element.addEventListener(
      'click',
      (event) => {
        if (!untracked(this.isBlocked)) return;
        event.preventDefault();
        event.stopImmediatePropagation();
      },
      true,
    );
    effect(() => tip.reason.set(this.disabled() ? (this.disabledReason() ?? null) : null));
    let isFirst = true;
    effect((onCleanup) => {
      const look = this.look();
      const { labels = {} } = this.config;
      const texts = {
        idle: '',
        busy: untracked(this.busyText) || (labels.busy ?? 'Loading'),
        success: labels.success ?? 'Done',
        error: labels.error ?? 'Failed',
      };
      // Nothing has happened yet.
      if (!isFirst || look !== 'idle') this.say(texts[look]);
      isFirst = false;
      const time = this.resetAfter();
      if ((look !== 'success' && look !== 'error') || !Number.isFinite(time)) return;
      const timer = setTimeout(() => this.state.set('idle'), time);
      onCleanup(() => clearTimeout(timer));
    });
    inject(DestroyRef).onDestroy(() => this.running?.unsubscribe());
  }

  protected run(): void {
    const action = this.action();
    if (!action) return;
    let last: T;
    const end = (state: 'success' | 'error') =>
      this.state.set(this.resetAfter() > 0 ? state : 'idle');
    const fail = (error: unknown) => {
      end('error');
      this.actionError.emit(error);
    };
    try {
      const work = action();
      if (!work) return;
      this.state.set('busy');
      this.running?.unsubscribe();
      this.running = (isObservable(work) ? work : from(work)).subscribe({
        next: (value) => (last = value),
        error: fail,
        complete: () => {
          end('success');
          this.actionSuccess.emit(last);
        },
      });
    } catch (error) {
      fail(error);
    }
  }
}
