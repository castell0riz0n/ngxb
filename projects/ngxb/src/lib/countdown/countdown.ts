import { isPlatformBrowser, NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  Component,
  computed,
  contentChild,
  DestroyRef,
  Directive,
  DOCUMENT,
  effect,
  inject,
  input,
  numberAttribute,
  output,
  PLATFORM_ID,
  signal,
  TemplateRef,
  untracked,
} from '@angular/core';
import {
  ɵinjectLocale,
  BsAppearance,
  injectBsAppearance,
  ɵinjectBsConfig,
  ɵinjectStatus,
} from '@whiteink/ngxb';
import { BsCircularProgress, BsProgress } from '@whiteink/ngxb/progress';
import { BsCountdownLayout, BsCountdownNumerals, timerDefaults } from './countdown-config';
import {
  BsCountdownDuration,
  BsCountdownParser,
  BsCountdownThresholds,
  BsCountdownUntil,
} from './countdown-math';
import {
  ɵDAY as DAY,
  ɵformatTokens as formatTokens,
  ɵformatWords as formatWords,
  ɵHOUR as HOUR,
} from '@whiteink/ngxb';
import {
  BsCountdownEvent,
  BsCountdownMark,
  BsCountdownOptions,
  BsCountdownSnapshot,
  BsCountdownStorage,
  BsCountdownTimer,
} from './countdown-timer';

export interface BsCountdownContext extends BsCountdownSnapshot {
  $implicit: BsCountdownSnapshot;
  /** The text that would be there without the template. */
  formatted: string;
}

/** What a `bs-countdown` shows, in place of its own text. */
@Directive({ selector: 'ng-template[bsCountdownContent]' })
export class BsCountdownContent {
  readonly template = inject<TemplateRef<BsCountdownContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _: BsCountdownContent,
    context: unknown,
  ): context is BsCountdownContext {
    return true;
  }
}

const UNITS = [
  ['D', 'day'],
  ['H', 'hour'],
  ['m', 'minute'],
  ['s', 'second'],
] as const;

/** Counts down for a `duration`, or `until` a moment. */
@Component({
  selector: 'bs-countdown',
  exportAs: 'bsCountdown',
  imports: [BsCircularProgress, BsProgress, NgTemplateOutlet],
  template: `
    @if (content(); as own) {
      <ng-container [ngTemplateOutlet]="own.template" [ngTemplateOutletContext]="context()" />
    } @else {
      @switch (layout()) {
        @case ('cards') {
          <span class="cards" dir="ltr">
            @for (card of cards(); track card.unit) {
              <span class="card-of-one" [class]="itemClass()">
                <span class="number">{{ card.value }}</span>&ngsp;
                <span class="unit" [class]="labelClass()" dir="auto">{{ card.label }}</span>
              </span>
            }
          </span>
        }
        @default {
          @if (layout() === 'ring') {
            <bs-circular-progress
              aria-hidden="true"
              [size]="ringSize()"
              [value]="100 - progress()"
              [showValue]="false"
              [style.--color]="level() === 'normal' ? null : 'var(--bs-theme-bg)'"
            />
          }
          <span class="text" [attr.dir]="format() === 'compact' ? null : 'ltr'">{{
            formatted()
          }}</span>
          @if (layout() === 'bar') {
            <bs-progress
              aria-hidden="true"
              [value]="100 - progress()"
              [variant]="level() === 'normal' ? 'primary' : level()"
            />
          }
        }
      }
    }
  `,
  host: {
    role: 'timer',
    '[class]': 'classes()',
    '[attr.data-ngxb-appearance]': 'look()',
    '[attr.data-ngxb-status]': 'status()',
    '[attr.data-ngxb-level]': 'level()',
  },
  styles: `
    :host {
      display: inline-block;
      font-variant-numeric: tabular-nums;
      /* Some fonts move two ones closer together, also when all digits are equally wide. */
      font-kerning: none;
    }
    :host(:is(.is-warning, .is-danger):not([data-ngxb-appearance='unstyled'])) {
      color: var(--ngxb-countdown-color, var(--bs-theme-fg-emphasis));
    }
    :host(.is-bar) {
      display: block;
    }
    :host(.is-bar) .text {
      display: block;
      margin-block-end: var(--ngxb-countdown-gap, 0.5rem);
    }
    :host(.is-ring) {
      display: inline-grid;
      place-items: center;
    }
    :host(.is-ring) > * {
      grid-area: 1 / 1;
    }
    .cards {
      display: inline-flex;
      flex-wrap: wrap;
      gap: var(--ngxb-countdown-gap, 0.5rem);
    }
    .card-of-one {
      display: grid;
      justify-items: center;
    }
    :host(:not([data-ngxb-appearance='unstyled'])) .card-of-one {
      min-inline-size: 4.5rem;
      padding: var(--ngxb-countdown-card-padding, 0.75rem 0.5rem);
      background-color: var(--ngxb-countdown-card-bg, var(--bs-bg-1));
      border: 1px solid var(--ngxb-countdown-card-border-color, var(--bs-border-color));
      border-radius: var(--ngxb-countdown-card-radius, var(--bs-radius-5));
    }
    :host(:not([data-ngxb-appearance='unstyled'])) .number {
      font-size: var(--ngxb-countdown-number-size, 1.75rem);
      font-weight: 600;
      line-height: 1.2;
    }
    :host(:not([data-ngxb-appearance='unstyled'])) .unit {
      font-size: 0.75rem;
      color: var(--ngxb-countdown-label-color, var(--bs-fg-2));
    }
    :host([data-ngxb-appearance='elevated']) .card-of-one {
      border-color: transparent;
      box-shadow: var(--bs-box-shadow-lg);
    }
    :host([data-ngxb-appearance='minimal']) .card-of-one {
      min-inline-size: 3rem;
      padding: 0;
      background: none;
      border: 0;
    }
  `,
})
export class BsCountdown {
  private readonly config = ɵinjectBsConfig().countdown ?? {};
  private readonly defaults = timerDefaults(this.config);

  readonly duration = input<BsCountdownDuration>();
  /** The moment at which it ends: a `Date`, milliseconds, `{ unix: seconds }` or a text. */
  readonly until = input<BsCountdownUntil>();
  /** Where the clock on the wall is, for texts without `Z` or `+03:30`: such as `Asia/Tehran`. */
  readonly timezone = input<string | undefined>(this.defaults.timezone);
  /** Reads texts that the library cannot. */
  readonly parse = input<BsCountdownParser | undefined>(this.defaults.parse);
  /** Shows a countdown of the `BsCountdownService`, in place of one of its own. */
  readonly timer = input<BsCountdownTimer>();

  /** Whether it starts by itself, unless one was kept. */
  readonly autoStart = input(true, { transform: booleanAttribute });
  /** Time between two ticks, in milliseconds. */
  readonly interval = input(this.defaults.interval ?? 1000, {
    transform: (value: unknown) => numberAttribute(value, 1000),
  });
  readonly thresholds = input<BsCountdownThresholds>();
  /** Keeps the countdown under this name when the page is loaded again. */
  readonly persistKey = input<string>();
  readonly storage = input<'local' | 'session' | BsCountdownStorage>(
    this.defaults.storage ?? 'local',
  );
  /** Whether it is no longer kept once it is over. The next page then begins anew. */
  readonly clearOnFinish = input(false, { transform: booleanAttribute });
  /** How far the server's clock is ahead of the one here, in milliseconds. Only for `until`. */
  readonly serverTimeOffsetMs = input(0, {
    transform: (value: unknown) => numberAttribute(value, 0),
  });

  readonly layout = input<BsCountdownLayout>(this.config.layout ?? 'inline');
  /** `auto`, `compact` as in `2d 4h 15m`, or tokens such as `DD:HH:mm:ss` and `mm:ss.S`. */
  readonly format = input(this.config.format ?? 'auto');
  readonly locale = input<string>(this.config.locale ?? ɵinjectLocale());
  readonly numerals = input<BsCountdownNumerals | undefined>(this.config.numerals);
  /** In pixels. */
  readonly ringSize = input(96, { transform: (value: unknown) => numberAttribute(value, 96) });
  /** For the box of each unit. */
  readonly itemClass = input(this.config.itemClass ?? '');
  /** For the name of each unit. */
  readonly labelClass = input(this.config.labelClass ?? '');
  readonly appearance = input<BsAppearance>();
  /** Whether screen readers hear of thresholds and of the end. */
  readonly announce = input(true, { transform: booleanAttribute });

  readonly started = output<BsCountdownSnapshot>();
  readonly paused = output<BsCountdownSnapshot>();
  readonly resumed = output<BsCountdownSnapshot>();
  /** It went back to the beginning. */
  readonly resetDone = output<BsCountdownSnapshot>();
  readonly stopped = output<BsCountdownSnapshot>();
  readonly tick = output<BsCountdownSnapshot>();
  readonly thresholdReached = output<{
    threshold: BsCountdownMark;
    snapshot: BsCountdownSnapshot;
  }>();
  /** `expiredWhileOffline` when it ended while there was no page. */
  readonly finished = output<{ snapshot: BsCountdownSnapshot; expiredWhileOffline: boolean }>();

  protected readonly look = injectBsAppearance(this.appearance, 'countdown');
  protected readonly content = contentChild(BsCountdownContent);
  /** The one that is shown. */
  private readonly current = signal<BsCountdownTimer | undefined>(undefined);
  private own?: BsCountdownTimer;
  private keptAs?: string;
  private readonly destroyRef = inject(DestroyRef);
  /** Not before the first drawing, which has to be the same as on a server. */
  private isInPage = false;
  private readonly say = ɵinjectStatus();
  private readonly sayNow = ɵinjectStatus('alert');
  private readonly page = isPlatformBrowser(inject(PLATFORM_ID))
    ? inject(DOCUMENT).defaultView
    : null;

  readonly status = computed(() => this.current()?.status() ?? 'idle');
  readonly remainingMs = computed(() => this.current()?.remainingMs() ?? 0);
  /** How much of it is over, from 0 to 100. */
  readonly progress = computed(() => this.current()?.progress() ?? 0);
  readonly level = computed(() => this.current()?.level() ?? 'normal');

  private readonly options = computed<BsCountdownOptions>(() => ({
    duration: this.duration(),
    until: this.until(),
    timezone: this.timezone(),
    parse: this.parse(),
    interval: this.interval(),
    thresholds: this.thresholds(),
    persistKey: this.persistKey(),
    storage: this.storage(),
    clearOnFinish: this.clearOnFinish(),
  }));

  protected readonly classes = computed(() => {
    const level = this.level();
    return `is-${this.layout()} is-${level} ${level === 'normal' ? '' : `theme-${level}`}`;
  });
  /** `auto` goes by the whole time, so that it does not change its width on the way. */
  private readonly tokens = computed(() => {
    const format = this.format();
    if (format !== 'auto' && format !== 'compact') return format;
    const whole = this.current()?.durationMs() ?? 0;
    return whole >= DAY ? 'DD:HH:mm:ss' : whole >= HOUR ? 'HH:mm:ss' : 'mm:ss';
  });
  private readonly write = computed(() => {
    const formats = [1, 2, 3].map(
      (minimumIntegerDigits) =>
        new Intl.NumberFormat(this.locale(), {
          minimumIntegerDigits,
          useGrouping: false,
          numberingSystem: this.numerals(),
        }),
    );
    return (value: number, digits: number) => formats[Math.min(digits, 3) - 1].format(value);
  });

  readonly formatted = computed(() =>
    this.format() === 'compact'
      ? this.inWords(3, 'narrow')
      : formatTokens(this.remainingMs(), this.tokens(), this.write()),
  );
  protected readonly cards = computed(() => {
    const units = UNITS.filter(([letter]) => this.tokens().includes(letter));
    const format = units.map(([letter]) => letter + letter).join('|');
    const values = formatTokens(this.remainingMs(), format, this.write()).split('|');
    const parts = this.current()?.parts();
    return units.map(([, unit], index) => ({
      unit,
      value: values[index],
      label: this.unit(unit, 'long')
        .formatToParts(parts?.[`${unit}s`] ?? 0)
        .find(({ type }) => type === 'unit')?.value,
    }));
  });
  protected readonly context = computed<BsCountdownContext | null>(() => {
    const timer = this.current();
    if (!timer) return null;
    const snapshot = timer.snapshot();
    return { ...snapshot, $implicit: snapshot, formatted: this.formatted() };
  });

  constructor() {
    effect((onCleanup) => {
      const given = this.timer();
      const options = given ? null : this.options();
      untracked(() => {
        if (options) this.setUp(options);
        const timer = given ?? this.own!;
        this.current.set(timer);
        const events = timer.events.subscribe((event) => this.tell(event));
        onCleanup(() => events.unsubscribe());
      });
    });
    effect(() => {
      const offset = this.serverTimeOffsetMs();
      untracked(() => this.own?.setServerTimeOffset(offset));
    });
    afterNextRender(() => {
      this.isInPage = true;
      this.begin();
    });
    this.destroyRef.onDestroy(() => this.own?.destroy());
  }

  /** From where it is. After the end, from the beginning. */
  start(): void {
    this.current()?.start();
  }

  pause(): void {
    this.current()?.pause();
  }

  resume(): void {
    this.current()?.resume();
  }

  /** Back to the beginning. One that runs goes on from there. */
  reset(): void {
    this.current()?.reset();
  }

  /** Ends it without `finished`, back at the beginning. */
  stop(): void {
    this.current()?.stop();
  }

  /** Forgets what is kept for the next page. */
  clearPersisted(): void {
    this.current()?.clearPersisted();
  }

  private setUp(options: BsCountdownOptions): void {
    const all = { ...options, serverTimeOffsetMs: this.serverTimeOffsetMs() };
    if (this.own) {
      this.own.configure(all);
      // What is kept there belongs to the settings from before.
      if (options.persistKey === this.keptAs) this.own.clearPersisted();
    } else {
      this.own = new BsCountdownTimer(all, this.page);
    }
    this.keptAs = options.persistKey;
    // Once somebody listens.
    if (this.isInPage) queueMicrotask(() => this.begin());
  }

  private begin(): void {
    if (this.destroyRef.destroyed || this.timer()) return;
    if (!this.own!.restore() && this.autoStart()) this.own!.start();
  }

  private tell(event: BsCountdownEvent): void {
    const { type, snapshot } = event;
    const labels = this.config.labels ?? {};
    if (type === 'threshold') {
      const left = labels.left ?? ((time: string) => `${time} left`);
      if (this.announce()) this.say(left(this.inWords(2, 'long')));
      this.thresholdReached.emit({ threshold: event.threshold, snapshot });
    } else if (type === 'finished') {
      if (this.announce()) this.sayNow(labels.finished ?? 'The time is up');
      this.finished.emit({ snapshot, expiredWhileOffline: event.expiredWhileOffline });
    } else {
      // Said again the next time.
      if (type === 'started' || type === 'reset') [this.say, this.sayNow].forEach((say) => say(''));
      const outputs = {
        started: this.started,
        paused: this.paused,
        resumed: this.resumed,
        reset: this.resetDone,
        stopped: this.stopped,
        tick: this.tick,
      };
      outputs[type].emit(snapshot);
    }
  }

  private inWords(count: number, unitDisplay: 'narrow' | 'long'): string {
    return formatWords(this.remainingMs(), count, (value, unit) =>
      this.unit(unit, unitDisplay).format(value),
    );
  }

  private unit(unit: string, unitDisplay: 'narrow' | 'long'): Intl.NumberFormat {
    return new Intl.NumberFormat(this.locale(), {
      style: 'unit',
      unit,
      unitDisplay,
      numberingSystem: this.numerals(),
    });
  }
}
