import { DestroyRef, inject, Service } from '@angular/core';
import { ɵcallerDestroyRef } from '@whiteink/ngxb';
import { filter, map, Observable, Subject, take, takeUntil } from 'rxjs';

/**
 * The events of your app and what each carries. Add yours with
 * `declare module '@whiteink/ngxb/services' { interface BsEventMap { 'cart.added': { id: string } } }`.
 */
export interface BsEventMap {}

/** Tells parts of an app about something, without that they know each other. */
@Service()
export class BsEventBusService {
  private readonly events = new Subject<{ key: string; payload: unknown }>();

  constructor() {
    inject(DestroyRef).onDestroy(() => this.events.complete());
  }

  emit<K extends keyof BsEventMap>(key: K, payload: BsEventMap[K]): void {
    this.events.next({ key, payload });
  }

  /**
   * Only what comes from now on. In an injection context, or with a `destroyRef`, it ends with the
   * component.
   */
  on<K extends keyof BsEventMap>(
    key: K,
    destroyRef: DestroyRef | null = ɵcallerDestroyRef(),
  ): Observable<BsEventMap[K]> {
    const gone = new Subject<void>();
    destroyRef?.onDestroy(() => gone.next());
    return this.events.pipe(
      filter((event) => event.key === key),
      map(({ payload }) => payload as BsEventMap[K]),
      takeUntil(gone),
    );
  }

  /** The next one, and then no more. */
  once<K extends keyof BsEventMap>(
    key: K,
    destroyRef: DestroyRef | null = ɵcallerDestroyRef(),
  ): Observable<BsEventMap[K]> {
    return this.on(key, destroyRef).pipe(take(1));
  }
}
