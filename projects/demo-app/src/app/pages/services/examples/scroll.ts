import { Component, DestroyRef, inject } from '@angular/core';
import { BsScrollService } from '@whiteink/ngxb/services';

@Component({
  selector: 'app-scroll-example',
  template: `
    <div class="d-flex flex-wrap gap-3">
      <button
        type="button"
        class="btn-outline theme-secondary"
        (click)="scroll.scrollToTop(undefined, box)"
      >
        To the top
      </button>
      <button
        type="button"
        class="btn-outline theme-secondary"
        (click)="scroll.scrollToElement(target, { container: box, offset: 8 })"
      >
        To Friday
      </button>
      <button
        type="button"
        class="btn-outline theme-secondary"
        [attr.aria-pressed]="scroll.isLocked()"
        (click)="toggle()"
      >
        {{ scroll.isLocked() ? 'Let the page scroll' : 'Keep the page still' }}
      </button>
    </div>
    <div #box class="days border rounded p-3 mt-3" tabindex="0" role="region" aria-label="Days">
      <p>Monday</p>
      <p>Tuesday</p>
      <p>Wednesday</p>
      <p>Thursday</p>
      <p #target class="fw-bold">Friday</p>
      <p>Saturday</p>
      <p class="mb-0">Sunday</p>
    </div>
  `,
  styles: `
    .days {
      position: relative;
      block-size: 8rem;
      overflow: auto;
    }
  `,
})
export class ScrollExample {
  protected readonly scroll = inject(BsScrollService);

  constructor() {
    // Whoever leaves the page can scroll the next one.
    inject(DestroyRef).onDestroy(() => this.scroll.isLocked() && this.scroll.unlock('demo'));
  }

  protected toggle(): void {
    if (this.scroll.isLocked()) this.scroll.unlock('demo');
    else this.scroll.lock('demo');
  }
}
