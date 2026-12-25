import { computed, DOCUMENT, inject, Service, signal, untracked } from '@angular/core';

/** Something that lies over the page. */
export interface BsOverlayLayer {
  element: Element;
  /** Escape was pressed. The layer may refuse to close. */
  dismiss: () => void;
  /** Only hears Escape while focus is inside, for layers that leave the page usable. */
  needsFocus?: boolean;
}

/** What lies over the page, in order. Escape goes to the topmost layer only. */
@Service()
export class BsOverlayStackService {
  private readonly document = inject(DOCUMENT);
  private readonly layers = signal<readonly BsOverlayLayer[]>([]);
  readonly size = computed(() => this.layers().length);
  /** The modal dialog that makes everything outside it unusable, if there is one. */
  readonly topModal = computed(
    () => [...this.layers()].reverse().find(({ element }) => element.matches(':modal'))?.element,
  );

  /** Puts a layer on top. Returns a function that takes it away. */
  add(layer: BsOverlayLayer): () => void {
    // The end of the event's path, so a control inside a layer can keep Escape for itself.
    if (!untracked(this.layers).length) this.document.addEventListener('keydown', this.onKeydown);
    this.layers.update((layers) => [...layers, layer]);
    return () => {
      this.layers.update((layers) => layers.filter((other) => other !== layer));
      if (!untracked(this.layers).length)
        this.document.removeEventListener('keydown', this.onKeydown);
    };
  }

  /**
   * Dismisses what was opened inside of something that closes, and tells whether there was any.
   * A dialog in it is no part of it.
   */
  dismissInside(container: Element): boolean {
    let isAny = false;
    for (const { element, dismiss } of [...untracked(this.layers)].reverse()) {
      if (element.tagName === 'DIALOG' || !container.contains(element)) continue;
      isAny = true;
      dismiss();
    }
    return isAny;
  }

  private readonly onKeydown = (event: KeyboardEvent) => {
    if (event.key !== 'Escape' || event.defaultPrevented) return;
    // Safari ends the composing before this event, and then only the old key code tells.
    if (event.isComposing || event.keyCode === 229) return;
    const target = event.target as Element;
    const layer = [...this.layers()]
      .reverse()
      .find(({ element, needsFocus }) => !needsFocus || element.contains(target));
    if (!layer) return;
    // The browser closes these by itself, and they lie above all layers.
    const modal = target.closest('dialog:modal');
    if (modal && !modal.contains(layer.element)) return;
    if (this.document.querySelector(':popover-open:not([popover="manual" i])')) return;
    event.preventDefault();
    layer.dismiss();
  };
}
