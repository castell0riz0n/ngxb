import {
  afterNextRender,
  DestroyRef,
  DOCUMENT,
  ElementRef,
  inject,
  Injector,
  untracked,
} from '@angular/core';
import { ɵtransitionsEnd } from './transition';

const decode = (text: string): string => {
  try {
    return decodeURIComponent(text);
  } catch {
    return text;
  }
};

/**
 * Opens the element that `isMeant` is asked about, when the part of the address after `#` is its
 * id, and then scrolls to it.
 */
export function ɵonHash(isMeant: () => boolean, id: () => string, open: () => void): void {
  const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  const window = inject(DOCUMENT).defaultView;
  const destroyRef = inject(DestroyRef);
  const injector = inject(Injector);
  afterNextRender(() => {
    const { location } = window!;
    const isNamed = () =>
      untracked(() => isMeant() && location.hash !== '' && decode(location.hash.slice(1)) === id());
    let last: string | undefined;
    const look = () => {
      // Someone may have closed it since, and then something else in the address changes.
      if (location.hash === last) return;
      last = location.hash;
      if (!isNamed()) return;
      open();
      afterNextRender(
        async () => {
          await ɵtransitionsEnd(element);
          if (element.isConnected && isNamed()) element.scrollIntoView();
        },
        { injector },
      );
    };
    // The first one also hears of a router, which changes the address without a `hashchange`.
    const { navigation } = window as { navigation?: EventTarget };
    const [target, event] = navigation
      ? [navigation, 'currententrychange']
      : [window!, 'hashchange'];
    target.addEventListener(event, look);
    destroyRef.onDestroy(() => target.removeEventListener(event, look));
    look();
  });
}
