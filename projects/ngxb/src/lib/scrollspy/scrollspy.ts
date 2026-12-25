import {
  afterNextRender,
  afterRenderEffect,
  computed,
  DestroyRef,
  Directive,
  DOCUMENT,
  ElementRef,
  inject,
  input,
  output,
  signal,
  untracked,
} from '@angular/core';
import { ɵinjectForcedColors } from '@whiteink/ngxb';

/** Scrolling is over when nothing has moved for this long. Safari has no `scrollend` yet. */
const SETTLED = 100;

/**
 * Tells which section is being read. Goes on an element that holds both the links and the
 * sections. It does not matter whether the page scrolls or a part of it.
 */
@Directive({ selector: '[bsScrollSpy]', exportAs: 'bsScrollSpy' })
export class BsScrollSpy {
  /**
   * How far below the top a section has to come to count, in `px` or in `%` of the height of what
   * scrolls. Raise it for a header that covers the top.
   */
  readonly topMargin = input('12%');

  /** The `id` of a section, whenever another one is being read. */
  readonly activeChange = output<string | null>();

  /** The `id` of the section that is being read. The first one, if none has been reached yet. */
  readonly active = computed(() => this.current());

  private readonly current = signal<string | null>(null);
  private readonly links = signal<readonly BsScrollSpyLink[]>([]);
  private readonly document = inject(DOCUMENT);
  /** Runs while the page goes to the section of a link that was clicked. */
  private jumpTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    ɵinjectForcedColors();
    const { nativeElement } = inject<ElementRef<HTMLElement>>(ElementRef);
    afterRenderEffect(() => {
      this.links().forEach((link) => link.bsScrollSpyLink());
      this.topMargin();
      untracked(() => this.refresh());
    });
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const stop = new AbortController();
      destroyRef.onDestroy(() => stop.abort());
      // Scrolling does not bubble, but it can be captured, wherever it happens.
      const options = { capture: true, passive: true, signal: stop.signal };
      this.document.addEventListener('scroll', (event) => this.onScroll(event), options);
      this.document.defaultView?.addEventListener('resize', () => this.refresh(), options);
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(() => this.refresh());
      observer.observe(nativeElement);
      destroyRef.onDestroy(() => observer.disconnect());
    });
    destroyRef.onDestroy(() => clearTimeout(this.jumpTimer));
  }

  /** Looks again. Only needed if sections change inside a part that scrolls by itself. */
  refresh(): void {
    this.setActive(this.find());
  }

  /** @internal */
  add(link: BsScrollSpyLink): void {
    this.links.update((links) => [...links, link]);
  }

  /** @internal */
  remove(link: BsScrollSpyLink): void {
    this.links.update((links) => links.filter((other) => other !== link));
  }

  /** @internal */
  goTo(id: string): boolean {
    const section = this.document.getElementById(id);
    if (!section) return false;
    this.setActive(id);
    this.waitForEnd();
    section.scrollIntoView();
    // As a link to a part of the page does, so that Tab goes on from there.
    if (!section.hasAttribute('tabindex') && section.tabIndex < 0) section.tabIndex = -1;
    section.focus({ preventScroll: true });
    return true;
  }

  private onScroll({ target }: Event): void {
    const isOfSections = this.links().some((link) =>
      (target as Node).contains(this.document.getElementById(link.bsScrollSpyLink())),
    );
    if (!isOfSections) return;
    // The section of a clicked link may be too short to come to the top.
    if (this.jumpTimer === undefined) this.refresh();
    else this.waitForEnd();
  }

  private waitForEnd(): void {
    clearTimeout(this.jumpTimer);
    this.jumpTimer = setTimeout(() => (this.jumpTimer = undefined), SETTLED);
  }

  private setActive(id: string | null): void {
    if (id === untracked(this.current)) return;
    this.current.set(id);
    this.activeChange.emit(id);
  }

  private find(): string | null {
    const sections = untracked(this.links)
      .map((link) => this.document.getElementById(link.bsScrollSpyLink()))
      .filter((section) => section !== null)
      // Hidden ones have no boxes.
      .filter((section) => section.getClientRects().length > 0)
      .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    if (!sections.length) return null;

    const root = this.scrollerOf(sections[0]);
    const { scrollTop, clientHeight, scrollHeight } = root;
    const isAtEnd = scrollTop > 0 && scrollTop + clientHeight >= scrollHeight - 1;
    if (isAtEnd) return sections.at(-1)!.id;

    const margin = parseFloat(this.topMargin()) || 0;
    const top = root === this.document.scrollingElement ? 0 : root.getBoundingClientRect().top;
    const line = top + (this.topMargin().endsWith('%') ? (clientHeight * margin) / 100 : margin);
    const bottom = (section: Element) => section.getBoundingClientRect().bottom;
    const reached = sections.filter((section) => section.getBoundingClientRect().top <= line);
    // A section can hold others. After those, it is the one being read again.
    const open = reached.filter((section) => bottom(section) > line);
    // Between two sections, the one that ended last is still the one being read.
    const ended = reached.sort((a, b) => bottom(a) - bottom(b));
    return (open.at(-1) ?? ended.at(-1) ?? sections[0]).id;
  }

  private scrollerOf(section: HTMLElement): Element {
    const root = this.document.scrollingElement ?? this.document.documentElement;
    for (let element = section.parentElement; element; element = element.parentElement) {
      if (element === root || element === this.document.body) break;
      // What only scrolls sideways also says `auto` here.
      const isFull = element.scrollHeight > element.clientHeight;
      if (isFull && /auto|scroll/.test(getComputedStyle(element).overflowY)) return element;
    }
    return root;
  }
}

/** A link to a section. Needs an `href` too, for a new tab and for the keyboard. */
@Directive({
  selector: '[bsScrollSpyLink]',
  host: {
    '[class.active]': 'isActive()',
    '[attr.aria-current]': 'isActive() ? "location" : null',
    '(click)': 'onClick($event)',
  },
})
export class BsScrollSpyLink {
  /** The `id` of the section. */
  readonly bsScrollSpyLink = input.required<string>();

  private readonly spy = inject(BsScrollSpy);
  protected readonly isActive = computed(() => this.spy.active() === this.bsScrollSpyLink());

  constructor() {
    this.spy.add(this);
    inject(DestroyRef).onDestroy(() => this.spy.remove(this));
  }

  protected onClick(event: MouseEvent): void {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (this.spy.goTo(this.bsScrollSpyLink())) event.preventDefault();
  }
}
