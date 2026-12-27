import { isPlatformBrowser } from '@angular/common';
import {
  ApplicationRef,
  DestroyRef,
  DOCUMENT,
  inject,
  makeStateKey,
  PLATFORM_ID,
  Service,
  Signal,
  signal,
  TransferState,
} from '@angular/core';

const DRAWN = makeStateKey<true>('ngxb-drawn');

/** What services ask the browser. On a server there is no window. */
@Service()
export class ɵBsBrowser {
  readonly document = inject(DOCUMENT);
  readonly window = isPlatformBrowser(inject(PLATFORM_ID)) ? this.document.defaultView : null;
  private readonly app = inject(ApplicationRef);
  private readonly destroyRef = inject(DestroyRef);
  /** Until the app has taken over a page that a server drew, it has to say what the server said. */
  private readonly takesOver: boolean;

  constructor() {
    const state = inject(TransferState);
    if (!this.window) state.set(DRAWN, true);
    this.takesOver = !!this.window && state.hasKey(DRAWN);
    if (this.takesOver) void this.app.whenStable().then(() => state.remove(DRAWN));
  }

  /**
   * Something that the browser knows, and a server does not. `listen` gets what to call after a
   * change, and gives back what ends that.
   */
  watch<T>(
    onServer: T,
    read: (window: Window) => T,
    listen: (update: () => void, window: Window) => (() => void) | void,
    equal?: (a: T, b: T) => boolean,
  ): Signal<T> {
    const { window } = this;
    if (!window) return signal(onServer).asReadonly();
    const value = signal(this.takesOver ? onServer : read(window), { equal });
    const update = () => value.set(read(window));
    if (this.takesOver) void this.app.whenStable().then(update);
    const end = listen(update, window);
    if (end) this.destroyRef.onDestroy(end);
    return value.asReadonly();
  }
}

/** Listens to events until the function that it gives back is called. */
export function ɵlisten(
  target: EventTarget,
  types: readonly string[],
  run: (event: Event) => void,
  options: AddEventListenerOptions = {},
): () => void {
  for (const type of types) target.addEventListener(type, run, options);
  return () => {
    for (const type of types) target.removeEventListener(type, run, options);
  };
}

/** What ends with the caller, where there is one: outside of an injection context, there is none. */
export function ɵcallerDestroyRef(): DestroyRef | null {
  try {
    return inject(DestroyRef);
  } catch {
    return null;
  }
}
