import { computed, inject, Service, signal } from '@angular/core';
import { ɵBsBrowser, ɵlisten } from '@whiteink/ngxb';

/** Whether people see the page, or have another tab in front of it. */
@Service()
export class BsPageVisibilityService {
  private readonly hidden = signal<Date | null>(null);
  private readonly visible = signal<Date | null>(null);
  private readonly duration = signal(0);

  readonly state = inject(ɵBsBrowser).watch<DocumentVisibilityState>(
    'visible',
    ({ document }) => document.visibilityState,
    (update, { document }) =>
      ɵlisten(document, ['visibilitychange'], () => {
        const now = new Date();
        const since = this.hidden();
        if (document.visibilityState === 'hidden') {
          this.hidden.set(now);
        } else {
          this.visible.set(now);
          if (since) this.duration.set(now.getTime() - since.getTime());
        }
        update();
      }),
  );
  readonly isVisible = computed(() => this.state() === 'visible');
  /** `null` until it happens for the first time. */
  readonly lastHiddenAt = this.hidden.asReadonly();
  /** When people came back. `null` until then. */
  readonly lastVisibleAt = this.visible.asReadonly();
  /** How long it was hidden the last time, once people are back. */
  readonly hiddenDurationMs = this.duration.asReadonly();
}
