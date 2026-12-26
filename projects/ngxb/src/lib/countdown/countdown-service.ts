import { ɵinjectBsConfig } from '@whiteink/ngxb';
import { timerDefaults } from './countdown-config';
import { DestroyRef, DOCUMENT, inject, PLATFORM_ID, Service } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { BsCountdownOptions, BsCountdownSnapshot, BsCountdownTimer } from './countdown-timer';

/** Countdowns with a name, which go on while people move from page to page. */
@Service()
export class BsCountdownService {
  private readonly timers = new Map<string, BsCountdownTimer>();
  private readonly page = isPlatformBrowser(inject(PLATFORM_ID))
    ? inject(DOCUMENT).defaultView
    : null;

  private readonly defaults = timerDefaults(ɵinjectBsConfig().countdown);

  constructor() {
    inject(DestroyRef).onDestroy(() => this.timers.forEach((timer) => timer.destroy()));
  }

  /**
   * Makes a countdown, or gives the one that already has this name, as it is. With a `persistKey`,
   * it goes on where the last page left it. Otherwise it waits for `start`, or for `autoStart`.
   */
  create(id: string, options: BsCountdownOptions): BsCountdownTimer {
    const old = this.timers.get(id);
    if (old) return old;
    const timer = new BsCountdownTimer({ ...this.defaults, ...options }, this.page);
    this.timers.set(id, timer);
    if (!timer.restore() && options.autoStart) timer.start();
    return timer;
  }

  get(id: string): BsCountdownTimer | undefined {
    return this.timers.get(id);
  }

  start(id: string): void {
    this.find(id).start();
  }

  pause(id: string): void {
    this.find(id).pause();
  }

  resume(id: string): void {
    this.find(id).resume();
  }

  /** Back to the beginning. One that runs goes on from there. */
  reset(id: string): void {
    this.find(id).reset();
  }

  /** Ends it without `finished`, back at the beginning. */
  stop(id: string): void {
    this.find(id).stop();
  }

  getSnapshot(id: string): BsCountdownSnapshot | null {
    return this.timers.get(id)?.snapshot() ?? null;
  }

  /** Forgets it, but not what is kept for the next page. */
  remove(id: string): void {
    this.timers.get(id)?.destroy();
    this.timers.delete(id);
  }

  private find(id: string): BsCountdownTimer {
    const timer = this.timers.get(id);
    if (!timer) throw new Error(`There is no countdown "${id}". Make it with create() first.`);
    return timer;
  }
}
