import { isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  ApplicationRef,
  computed,
  DestroyRef,
  inject,
  makeStateKey,
  PLATFORM_ID,
  Signal,
  signal,
  TransferState,
} from '@angular/core';

const TODAY = makeStateKey<[year: number, month: number, day: number]>('ngxb-today');

/**
 * What time it is. A server can be in another time zone, or have drawn the page days ago, so a
 * browser takes over the page with the server's day and only then looks at its own clock. It does
 * so once, or with `ticks` every minute.
 */
export function ɵinjectClock({ ticks }: { ticks: boolean }): {
  now: Signal<Date | null>;
  today: Signal<Date>;
} {
  const state = inject(TransferState);
  const app = inject(ApplicationRef);
  const destroyRef = inject(DestroyRef);
  const date = new Date();
  const [year, month, day] = state.get(TODAY, [
    date.getFullYear(),
    date.getMonth(),
    date.getDate(),
  ]);
  if (isPlatformBrowser(inject(PLATFORM_ID))) {
    // What is drawn later has nothing to take over.
    if (state.hasKey(TODAY)) void app.whenStable().then(() => state.remove(TODAY));
  } else {
    state.set(TODAY, [year, month, day]);
  }
  /** Null until the page is taken over. */
  const now = signal<Date | null>(null);
  afterNextRender(() => {
    const tick = () => now.set(new Date());
    tick();
    if (!ticks) return;
    const timer = setInterval(tick, 60_000);
    destroyRef.onDestroy(() => clearInterval(timer));
  });
  const today = computed(
    () => {
      const current = now();
      if (!current) return new Date(year, month, day);
      return new Date(current.getFullYear(), current.getMonth(), current.getDate());
    },
    { equal: (a, b) => a.getTime() === b.getTime() },
  );
  return { now: now.asReadonly(), today };
}
