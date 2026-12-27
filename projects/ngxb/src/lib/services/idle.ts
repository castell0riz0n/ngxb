import { computed, DestroyRef, inject, Service, signal } from '@angular/core';
import { ɵBsBrowser, ɵlisten } from '@whiteink/ngxb';
import type { Subscription } from 'rxjs';
import { BsBroadcastService } from './broadcast';

export interface BsIdleOptions {
  /** Default 5 minutes. */
  timeoutMs?: number;
  /** Whether what people do in another tab of the app counts, too. Default false. */
  syncTabs?: boolean;
}

const EVENTS = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'scroll', 'touchstart'];
const CHANNEL = 'ngxb-idle';
/** A mouse that moves tells so many times a second. */
const PAUSE = 1000;

/** Whether people have done nothing for some time. It only looks between `start` and `stop`. */
@Service()
export class BsIdleService {
  private readonly browser = inject(ɵBsBrowser);
  private readonly broadcast = inject(BsBroadcastService);
  private readonly idle = signal(false);
  private readonly running = signal(false);
  private readonly last = signal(Date.now());
  private readonly now = signal(Date.now());
  private timeoutMs = 0;
  private syncTabs = false;
  private heard = 0;
  private timer?: ReturnType<typeof setTimeout>;
  private stops: (() => void)[] = [];

  readonly isIdle = this.idle.asReadonly();
  readonly isRunning = this.running.asReadonly();
  readonly lastActiveAt = computed(() => new Date(this.last()));
  /** Since when nothing happened. 0 until `isIdle`, and then new each second. */
  readonly idleDurationMs = computed(() => (this.idle() ? this.now() - this.last() : 0));

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stop());
  }

  /** Starts from the beginning. */
  start({ timeoutMs = 5 * 60_000, syncTabs = false }: BsIdleOptions = {}): void {
    this.stop();
    const { window } = this.browser;
    if (!window) return;
    this.timeoutMs = timeoutMs;
    this.syncTabs = syncTabs;
    this.running.set(true);
    const options = { passive: true, capture: true };
    this.stops.push(
      ɵlisten(window, EVENTS, () => this.onActivity(), options),
      ɵlisten(window.document, ['visibilitychange'], () => {
        if (window.document.visibilityState === 'visible') this.onActivity();
      }),
    );
    if (syncTabs) {
      const others: Subscription = this.broadcast.on(CHANNEL).subscribe(() => this.wake());
      this.stops.push(() => others.unsubscribe());
    }
    this.wake();
  }

  stop(): void {
    clearTimeout(this.timer);
    this.stops.forEach((stop) => stop());
    this.stops = [];
    this.running.set(false);
    this.idle.set(false);
  }

  /** As if someone had just done something. */
  reset(): void {
    if (this.running()) this.act();
  }

  private onActivity(): void {
    const now = Date.now();
    if (now - this.heard < PAUSE) return;
    this.heard = now;
    // The device slept, and its timers with it. The time is over, so say so before it begins anew.
    if (!this.idle() && now - this.last() >= this.timeoutMs) this.look();
    else this.act();
  }

  private act(): void {
    this.wake();
    if (this.syncTabs) this.broadcast.send(CHANNEL, null);
  }

  private wake(): void {
    this.last.set(Date.now());
    this.idle.set(false);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.look(), this.timeoutMs);
  }

  private look(): void {
    clearTimeout(this.timer);
    this.now.set(Date.now());
    this.idle.set(true);
    this.timer = setTimeout(() => this.look(), 1000);
  }
}
