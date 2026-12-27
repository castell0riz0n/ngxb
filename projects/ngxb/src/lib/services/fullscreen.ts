import { computed, inject, Service } from '@angular/core';
import { ɵBsBrowser, ɵlisten } from '@whiteink/ngxb';

/** Lets an element, or the whole page, fill the screen. */
@Service()
export class BsFullscreenService {
  private readonly browser = inject(ɵBsBrowser);

  /** An iPhone has it only for videos. */
  readonly isSupported = this.browser.watch(
    false,
    ({ document }) => !!document.fullscreenEnabled,
    () => {},
  );
  readonly activeElement = this.browser.watch<Element | null>(
    null,
    ({ document }) => document.fullscreenElement ?? null,
    (update, { document }) => ɵlisten(document, ['fullscreenchange'], update),
  );
  readonly isFullscreen = computed(() => !!this.activeElement());

  /**
   * Gives `false` when the browser refuses. It only allows it in answer to a click or a key.
   */
  async enter(element?: HTMLElement): Promise<boolean> {
    try {
      await (element ?? this.browser.document.documentElement).requestFullscreen();
      return true;
    } catch {
      return false;
    }
  }

  async exit(): Promise<void> {
    if (this.activeElement()) await this.browser.document.exitFullscreen();
  }

  async toggle(element?: HTMLElement): Promise<boolean> {
    if (!this.isFullscreen()) return this.enter(element);
    await this.exit();
    return false;
  }
}
