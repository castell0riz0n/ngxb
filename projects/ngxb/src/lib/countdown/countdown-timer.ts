import { computed, Signal, signal } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import {
  BsCountdownDuration,
  BsCountdownLevel,
  BsCountdownParser,
  BsCountdownParts,
  BsCountdownThresholds,
  BsCountdownUntil,
  durationToMs,
  Mark,
  toMarks,
  untilToMs,
} from './countdown-math';
import { ɵroundUp as roundUp, ɵSECOND as SECOND, ɵtoParts as toParts } from '@whiteink/ngxb';

export type BsCountdownStatus = 'idle' | 'running' | 'paused' | 'completed';

/** Where a countdown is kept. `localStorage` is one. */
export interface BsCountdownStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** Give it a `duration`, or the moment `until` which it counts. */
export interface BsCountdownOptions {
  duration?: BsCountdownDuration;
  until?: BsCountdownUntil;
  /** Where the clock on the wall is, for texts without `Z` or `+03:30`: such as `'Asia/Tehran'`. */
  timezone?: string;
  /** Reads texts that the library cannot. */
  parse?: BsCountdownParser;
  /** Time between two ticks, in milliseconds. Default 1000. */
  interval?: number;
  thresholds?: BsCountdownThresholds;
  /** Keeps the countdown under this name when the page is loaded again. */
  persistKey?: string;
  /** Default `'local'`. */
  storage?: 'local' | 'session' | BsCountdownStorage;
  /** Whether it is no longer kept once it is over. The next page then begins anew. */
  clearOnFinish?: boolean;
  /** How far the server's clock is ahead of the one here, in milliseconds. Only for `until`. */
  serverTimeOffsetMs?: number;
  /** Whether it starts by itself, unless one was kept. Default false, and true for `bs-countdown`. */
  autoStart?: boolean;
}

/** A threshold that is reached. */
export type BsCountdownMark = Readonly<Mark>;

export interface BsCountdownSnapshot extends BsCountdownParts {
  status: BsCountdownStatus;
  remainingMs: number;
  /** How much of it is over, from 0 to 100. */
  progress: number;
  level: BsCountdownLevel;
  activeThreshold: BsCountdownMark | null;
}

export type BsCountdownEvent =
  | {
      type: 'started' | 'paused' | 'resumed' | 'reset' | 'stopped' | 'tick';
      snapshot: BsCountdownSnapshot;
    }
  | { type: 'threshold'; snapshot: BsCountdownSnapshot; threshold: BsCountdownMark }
  /** `expiredWhileOffline` when it ended while there was no page. */
  | { type: 'finished'; snapshot: BsCountdownSnapshot; expiredWhileOffline: boolean };

/** What is kept. */
interface Kept {
  status: 'running' | 'paused' | 'completed';
  targetAt: number | null;
  remainingMsWhenPaused: number | null;
  pausedAt: number | null;
  initialDurationMs: number;
  firedThresholds: number[];
}

/** Whether this runs in a page, and not on a server. */
export type Page = Pick<
  Window & typeof globalThis,
  'localStorage' | 'sessionStorage' | 'document'
> | null;

/**
 * One countdown. It compares the clock with the moment at which it ends, so it is right even after
 * the page has slept. Comes from `BsCountdownService.create`.
 */
export class BsCountdownTimer {
  private readonly changes = new Subject<BsCountdownEvent>();
  private readonly state = signal<BsCountdownStatus>('idle');
  private readonly left = signal(0);
  private readonly whole = signal(0);
  private readonly interval = signal(SECOND);
  private readonly reached = signal<BsCountdownMark | null>(null);

  readonly status: Signal<BsCountdownStatus> = this.state.asReadonly();
  /** As of the last tick. */
  readonly remainingMs: Signal<number> = this.left.asReadonly();
  /** How long it is from the beginning, in milliseconds. */
  readonly durationMs: Signal<number> = this.whole.asReadonly();
  /** How much of it is over, from 0 to 100. */
  readonly progress = computed(() => {
    const whole = this.whole();
    if (!whole) return this.state() === 'completed' ? 100 : 0;
    return Math.min(100, Math.max(0, (1 - this.left() / whole) * 100));
  });
  /** What is left. A second counts until it is over. */
  readonly parts = computed<BsCountdownParts>(
    () => toParts(roundUp(this.left(), Math.min(this.interval(), SECOND))),
    { equal: isSame },
  );
  readonly activeThreshold: Signal<BsCountdownMark | null> = this.reached.asReadonly();
  readonly level = computed<BsCountdownLevel>(() => this.reached()?.level ?? 'normal');
  /** Everything that happens to it. */
  readonly events: Observable<BsCountdownEvent> = this.changes.asObservable();

  private options: BsCountdownOptions = {};
  private marks: Mark[] = [];
  /** How many of the marks were reached. */
  private fired = 0;
  private targetAt = 0;
  private timeout: ReturnType<typeof setTimeout> | undefined;
  private isRestoring = false;

  /** @internal */
  constructor(
    options: BsCountdownOptions,
    private readonly page: Page,
  ) {
    this.configure(options);
  }

  /** Takes other settings, and is back at the beginning. */
  configure(options: BsCountdownOptions): void {
    this.halt();
    this.options = options;
    this.interval.set(Math.max(options.interval || SECOND, 10));
    this.toStart();
  }

  /** For an offset that is only known later. */
  setServerTimeOffset(serverTimeOffsetMs: number): void {
    this.options = { ...this.options, serverTimeOffsetMs };
    if (this.state() === 'idle') this.toStart();
    else if (this.state() === 'running') this.look();
  }

  /** From where it is. After the end, from the beginning. */
  start(): void {
    const status = this.state();
    if (status === 'running') return;
    if (status === 'paused') {
      this.resume();
      return;
    }
    this.toStart();
    this.run('started');
  }

  pause(): void {
    if (this.state() !== 'running') return;
    // It may be over, although no tick has said so yet.
    this.look();
    if (this.state() !== 'running') return;
    this.halt();
    this.state.set('paused');
    this.keep();
    this.emit('paused');
  }

  resume(): void {
    if (this.state() === 'paused') this.run('resumed');
  }

  /** Back to the beginning. One that runs goes on from there. */
  reset(): void {
    const isRunning = this.state() === 'running';
    this.halt();
    this.toStart();
    this.clearPersisted();
    this.emit('reset');
    if (isRunning) this.run();
  }

  /** Ends it without `finished`, back at the beginning. */
  stop(): void {
    if (this.state() === 'idle') return;
    this.halt();
    this.toStart();
    this.clearPersisted();
    this.emit('stopped');
  }

  snapshot(): BsCountdownSnapshot {
    return {
      ...this.parts(),
      status: this.state(),
      remainingMs: this.left(),
      progress: this.progress(),
      level: this.level(),
      activeThreshold: this.reached(),
    };
  }

  /** Forgets what is kept for the next page. */
  clearPersisted(): void {
    this.withStorage((storage, key) => storage.removeItem(key));
  }

  /**
   * Goes on where the last page left it. Whether there was something.
   * @internal
   */
  restore(): boolean {
    const kept = this.withStorage((storage, key) => read(storage.getItem(key)));
    if (!kept) return false;
    this.halt();
    this.isRestoring = true;
    this.whole.set(kept.initialDurationMs);
    this.marks = toMarks(this.options.thresholds ?? [], kept.initialDurationMs);
    this.targetAt = kept.targetAt ?? 0;
    this.left.set(
      kept.status === 'running'
        ? Math.max(0, this.targetAt - this.now())
        : (kept.remainingMsWhenPaused ?? 0),
    );
    this.fired = this.marks.filter(({ at }) => kept.firedThresholds.includes(at)).length;
    this.reached.set(this.marks[this.fired - 1] ?? null);
    if (kept.status !== 'running') this.state.set(kept.status);
    else if (this.left() > 0) this.run();
    else this.finish(true);
    this.isRestoring = false;
    return true;
  }

  /** @internal */
  destroy(): void {
    this.halt();
    this.changes.complete();
  }

  private now(): number {
    const { until, serverTimeOffsetMs = 0 } = this.options;
    // A length of time is the same on every clock.
    return Date.now() + (until === undefined ? 0 : serverTimeOffsetMs);
  }

  private toStart(): void {
    const { duration, until, timezone, parse, thresholds = [] } = this.options;
    if ((duration === undefined) === (until === undefined)) {
      throw new Error('A countdown needs either a duration or a moment until which it counts.');
    }
    const whole =
      until === undefined
        ? durationToMs(duration!)
        : Math.max(0, untilToMs(until, timezone, parse) - this.now());
    this.whole.set(whole);
    this.left.set(whole);
    this.marks = toMarks(thresholds, whole);
    this.fired = 0;
    this.reached.set(null);
    this.state.set('idle');
  }

  private run(event?: 'started' | 'resumed'): void {
    this.targetAt = this.now() + this.left();
    this.state.set('running');
    this.keep();
    if (event) this.emit(event);
    this.page?.document.addEventListener('visibilitychange', this.onVisible);
    this.look();
  }

  private halt(): void {
    clearTimeout(this.timeout);
    this.page?.document.removeEventListener('visibilitychange', this.onVisible);
  }

  /** Browsers let hidden pages wait, so the next tick may be late. */
  private readonly onVisible = () => {
    if (!this.page!.document.hidden) this.look();
  };

  /** Looks at the clock, says what has happened, and comes back at the next tick. */
  private look(): void {
    clearTimeout(this.timeout);
    this.left.set(Math.max(0, this.targetAt - this.now()));
    while (this.state() === 'running' && this.left() <= (this.marks[this.fired]?.at ?? -1)) {
      const threshold = this.marks[this.fired++];
      this.reached.set(threshold);
      this.keep();
      this.send({ type: 'threshold', snapshot: this.snapshot(), threshold });
    }
    // Whoever listens may have paused or stopped it.
    if (this.state() !== 'running') return;
    if (!this.left()) {
      this.finish(false);
      return;
    }
    // A server draws it once. The page then counts.
    if (!this.page) return;
    const interval = this.interval();
    // Just after a whole second, also when this one is late, and never later than a threshold.
    const tick = this.left() % interval || interval;
    const wait = Math.min(tick, this.left(), this.left() - (this.marks[this.fired]?.at ?? 0));
    this.timeout = setTimeout(() => {
      this.look();
      if (wait === tick && this.state() === 'running') this.emit('tick');
    }, wait + 1);
  }

  private finish(expiredWhileOffline: boolean): void {
    this.halt();
    this.left.set(0);
    this.fired = this.marks.length;
    this.reached.set(this.marks.at(-1) ?? null);
    this.state.set('completed');
    if (this.options.clearOnFinish) this.clearPersisted();
    else this.keep();
    this.send({ type: 'finished', snapshot: this.snapshot(), expiredWhileOffline });
  }

  private emit(type: Exclude<BsCountdownEvent['type'], 'threshold' | 'finished'>): void {
    this.send({ type, snapshot: this.snapshot() });
  }

  private send(event: BsCountdownEvent): void {
    // Nobody can listen yet to one that has just been made.
    if (this.isRestoring) queueMicrotask(() => this.changes.next(event));
    else this.changes.next(event);
  }

  private keep(): void {
    const status = this.state();
    if (status === 'idle') return;
    const kept: Kept = {
      status,
      targetAt: status === 'running' ? this.targetAt : null,
      remainingMsWhenPaused: status === 'paused' ? this.left() : null,
      pausedAt: status === 'paused' ? this.now() : null,
      initialDurationMs: this.whole(),
      firedThresholds: this.marks.slice(0, this.fired).map(({ at }) => at),
    };
    this.withStorage((storage, key) => storage.setItem(key, JSON.stringify(kept)));
  }

  private withStorage<T>(use: (storage: BsCountdownStorage, key: string) => T): T | undefined {
    const { persistKey, storage = 'local' } = this.options;
    if (!persistKey || !this.page) return undefined;
    // It may be forbidden or full. The countdown goes on without.
    try {
      const place = typeof storage === 'string' ? this.page[`${storage}Storage`] : storage;
      return use(place, `ngxb-countdown:${persistKey}`);
    } catch {
      return undefined;
    }
  }
}

/** Anyone can write there, so what makes no sense is as if there was nothing. */
function read(text: string | null): Kept | null {
  const kept = text && (JSON.parse(text) as Partial<Kept> | null);
  if (!kept) return null;
  const { status, targetAt, remainingMsWhenPaused, initialDurationMs, firedThresholds } = kept;
  const isValid =
    Number.isFinite(initialDurationMs) &&
    Array.isArray(firedThresholds) &&
    (status === 'completed' ||
      (status === 'running' && Number.isFinite(targetAt)) ||
      (status === 'paused' && Number.isFinite(remainingMsWhenPaused)));
  return isValid ? (kept as Kept) : null;
}

const isSame = (a: BsCountdownParts, b: BsCountdownParts) =>
  (Object.keys(a) as (keyof BsCountdownParts)[]).every((key) => a[key] === b[key]);
