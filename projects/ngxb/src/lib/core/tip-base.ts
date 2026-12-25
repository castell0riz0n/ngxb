import { isPlatformBrowser } from '@angular/common';
import {
  Binding,
  ComponentRef,
  computed,
  createComponent,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  EnvironmentInjector,
  inject,
  input,
  output,
  PLATFORM_ID,
  Signal,
  signal,
  TemplateRef,
  Type,
  untracked,
  ViewContainerRef,
} from '@angular/core';
import { ɵoptionalBoolean } from './boolean';
import { BsOverlayStackService } from './overlay-stack';
import { ɵopenPopup } from './popup';
import { BsPlacement, ɵPosition } from './position';
import { ɵtransitionsEnd } from './transition';

export type BsTrigger = 'hover' | 'focus' | 'click';

/** What opens it. With `'manual'`, only your code does. */
export type BsTriggers = 'manual' | BsTrigger | `${BsTrigger} ${BsTrigger}` | 'hover focus click';

/** In milliseconds. */
export type BsDelay = number | { show?: number; hide?: number };

export type BsTipContent = string | TemplateRef<unknown> | null | undefined;

/** Settings that the tooltip and the popover share. */
export interface BsTipConfig {
  placement?: BsPlacement;
  triggers?: BsTriggers;
  delay?: BsDelay;
  /** Default true. */
  animation?: boolean;
}

export interface ɵTipKind {
  name: 'tooltip' | 'popover';
  component: Type<unknown>;
  placement: BsPlacement;
  triggers: BsTriggers;
  gap: number;
}

/** Bootstrap's corners count the children of these. */
const GROUPS = '.btn-group, .btn-group-vertical, .btn-toolbar, .input-group';
/** For the mouse to cross the gap on its way to the tip. */
const HOVER_HIDE_DELAY = 100;
const ARROW_MARGIN = 8;

let lastId = 0;

/** What the tooltip and the popover have in common: a tip that points at the element. */
@Directive({
  host: {
    '(mouseenter)': 'onHover(true)',
    '(mouseleave)': 'onHover(false)',
    '(focusin)': 'onFocusIn()',
    '(focusout)': 'onFocusOut($event)',
    '(click)': 'onClick($event)',
  },
})
export abstract class ɵTipBase {
  readonly placement = input<BsPlacement>();
  readonly triggers = input<BsTriggers>();
  readonly delay = input<BsDelay>();
  readonly animation = input(undefined, { transform: ɵoptionalBoolean });

  /** Fully visible. */
  readonly shown = output();
  /** Fully gone. */
  readonly hidden = output();

  private readonly tip = signal<{ ref: ComponentRef<unknown>; stop: () => void } | null>(null);
  readonly isOpen = computed(() => this.tip() !== null);

  protected abstract readonly kind: ɵTipKind;
  protected abstract readonly config: BsTipConfig;
  protected abstract readonly customClass: Signal<string>;
  /** Whether it has contents and is not disabled. */
  protected abstract readonly canOpen: Signal<boolean>;

  protected readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly container = inject(ViewContainerRef);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly environmentInjector = inject(EnvironmentInjector);
  private readonly stack = inject(BsOverlayStackService);
  /** What keeps it open. */
  private readonly reasons = new Set<BsTrigger>();
  private timer: ReturnType<typeof setTimeout> | undefined;
  private isReturningFocus = false;
  /** Still fading out. */
  private closing: ComponentRef<unknown> | null = null;

  constructor() {
    effect(() => {
      if (this.isOpen() && !this.canOpen()) untracked(() => this.close());
    });
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.timer);
      const tip = this.tip();
      tip?.stop();
      // Beside a group, they are not in what Angular removes.
      for (const ref of [tip?.ref, this.closing]) ref?.location.nativeElement.remove();
      this.closing = null;
      this.tip.set(null);
    });
  }

  // Untracked, or an effect that opens it would do so again when someone closes it.
  open(): void {
    untracked(() => this.show());
  }

  close(): void {
    untracked(() => this.hide());
  }

  toggle(): void {
    untracked(() => (this.isOpen() ? this.hide() : this.show()));
  }

  private show(): void {
    clearTimeout(this.timer);
    // On a server there is nowhere to place it. The app in the browser opens it again.
    if (!this.isBrowser || this.isOpen() || !this.canOpen()) return;
    this.closing?.destroy();
    this.closing = null;

    const { name, component, placement, gap } = this.kind;
    // The container alone would make a drawing's tip a part of the drawing.
    const element = this.element.ownerDocument.createElement('div');
    const ref = createComponent(component, {
      hostElement: element,
      environmentInjector: this.environmentInjector,
      elementInjector: this.container.injector,
      bindings: this.getBindings(),
    });
    this.container.insert(ref.hostView);
    element.id = `bs-${name}-${++lastId}`;
    element.popover = 'manual';
    element.classList.add(name, `bs-${name}-auto`, 'show', ...classes(this.customClass()));
    const isAnimated = this.animation() ?? this.config.animation ?? true;
    element.classList.toggle(`${name}-instant`, !isAnimated);
    this.spot().after(element);
    ref.changeDetectorRef.detectChanges();

    const stops = [
      this.connect(element),
      listen(element, 'mouseenter', () => this.onHover(true)),
      listen(element, 'mouseleave', () => this.onHover(false)),
      listen(element, 'focusin', () => this.onFocusIn()),
      listen(element, 'focusout', (event) => this.onFocusOut(event)),
      ɵopenPopup({
        anchor: this.element,
        element,
        stack: this.stack,
        placement: () => this.placement() ?? this.config.placement ?? placement,
        gap,
        isSheet: this.opensSheet(),
        onPlaced: (position) => this.point(element, position),
        onEscape: () => this.close(),
        onPressOutside: ({ target }) => {
          if (!this.element.contains(target as Node) && this.closesOutside()) this.close();
        },
      }),
    ];
    const tip = { ref, stop: () => stops.forEach((stop) => stop()) };
    this.tip.set(tip);
    ɵtransitionsEnd(element).then(() => {
      if (this.tip() === tip) this.shown.emit();
    });
  }

  private hide(): void {
    clearTimeout(this.timer);
    this.reasons.clear();
    const tip = this.tip();
    if (!tip) return;
    const { ref } = tip;
    const element: HTMLElement = ref.location.nativeElement;
    this.tip.set(null);
    tip.stop();
    if (element.contains(element.ownerDocument.activeElement)) {
      this.isReturningFocus = true;
      this.element.focus({ preventScroll: true });
      this.isReturningFocus = false;
    }
    element.classList.remove('show');
    // Nothing in it may be used while it fades out.
    element.inert = true;
    this.closing = ref;
    ɵtransitionsEnd(element).then(() => {
      if (this.closing !== ref) return;
      this.closing = null;
      ref.destroy();
      this.hidden.emit();
    });
  }

  /** The inputs of the component. */
  protected abstract getBindings(): Binding[];

  protected opensSheet(): boolean {
    return false;
  }

  /** Whether a press outside closes it. */
  protected closesOutside(): boolean {
    return this.has('hover') || this.has('focus') || this.has('click');
  }

  /** Tells screen readers about the tip. Returns the function that takes it back. */
  protected connect(tip: HTMLElement): () => void {
    const { element } = this;
    const ids = () => classes(element.getAttribute('aria-describedby') ?? '');
    const write = (next: string[]) => {
      if (next.length) element.setAttribute('aria-describedby', next.join(' '));
      else element.removeAttribute('aria-describedby');
    };
    write([...ids(), tip.id]);
    return () => write(ids().filter((id) => id !== tip.id));
  }

  protected has(trigger: BsTrigger): boolean {
    const triggers = this.triggers() ?? this.config.triggers ?? this.kind.triggers;
    return triggers.split(' ').includes(trigger);
  }

  protected onHover(isOver: boolean): void {
    if (this.has('hover')) this.setReason('hover', isOver);
  }

  protected onFocusIn(): void {
    if (this.has('focus') && !this.isReturningFocus) this.setReason('focus', true);
  }

  protected onFocusOut({ relatedTarget }: FocusEvent): void {
    const tip: HTMLElement | undefined = this.tip()?.ref.location.nativeElement;
    // Pressing something in it that takes no focus, such as text, leaves focus nowhere.
    const isInTip = tip && (tip.contains(relatedTarget as Node) || tip.matches(':active'));
    if (!isInTip && !this.element.contains(relatedTarget as Node)) this.setReason('focus', false);
  }

  protected onClick(event: Event): void {
    if (!this.has('click')) return;
    // It may be a link.
    event.preventDefault();
    const isOnlyForOthers = this.reasons.size > 0 && !this.reasons.has('click');
    this.setReason('click', !this.isOpen() || isOnlyForOthers);
  }

  private setReason(reason: BsTrigger, isOn: boolean): void {
    if (isOn) this.reasons.add(reason);
    else if (!this.reasons.delete(reason) && reason !== 'click') return;
    const isWanted = this.reasons.size > 0;
    clearTimeout(this.timer);
    if (isWanted === this.isOpen()) return;

    const delay = this.delay() ?? this.config.delay ?? 0;
    const { show = 0, hide = 0 } = typeof delay === 'number' ? { show: delay, hide: delay } : delay;
    const wait = isWanted ? show : reason === 'hover' ? Math.max(hide, HOVER_HIDE_DELAY) : hide;
    const run = () => (isWanted ? this.open() : this.close());
    if (wait) this.timer = setTimeout(run, wait);
    else run();
  }

  /** What the tip comes after: still inside a dialog or popup around it, but outside of a group. */
  private spot(): Element {
    let spot: Element = (this.element as unknown as SVGElement).ownerSVGElement ?? this.element;
    let parent = spot.parentElement;
    for (; parent && !parent.matches('dialog, [popover]'); parent = parent.parentElement) {
      if (parent.matches(GROUPS)) spot = parent;
    }
    return spot;
  }

  private point(element: HTMLElement, { side, placement, center }: ɵPosition): void {
    // Bootstrap turns the arrow by this, so its size is only known after.
    element.setAttribute('data-bs-placement', placement);
    const arrow = element.querySelector<HTMLElement>(`:scope > .${this.kind.name}-arrow`)!;
    const isBeside = side === 'left' || side === 'right';
    const size = isBeside ? arrow.offsetHeight : arrow.offsetWidth;
    const room = isBeside ? element.clientHeight : element.clientWidth;
    const border = isBeside ? element.clientTop : element.clientLeft;
    const wish = center - border - size / 2;
    const offset = Math.max(ARROW_MARGIN, Math.min(wish, room - size - ARROW_MARGIN));
    arrow.style.top = isBeside ? `${offset}px` : '';
    arrow.style.left = isBeside ? '' : `${offset}px`;
  }
}

const classes = (value: string) => value.split(/\s+/).filter(Boolean);

function listen<K extends keyof HTMLElementEventMap>(
  element: HTMLElement,
  type: K,
  listener: (event: HTMLElementEventMap[K]) => void,
): () => void {
  element.addEventListener(type, listener);
  return () => element.removeEventListener(type, listener);
}
