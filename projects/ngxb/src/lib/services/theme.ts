import { computed, effect, inject, linkedSignal, Service } from '@angular/core';
import { ɵBsBrowser } from '@whiteink/ngxb';
import { BsBreakpointService } from './breakpoint';
import { BsStorageService } from './storage';

/** `auto` is what the system of the person says. */
export type BsColorMode = 'light' | 'dark' | 'auto';

const KEY = 'color-mode';

/** Light or dark: writes `<html data-bs-theme>`, remembers the choice, and tells the other tabs. */
@Service()
export class BsThemeService {
  private readonly storage = inject(BsStorageService);
  private readonly stored = this.storage.watch<BsColorMode>(KEY, 'auto');
  private readonly system = inject(BsBreakpointService).prefersColorScheme;

  /** What people chose. Set it to change it. */
  readonly mode = linkedSignal<BsColorMode>(() => {
    const mode = this.stored();
    return mode === 'light' || mode === 'dark' ? mode : 'auto';
  });
  /** What that comes to. */
  readonly current = computed(() => {
    const mode = this.mode();
    return mode === 'auto' ? this.system() : mode;
  });

  constructor() {
    const root = inject(ɵBsBrowser).document.documentElement;
    effect(() => {
      const mode = this.mode();
      if (mode === 'auto') root.removeAttribute('data-bs-theme');
      else root.setAttribute('data-bs-theme', mode);
      if (mode !== this.storage.get<BsColorMode>(KEY, 'auto')) this.storage.set(KEY, mode);
    });
  }
}
