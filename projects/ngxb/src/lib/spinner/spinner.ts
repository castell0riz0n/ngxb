import {
  afterRenderEffect,
  computed,
  Directive,
  DOCUMENT,
  effect,
  ElementRef,
  inject,
  input,
  isDevMode,
  untracked,
} from '@angular/core';
import { GLOBAL } from './spinner-overlay';
import { BsSpinnerOptions, BsSpinnerService } from './spinner-service';

let count = 0;

/** Covers its element with a spinner, and keeps what is in it from being used meanwhile. */
@Directive({ selector: '[bsSpinner]', host: { '[attr.aria-busy]': 'isBusy() || null' } })
export class BsSpinner {
  /** A name for `BsSpinnerService`, or whether it is shown. */
  readonly bsSpinner = input.required<string | boolean | null | undefined>();
  /** How it looks and what it says. With a name, those of `show()` win. */
  readonly spinnerOptions = input<BsSpinnerOptions>({});

  private readonly service = inject(BsSpinnerService);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly document = inject(DOCUMENT);
  /** Nobody else can know it. */
  private readonly ownName = `bs-spinner ${count++}`;
  private readonly name = computed(() => {
    const value = this.bsSpinner();
    return typeof value === 'string' && value !== GLOBAL ? value : this.ownName;
  });
  private readonly isShown = computed(() => this.service.isShown(this.name())());
  protected readonly isBusy = computed(() => this.isShown() || this.bsSpinner() === true);

  constructor() {
    const { service, ownName } = this;
    const isOn = computed(() => this.bsSpinner() === true);
    effect((onCleanup) => {
      if (!isOn()) return;
      untracked(() => service.show(ownName, { delay: this.spinnerOptions().delay }));
      onCleanup(() => service.hide(ownName));
    });
    afterRenderEffect((onCleanup) => {
      if (this.isShown()) onCleanup(untracked(() => this.cover()));
    });
    if (isDevMode()) {
      effect(() => {
        if (this.bsSpinner() === GLOBAL)
          console.warn(`[bsSpinner]: "${GLOBAL}" covers the page and needs no element.`);
      });
    }
  }

  private cover(): () => void {
    const { element, document } = this;
    const { activeElement } = document;
    const overlay = document.createElement('div');
    const isStatic = getComputedStyle(element).position === 'static';
    if (isStatic) element.style.position = 'relative';
    element.append(overlay);
    const component = this.service.draw(overlay, () => ({
      ...this.spinnerOptions(),
      ...this.service.optionsOf(this.name()),
    }));

    const blocked = new Set<HTMLElement>();
    const block = () => {
      for (const child of element.children as Iterable<Element> & HTMLCollection) {
        if (child === overlay || !(child instanceof HTMLElement) || child.inert) continue;
        child.inert = true;
        blocked.add(child);
      }
    };
    block();
    const hadFocus = activeElement !== element && element.contains(activeElement);
    // Firefox leaves it on what is inert, which then still hears the keys.
    if (hadFocus) (activeElement as HTMLElement).blur();
    const observer = new MutationObserver(block);
    observer.observe(element, { childList: true });

    return () => {
      observer.disconnect();
      component.destroy();
      for (const child of blocked) child.inert = false;
      if (isStatic) element.style.position = '';
      if (hadFocus && document.activeElement === document.body)
        (activeElement as HTMLElement).focus({ preventScroll: true });
    };
  }
}
