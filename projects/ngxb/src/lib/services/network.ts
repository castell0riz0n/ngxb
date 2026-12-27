import { computed, inject, Service } from '@angular/core';
import { ɵBsBrowser, ɵlisten } from '@whiteink/ngxb';

/** Only some browsers have it, and TypeScript does not know it. */
interface Connection extends EventTarget {
  effectiveType?: string;
  downlink?: number;
  rtt?: number;
  saveData?: boolean;
}

const connectionOf = (window: Window) =>
  (window.navigator as Navigator & { connection?: Connection }).connection;

/**
 * Whether there is a network. That it is online does not mean that a server can be reached. What
 * the browser does not tell is `null`.
 */
@Service()
export class BsNetworkService {
  private readonly browser = inject(ɵBsBrowser);
  private readonly connection = this.browser.watch(
    {},
    (window) => {
      const { effectiveType, downlink, rtt, saveData } = connectionOf(window) ?? {};
      return { effectiveType, downlink, rtt, saveData } as Partial<Connection>;
    },
    (update, window) => {
      const connection = connectionOf(window);
      return connection && ɵlisten(connection, ['change'], update);
    },
  );

  readonly isOnline = this.browser.watch(
    true,
    ({ navigator }) => navigator.onLine,
    (update, window) => ɵlisten(window, ['online', 'offline'], update),
  );
  /** Such as `'4g'`. */
  readonly effectiveType = computed(() => this.connection().effectiveType ?? null);
  /** In megabits per second. */
  readonly downlink = computed(() => this.connection().downlink ?? null);
  /** How long an answer takes, in milliseconds. */
  readonly rtt = computed(() => this.connection().rtt ?? null);
  /** Whether people asked for less data. */
  readonly saveData = computed(() => this.connection().saveData ?? null);
}
