import {
  afterRenderEffect,
  booleanAttribute,
  Directive,
  ElementRef,
  inject,
  input,
  model,
  output,
} from '@angular/core';
import { ɵonHash, ɵtransitionsEnd } from '@whiteink/ngxb';

let lastId = 0;

/** Something that slides open and closed. */
@Directive({
  selector: '[bsCollapse]',
  exportAs: 'bsCollapse',
  host: {
    class: 'collapse',
    '[id]': 'id()',
    '[class.show]': 'open()',
    '[class.collapse-horizontal]': 'horizontal()',
  },
})
export class BsCollapse {
  readonly open = model(false);
  /** Slides to the side instead of down. */
  readonly horizontal = input(false, { transform: booleanAttribute });

  /** Opens when the part of the address after `#` is its `id`. */
  readonly hash = input(false, { transform: booleanAttribute });

  /** Fully open. */
  readonly shown = output();
  /** Fully closed. */
  readonly hidden = output();

  readonly id = input(`bs-collapse-${++lastId}`);

  constructor() {
    const element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    ɵonHash(this.hash, this.id, () => this.open.set(true));
    let isFirst = true;
    afterRenderEffect((onCleanup) => {
      const open = this.open();
      // How it starts is no news.
      if (isFirst) {
        isFirst = false;
        return;
      }
      let isOver = false;
      onCleanup(() => (isOver = true));
      ɵtransitionsEnd(element).then(() => {
        if (!isOver) (open ? this.shown : this.hidden).emit();
      });
    });
  }

  toggle(): void {
    this.open.update((open) => !open);
  }
}

/** Opens and closes a collapse with a click. */
@Directive({
  selector: '[bsCollapseToggle]',
  host: {
    '[attr.aria-expanded]': 'collapse().open()',
    '[attr.aria-controls]': 'collapse().id()',
    '(click)': 'onClick($event)',
  },
})
export class BsCollapseToggle {
  readonly collapse = input.required<BsCollapse>({ alias: 'bsCollapseToggle' });

  protected onClick(event: Event): void {
    // It may be a link, but a checkbox has to change.
    if ((event.currentTarget as Element).tagName !== 'INPUT') event.preventDefault();
    this.collapse().toggle();
  }
}
