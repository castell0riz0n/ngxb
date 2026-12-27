import { DestroyRef, inject, Service, signal, Signal } from '@angular/core';
import { ɵBsBrowser, ɵcallerDestroyRef, ɵlisten } from '@whiteink/ngxb';
import { Observable, Subject } from 'rxjs';

interface Channel {
  messages: Subject<unknown>;
  send: (payload: unknown) => void;
}

const PING = 'ngxb-broadcast:';

/**
 * Messages between the tabs of an app. The tab that sends one does not get it. Any page of the same
 * origin can send, so check what comes in where it matters.
 */
@Service()
export class BsBroadcastService {
  private readonly browser = inject(ɵBsBrowser);
  private readonly destroyRef = inject(DestroyRef);
  private readonly channels = new Map<string, Channel>();

  /** `payload` is copied, so it can hold data but no functions. */
  send<T>(channel: string, payload: T): void {
    this.open(channel).send(payload);
  }

  /** Ends with the app. In a component, end it with `takeUntilDestroyed()`, or take `toSignal`. */
  on<T>(channel: string): Observable<T> {
    return this.open(channel).messages.asObservable() as Observable<T>;
  }

  /** The last message. In an injection context, it listens as long as the component is there. */
  toSignal<T>(channel: string, initialValue: T): Signal<T> {
    const last = signal(initialValue);
    const subscription = this.on<T>(channel).subscribe((payload) => last.set(payload));
    ɵcallerDestroyRef()?.onDestroy(() => subscription.unsubscribe());
    return last.asReadonly();
  }

  private open(name: string): Channel {
    let channel = this.channels.get(name);
    if (!channel) this.channels.set(name, (channel = this.create(name)));
    return channel;
  }

  private create(name: string): Channel {
    const messages = new Subject<unknown>();
    const window = this.browser.window as (Window & typeof globalThis) | null;
    this.destroyRef.onDestroy(() => messages.complete());
    // Node has channels too, but there they would reach other requests.
    if (!window) return { messages, send: () => {} };
    if (window.BroadcastChannel) {
      const channel = new window.BroadcastChannel(name);
      channel.onmessage = ({ data }) => messages.next(data);
      this.destroyRef.onDestroy(() => channel.close());
      return { messages, send: (payload) => channel.postMessage(payload) };
    }
    const end = ɵlisten(window, ['storage'], (event) => {
      const { key, newValue } = event as StorageEvent;
      if (key === PING + name && newValue) messages.next(JSON.parse(newValue).payload);
    });
    this.destroyRef.onDestroy(end);
    return {
      messages,
      send: (payload) => {
        // Other tabs hear of a change. That it goes again at once does not matter to them.
        window.localStorage.setItem(PING + name, JSON.stringify({ payload }));
        window.localStorage.removeItem(PING + name);
      },
    };
  }
}
