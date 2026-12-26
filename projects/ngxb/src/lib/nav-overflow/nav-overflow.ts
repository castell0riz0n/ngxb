import {
  afterNextRender,
  ApplicationRef,
  ComponentRef,
  createComponent,
  DestroyRef,
  Directive,
  DOCUMENT,
  ElementRef,
  EnvironmentInjector,
  inject,
  Injector,
  input,
  inputBinding,
  signal,
} from '@angular/core';
import { BsPlacement, ɵinjectBsConfig, ɵinjectForcedColors } from '@whiteink/ngxb';
import { HiddenLink, OverflowItem } from './overflow-item';

export interface BsNavOverflowConfig {
  /** The text of the button. Default `'More'`. */
  moreText?: string;
  /** Classes for the menu that opens, and for each link in it. */
  panelClass?: string;
  itemClass?: string;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    navOverflow?: BsNavOverflowConfig;
  }
}

/** Bootstrap's CSS hides what has it. */
const HIDDEN = 'data-bs-nav-overflow';

/**
 * Moves the links that do not fit in one line into a menu at the end. Goes on the element around a
 * `.nav`. The links stay where they are, only hidden, and a click in the menu presses them.
 */
@Directive({ selector: '[bsNavOverflow]' })
export class BsNavOverflow {
  /** The text of the button. */
  readonly moreText = input<string>();
  readonly menuPlacement = input<BsPlacement>('bottom-end');
  /** Classes for the menu that opens. */
  readonly panelClass = input<string>();
  /** Classes for each link in it. */
  readonly itemClass = input<string>();

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly document = inject(DOCUMENT);
  private readonly app = inject(ApplicationRef);
  private readonly environmentInjector = inject(EnvironmentInjector);
  private readonly elementInjector = inject(Injector);
  private readonly config = ɵinjectBsConfig().navOverflow ?? {};
  private readonly links = signal<readonly HiddenLink[]>([]);
  private more: ComponentRef<OverflowItem> | null = null;

  constructor() {
    ɵinjectForcedColors();
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      // Simulated browsers, which many apps test with, cannot measure.
      if (typeof ResizeObserver === 'undefined') return;
      const { fonts } = this.document;
      const measure = () => this.measure();
      const resizes = new ResizeObserver(measure);
      const changes = new MutationObserver(measure);
      resizes.observe(this.element);
      changes.observe(this.element, {
        subtree: true,
        childList: true,
        characterData: true,
        attributeFilter: [
          'aria-current',
          'aria-label',
          'class',
          'disabled',
          'hidden',
          'href',
          'title',
        ],
      });
      fonts.addEventListener('loadingdone', measure);
      // Both at once: with only the first, as from a server, Bootstrap hides the nav.
      this.element.classList.add('nav-overflow', 'nav-overflow-initialized');
      measure();

      destroyRef.onDestroy(() => {
        resizes.disconnect();
        changes.disconnect();
        fonts.removeEventListener('loadingdone', measure);
        this.more?.destroy();
      });
    });
  }

  private measure(): void {
    const nav = this.element.querySelector<HTMLElement>(':scope > .nav');
    if (!nav || !this.element.clientWidth) return;
    this.more ??= this.createMore(nav.matches('ul, ol'));
    const more = this.more.location.nativeElement as HTMLElement;
    if (nav.lastElementChild !== more) nav.append(more);

    // With everything shown, so that the result does not depend on the last one.
    const all = [...nav.children].filter(
      (item): item is HTMLElement => item !== more && item.classList.contains('nav-item'),
    );
    for (const item of [...all, more]) item.removeAttribute(HIDDEN);
    // The app may hide some itself.
    const items = all.filter((item) => item.getClientRects().length > 0);

    const gap = parseFloat(getComputedStyle(nav).columnGap) || 0;
    // The last item has no gap after it. A bit more, for what rounding adds up to.
    let room = contentWidth(this.element) + gap + 0.2;
    const widthOf = (item: HTMLElement) => parseFloat(getComputedStyle(item).width) + gap;
    const sum = (all: HTMLElement[]) => all.reduce((width, item) => width + widthOf(item), 0);

    const movable = items.filter((item) => !isKept(item));
    room -= sum(items.filter(isKept));
    const isOver = sum(movable) > room;
    if (isOver) room -= widthOf(more);
    const hidden = isOver ? movable.filter((item) => (room -= widthOf(item)) < 0) : [];

    const { activeElement } = this.document;
    if (more.contains(activeElement)) {
      // What has the focus may go: the link that it stands for is back, or the button is not needed.
      const index = [...more.querySelectorAll('.menu-item')].indexOf(activeElement!);
      const last = hidden.length ? undefined : movable.at(-1);
      const link = this.links()[index]?.element ?? (last && findLink(last));
      if (link && !hidden.some((item) => item.contains(link))) link.focus({ preventScroll: true });
    }
    if (!hidden.length) {
      more.setAttribute(HIDDEN, 'true');
      this.more.instance.menu().open.set(false);
    }
    if (hidden.some((item) => item.contains(activeElement))) {
      more.querySelector<HTMLElement>('.nav-overflow-toggle')!.focus({ preventScroll: true });
    }
    for (const item of hidden) item.setAttribute(HIDDEN, 'true');
    this.links.set(hidden.map((item) => read(findLink(item)!)));
  }

  private createMore(isList: boolean): ComponentRef<OverflowItem> {
    const more = createComponent(OverflowItem, {
      environmentInjector: this.environmentInjector,
      elementInjector: this.elementInjector,
      hostElement: this.document.createElement(isList ? 'li' : 'div'),
      bindings: [
        inputBinding('links', this.links),
        inputBinding('moreText', () => this.moreText() ?? this.config.moreText ?? 'More'),
        inputBinding('placement', this.menuPlacement),
        inputBinding('panelClass', () => this.panelClass() ?? this.config.panelClass ?? ''),
        inputBinding('itemClass', () => this.itemClass() ?? this.config.itemClass ?? ''),
      ],
    });
    this.app.attachView(more.hostView);
    // Its width is needed at once.
    more.changeDetectorRef.detectChanges();
    return more;
  }
}

/** Not `clientWidth`, which is rounded: the button could stick out, and the page would scroll. */
function contentWidth(element: HTMLElement): number {
  const style = getComputedStyle(element);
  const width = parseFloat(style.width);
  if (style.boxSizing !== 'border-box') return width;
  return [
    style.paddingInlineStart,
    style.paddingInlineEnd,
    style.borderInlineStartWidth,
    style.borderInlineEndWidth,
  ].reduce((rest, side) => rest - parseFloat(side), width);
}

/** Marked by the author, or nothing that a menu item can stand for. */
const isKept = (item: HTMLElement) =>
  item.classList.contains('nav-overflow-keep') || !!item.querySelector('.menu') || !findLink(item);

const findLink = (item: HTMLElement) =>
  item.matches('.nav-link') ? item : item.querySelector<HTMLElement>('.nav-link');

const read = (element: HTMLElement): HiddenLink => ({
  element,
  text: element.textContent!.trim() || element.ariaLabel || element.title,
  href: element.getAttribute('href'),
  isActive: element.classList.contains('active'),
  current: element.getAttribute('aria-current'),
  isDisabled: element.matches('.disabled, :disabled'),
});
