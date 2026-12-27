import { computed, inject, Service, Signal } from '@angular/core';
import { ɵBsBrowser, ɵinjectBsConfig, ɵlisten } from '@whiteink/ngxb';
import './config';

export interface BsStorageOptions {
  /** How long it counts, in milliseconds. After that it is as if it had never been there. */
  ttlMs?: number;
}

/** What is kept, as JSON. */
interface Kept {
  value: unknown;
  until?: number;
}

/** The longest that a timer can wait. */
const LONGEST = 2 ** 31 - 1;

/**
 * Keeps values as JSON under a prefix. Where the browser has no storage or refuses it, and on a
 * server, they are only kept in memory.
 */
export class BsStorageArea {
  private readonly memory = new Map<string, string>();
  private readonly watched = new Map<string, { signal: Signal<unknown>; update: () => void }>();

  /** @internal */
  constructor(
    private readonly browser: ɵBsBrowser,
    private readonly store: Storage | null,
    private readonly prefix: string,
  ) {}

  /** What was kept, or the fallback: also when its time is over or it cannot be read. */
  get<T>(key: string): T | null;
  get<T>(key: string, fallback: T): T;
  get<T>(key: string, fallback: T | null = null): T | null {
    const kept = this.read(key);
    return kept ? (kept.value as T) : fallback;
  }

  /** Gives `false` when the browser refuses, mostly because the storage is full. */
  set<T>(key: string, value: T, { ttlMs }: BsStorageOptions = {}): boolean {
    // JSON has no `undefined`.
    if (value === undefined) {
      this.remove(key);
      return true;
    }
    const kept: Kept = ttlMs === undefined ? { value } : { value, until: Date.now() + ttlMs };
    const text = JSON.stringify(kept);
    try {
      if (this.store) this.store.setItem(this.prefix + key, text);
      else this.memory.set(this.prefix + key, text);
    } catch {
      return false;
    }
    this.watched.get(key)?.update();
    return true;
  }

  has(key: string): boolean {
    return this.read(key) !== null;
  }

  remove(key: string): void {
    this.drop(key);
    this.watched.get(key)?.update();
  }

  /** Removes what begins with `prefix`, or all of it. What others keep there stays. */
  clear(prefix = ''): void {
    const names = this.store ? Object.keys(this.store) : [...this.memory.keys()];
    for (const name of names)
      if (name.startsWith(this.prefix + prefix)) this.remove(name.slice(this.prefix.length));
  }

  /** The value as a signal. It follows changes of this tab and, except for a session, of others. */
  watch<T>(key: string, fallback: T): Signal<T> {
    let watched = this.watched.get(key);
    if (!watched) {
      let update = () => {};
      let timer: ReturnType<typeof setTimeout> | undefined;
      const signal = this.browser.watch<Kept | null>(
        this.browser.window ? null : this.read(key),
        () => {
          const kept = this.read(key);
          clearTimeout(timer);
          if (kept?.until)
            timer = setTimeout(() => update(), Math.min(kept.until - Date.now() + 1, LONGEST));
          return kept;
        },
        (changed, window) => {
          update = changed;
          const end = ɵlisten(window, ['storage'], (event) => {
            const { key: name, storageArea } = event as StorageEvent;
            // Without a name, all of it was cleared.
            if (storageArea === this.store && (!name || name === this.prefix + key)) changed();
          });
          return () => {
            end();
            clearTimeout(timer);
          };
        },
      );
      watched = { signal, update: () => update() };
      this.watched.set(key, watched);
    }
    const { signal } = watched as { signal: Signal<Kept | null> };
    return computed(() => {
      const kept = signal();
      return kept ? (kept.value as T) : fallback;
    });
  }

  private read(key: string): Kept | null {
    const name = this.prefix + key;
    const text = this.store ? this.store.getItem(name) : (this.memory.get(name) ?? null);
    if (text === null) return null;
    let kept: Kept | null;
    try {
      kept = JSON.parse(text);
    } catch {
      return null;
    }
    // Something else may have been written there.
    if (typeof kept !== 'object' || kept === null || !('value' in kept)) return null;
    if (kept.until === undefined || kept.until > Date.now()) return kept;
    this.drop(key);
    return null;
  }

  private drop(key: string): void {
    if (this.store) this.store.removeItem(this.prefix + key);
    else this.memory.delete(this.prefix + key);
  }
}

/** `localStorage`, which stays, and as `session` the `sessionStorage` of a tab. */
@Service()
export class BsStorageService extends BsStorageArea {
  readonly session: BsStorageArea;

  constructor() {
    const browser = inject(ɵBsBrowser);
    const prefix = ɵinjectBsConfig().services?.storagePrefix ?? 'ngxb:';
    super(browser, open(browser, 'localStorage'), prefix);
    this.session = new BsStorageArea(browser, open(browser, 'sessionStorage'), prefix);
  }
}

/** Only to ask for it can fail, where people block cookies. */
function open({ window }: ɵBsBrowser, name: 'localStorage' | 'sessionStorage'): Storage | null {
  try {
    return window?.[name] ?? null;
  } catch {
    return null;
  }
}
