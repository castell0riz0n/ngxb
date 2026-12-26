import { DestroyRef, Directive, DOCUMENT, inject, input } from '@angular/core';
import { ɵtrackDrag } from '@whiteink/ngxb';
import type { BsSchedulerExternalItem } from './model';

/** What a scheduler does with something that is dragged over it. */
export interface ɵDropTarget {
  preview(point: PointerEvent | null, item: BsSchedulerExternalItem): void;
  receive(point: PointerEvent, item: BsSchedulerExternalItem): void;
}

/** The schedulers on the page, by their elements. */
export const ɵdropTargets = new WeakMap<Element, ɵDropTarget>();

/** Something outside a scheduler, such as a task in a list, that can be dragged onto it. */
@Directive({
  selector: '[bsSchedulerItem]',
  host: {
    '[style.touch-action]': '"none"',
    '[style.cursor]': '"grab"',
    '(pointerdown)': 'onPointerDown($event)',
  },
})
export class BsSchedulerItem {
  readonly item = input.required<BsSchedulerExternalItem>({ alias: 'bsSchedulerItem' });
  private readonly document = inject(DOCUMENT);
  private stop = () => {};

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stop());
  }

  protected onPointerDown(down: PointerEvent): void {
    if (down.button !== 0) return;
    const { document } = this;
    const item = this.item();
    let ghost: HTMLElement | null = null;
    let over: ɵDropTarget | undefined;
    this.stop = ɵtrackDrag(down, {
      onMove: (event) => {
        ghost ??= addGhost(document, item.title);
        ghost.style.translate = `${event.clientX + 8}px ${event.clientY + 8}px`;
        const below = document.elementFromPoint(event.clientX, event.clientY);
        const next = ɵdropTargets.get(below?.closest('bs-scheduler') ?? document.body);
        if (next !== over) over?.preview(null, item);
        over = next;
        over?.preview(event, item);
      },
      onEnd: (isDone, event) => {
        ghost?.remove();
        over?.preview(null, item);
        if (isDone && event) over?.receive(event, item);
      },
    });
  }
}

function addGhost(document: Document, title: string): HTMLElement {
  const ghost = document.createElement('div');
  ghost.textContent = title;
  ghost.ariaHidden = 'true';
  ghost.className = 'badge theme-primary';
  ghost.style.cssText =
    'position: fixed; top: 0; left: 0; z-index: var(--bs-z-tooltip, 1080); pointer-events: none';
  document.body.append(ghost);
  return ghost;
}
