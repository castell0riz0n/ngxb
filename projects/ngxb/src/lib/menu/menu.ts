import {
  afterNextRender,
  afterRenderEffect,
  computed,
  DestroyRef,
  Directive,
  DOCUMENT,
  effect,
  ElementRef,
  inject,
  input,
  model,
  output,
  Renderer2,
  signal,
  untracked,
} from '@angular/core';
import {
  BsOverlayStackService,
  BsPlacement,
  ɵaddMenuBack,
  ɵinjectBsConfig,
  ɵinjectSheetMode,
  ɵopenPopup,
  ɵoptionalBoolean,
  ɵsheetAttribute,
  type BsSheetOnMobile,
  ɵholdDisplay,
  ɵtransitionsEnd,
} from '@whiteink/ngxb';

/** `'inside'` only closes on a press inside the menu, `'outside'` only on one outside. */
export type BsMenuAutoClose = boolean | 'inside' | 'outside';

export interface BsMenuConfig {
  /** Default `'bottom-start'`. Submenus open at the side. */
  placement?: BsPlacement;
  /** Default true. */
  autoClose?: BsMenuAutoClose;
  /** Whether the mouse also opens submenus by moving over them. Default `'hover'`. */
  submenuTrigger?: 'hover' | 'click';
  /** Leads from a submenu to its parent on small windows. Default `'Back'`. */
  backLabel?: string;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    menu?: BsMenuConfig;
  }
}

const autoCloseAttribute = (value: unknown): BsMenuAutoClose | undefined =>
  value === 'inside' || value === 'outside' ? value : ɵoptionalBoolean(value);

/** Pressing these does not choose anything. */
const KEEPS_OPEN =
  '.submenu > .menu-item, .menu-back, form, input, select, textarea, option, label';
/** Long enough to cross another item on the way to the submenu. */
const HOVER_DELAY = 250;

let lastId = 0;

/** A Bootstrap menu. Inside another one, it is a submenu. */
@Directive({
  selector: '[bsMenu]',
  exportAs: 'bsMenu',
  host: {
    class: 'menu',
    popover: 'manual',
    // Safari gives a button that is pressed no focus, but what is around it, which must not be outside.
    tabindex: '-1',
    '[id]': 'id()',
    '(click)': 'onClick($event)',
    '(keydown)': 'onKeydown($event)',
    '(focusout)': 'onFocusOut($event)',
    '(pointerenter)': 'onHover($event, true)',
    '(pointerleave)': 'onHover($event, false)',
  },
})
export class BsMenu {
  readonly open = model(false);
  readonly placement = input<BsPlacement>();
  readonly autoClose = input(undefined, { transform: autoCloseAttribute });
  /** What the menu stands beside, if not its button. */
  readonly anchor = input<HTMLElement>();
  /** Whether it opens as a sheet at the bottom of a small window. */
  readonly sheetOnMobile = input<BsSheetOnMobile, unknown>('auto', { transform: ɵsheetAttribute });

  /** Fully visible. */
  readonly shown = output();
  /** Fully gone. */
  readonly hidden = output();

  /**
   * The button that opens it.
   * @internal
   */
  readonly toggleElement = signal<HTMLElement | null>(null);
  readonly id = input(`bs-menu-${++lastId}`);
  /** @internal */
  readonly isSubmenu: boolean;
  /**
   * Whether the mouse is over it or its button, and has opened it.
   * @internal
   */
  isHovered = false;

  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly document = inject(DOCUMENT);
  private readonly stack = inject(BsOverlayStackService);
  private readonly config = ɵinjectBsConfig().menu ?? {};
  private readonly isSheet = ɵinjectSheetMode(this.sheetOnMobile);
  private readonly parent = inject(BsMenu, { optional: true, skipSelf: true });
  /** The submenu that was opened last. */
  private child: BsMenu | null = null;
  private backButton: HTMLElement | null = null;
  private hoverTimer: ReturnType<typeof setTimeout> | undefined;
  private focusWhenShown: 'first' | 'last' | null = null;
  private isShown = false;
  /** Changes with every opening and closing, so that what waits for an older one can tell. */
  private run = 0;
  private stop = () => {};

  constructor() {
    const { parent } = this;
    this.isSubmenu = parent !== null;
    if (parent) {
      afterNextRender(() => {
        this.backButton = ɵaddMenuBack(this.element, () => this.open.set(false));
      });
      effect(() => {
        if (!parent.open()) untracked(() => this.open.set(false));
      });
    }
    afterRenderEffect(() => {
      const open = this.open();
      untracked(() => {
        if (open && !this.isShown) this.show();
        else if (!open && this.isShown) this.hide();
      });
    });
    inject(DestroyRef).onDestroy(() => {
      this.run++;
      if (parent?.child === this) parent.child = null;
      clearTimeout(this.hoverTimer);
      this.stop();
    });
  }

  /**
   * Opens it, and moves focus to an item.
   * @internal
   */
  openAt(item: 'first' | 'last'): void {
    if (this.isShown) this.focusItem(item);
    else this.focusWhenShown = item;
    this.open.set(true);
  }

  /**
   * On small windows, Bootstrap shows a submenu in place of its parent.
   * @internal
   */
  isInFlow(): boolean {
    const isPopup = this.element.matches(':popover-open');
    return !isPopup && getComputedStyle(this.element).position === 'static';
  }

  /** @internal */
  onHover({ pointerType }: PointerEvent, isOver: boolean): void {
    const isOn = (this.config.submenuTrigger ?? 'hover') === 'hover';
    if (!this.parent || !isOn || pointerType !== 'mouse' || this.isInFlow()) return;
    this.isHovered = isOver;
    this.parent.showSoon(isOver ? this : null);
  }

  /** @internal */
  onFocusOut({ relatedTarget }: FocusEvent): void {
    if (this.parent || !relatedTarget || this.owns(relatedTarget as Node)) return;
    if (this.closesOn('outside')) this.open.set(false);
  }

  protected onClick({ target }: Event): void {
    if (this.parent || !this.closesOn('inside')) return;
    const keeper = (target as Element).closest(KEEPS_OPEN);
    if (!keeper || !this.element.contains(keeper)) this.open.set(false);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const target = event.target as HTMLElement;
    const items = this.items();
    const index = items.indexOf(target);
    if (event.defaultPrevented || index < 0) return;

    const { direction } = getComputedStyle(this.element);
    let next = target;
    if (event.key === 'ArrowDown') next = items[index + 1] ?? target;
    else if (event.key === 'ArrowUp') next = items[index - 1] ?? target;
    else if (event.key === 'Home') next = items[0];
    else if (event.key === 'End') next = items[items.length - 1];
    else if (this.parent && event.key === (direction === 'rtl' ? 'ArrowRight' : 'ArrowLeft')) {
      this.open.set(false);
    } else return;

    event.preventDefault();
    next.focus();
    if (next !== this.child?.toggleElement()) this.child?.open.set(false);
  }

  private show(): void {
    const { element, parent } = this;
    if (parent && parent.child !== this) {
      parent.child?.open.set(false);
      parent.child = this;
    }
    if (this.backButton) this.backButton.textContent = this.config.backLabel ?? 'Back';
    this.isShown = true;
    element.inert = false;
    element.style.display = '';
    this.mark(true);
    // Submenus take their parent's place in it.
    const isSheet = this.isSheet() && !parent;
    if (!parent) element.toggleAttribute('data-bs-menu-stacked', isSheet);
    // Still closing from when the window was larger.
    if (element.matches(':popover-open') && getComputedStyle(element).position !== 'fixed') {
      element.hidePopover();
    }
    const stopPopup = ɵopenPopup({
      anchor: this.anchor() ?? this.toggleElement() ?? element.parentElement!,
      element,
      stack: this.stack,
      isSheet,
      placement: () => this.placement() ?? this.defaultPlacement(),
      gap: parent ? 0 : 2,
      onPlaced: ({ placement }) => element.setAttribute('data-bs-placement', placement),
      onEscape: () => this.open.set(false),
      onPressOutside: ({ target }) => {
        if (parent || this.owns(target as Node)) return;
        if (this.closesOn('outside')) this.open.set(false);
      },
    });
    const window = this.document.defaultView!;
    const isPopup = element.matches(':popover-open');
    const onResize = () => {
      const { position } = getComputedStyle(element);
      if (position !== (isPopup ? 'fixed' : 'static')) this.open.set(false);
    };
    window.addEventListener('resize', onResize);
    this.stop = () => {
      stopPopup();
      window.removeEventListener('resize', onResize);
    };
    if (this.focusWhenShown) this.focusItem(this.focusWhenShown);
    this.focusWhenShown = null;
    this.afterTransitions(() => this.shown.emit());
  }

  private hide(): void {
    const { element } = this;
    const { activeElement, body } = this.document;
    clearTimeout(this.hoverTimer);
    this.isShown = this.isHovered = false;
    this.stop();
    const isPopup = element.matches(':popover-open');
    const letGo = isPopup ? ɵholdDisplay(element) : () => {};
    this.mark(false);
    // Safari does not focus a button that is clicked, so focus may be nowhere.
    const hadFocus = activeElement === body || element.contains(activeElement);
    if (hadFocus) this.toggleElement()?.focus({ preventScroll: true });
    // Nothing in it may be used while it fades out.
    element.inert = true;
    this.afterTransitions(() => {
      if (isPopup) element.hidePopover();
      letGo();
      this.hidden.emit();
    });
  }

  /** Bootstrap's class for everything that belongs to an open menu. */
  private mark(isOpen: boolean): void {
    this.element.classList.toggle('show', isOpen);
    if (this.parent) this.element.closest('.submenu')?.classList.toggle('show', isOpen);
  }

  private afterTransitions(next: () => void): void {
    const run = ++this.run;
    ɵtransitionsEnd(this.element).then(() => {
      if (run === this.run) next();
    });
  }

  /** The first submenu opens at once. Changing or closing it takes a moment. */
  private showSoon(submenu: BsMenu | null): void {
    clearTimeout(this.hoverTimer);
    if (submenu && !this.child?.open()) {
      submenu.open.set(true);
      return;
    }
    this.hoverTimer = setTimeout(() => {
      if (submenu) submenu.open.set(true);
      else this.child?.open.set(false);
    }, HOVER_DELAY);
  }

  /** Its own items, without those of submenus. */
  private items(): HTMLElement[] {
    const all = this.element.querySelectorAll<HTMLElement>('.menu-item:not(.disabled, :disabled)');
    return [...all].filter(
      (item) => item.closest('.menu') === this.element && item.checkVisibility(),
    );
  }

  private focusItem(item: 'first' | 'last'): void {
    const items = this.items();
    items[item === 'first' ? 0 : items.length - 1]?.focus();
  }

  private defaultPlacement(): BsPlacement {
    return this.parent ? 'end-start' : (this.config.placement ?? 'bottom-start');
  }

  private closesOn(side: 'inside' | 'outside'): boolean {
    const autoClose = this.autoClose() ?? this.config.autoClose ?? true;
    return autoClose === true || autoClose === side;
  }

  private owns(node: Node): boolean {
    return this.element.contains(node) || !!this.toggleElement()?.contains(node);
  }
}

/** The button that opens a menu. */
@Directive({
  selector: '[bsMenuToggle]',
  host: {
    '[class.show]': 'menu().open()',
    '[attr.aria-expanded]': 'menu().open()',
    '[attr.aria-controls]': 'menu().id()',
    '(click)': 'onClick($event)',
    '(keydown)': 'onKeydown($event)',
  },
})
export class BsMenuToggle {
  readonly menu = input.required<BsMenu>({ alias: 'bsMenuToggle' });
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  constructor() {
    const { element } = this;
    const renderer = inject(Renderer2);
    effect((onCleanup) => {
      const menu = this.menu();
      menu.toggleElement.set(element);
      // Not in `host`: a mouse may already be here before there is a menu.
      const stops = [
        renderer.listen(element, 'focusout', (event) => menu.onFocusOut(event)),
        renderer.listen(element, 'pointerenter', (event) => menu.onHover(event, true)),
        renderer.listen(element, 'pointerleave', (event) => menu.onHover(event, false)),
      ];
      onCleanup(() => stops.forEach((stop) => stop()));
    });
  }

  protected onClick(event: MouseEvent): void {
    // It may be a link.
    event.preventDefault();
    const menu = this.menu();
    if (menu.isSubmenu) {
      const isFromKeyboard = event.detail === 0;
      if (isFromKeyboard || (menu.isInFlow() && !menu.open())) menu.openAt('first');
      else menu.open.set(menu.isHovered || !menu.open());
      return;
    }
    menu.open.set(!menu.open());
    // Safari does not focus a button that is clicked, and the arrow keys start here.
    this.element.focus();
  }

  protected onKeydown(event: KeyboardEvent): void {
    const menu = this.menu();
    const { key } = event;
    if (menu.isSubmenu) {
      const { direction } = getComputedStyle(this.element);
      if (key !== (direction === 'rtl' ? 'ArrowLeft' : 'ArrowRight')) return;
      menu.openAt('first');
    } else {
      if (key !== 'ArrowDown' && key !== 'ArrowUp') return;
      menu.openAt(key === 'ArrowDown' ? 'first' : 'last');
    }
    event.preventDefault();
  }
}

/** An item that is on or off. */
@Directive({
  selector: 'button[bsMenuCheck]',
  host: {
    role: 'checkbox',
    type: 'button',
    class: 'menu-item',
    '[class.selected]': 'checked()',
    '[attr.aria-checked]': '!!checked()',
    '(click)': 'checked.set(!checked())',
  },
})
export class BsMenuCheck {
  readonly checked = model<boolean | ''>(false, { alias: 'bsMenuCheck' });
}

/** Items of which one is chosen. */
@Directive({ selector: '[bsMenuRadioGroup]', host: { role: 'radiogroup' } })
export class BsMenuRadioGroup<T> {
  readonly value = model.required<T>({ alias: 'bsMenuRadioGroup' });
}

/** An item of a group of which one is chosen. */
@Directive({
  selector: 'button[bsMenuRadio]',
  host: {
    role: 'radio',
    type: 'button',
    class: 'menu-item',
    '[class.selected]': 'isChosen()',
    '[attr.aria-checked]': 'isChosen()',
    '(click)': 'group.value.set(value())',
  },
})
export class BsMenuRadio<T> {
  readonly value = input.required<T>({ alias: 'bsMenuRadio' });
  protected readonly group = inject<BsMenuRadioGroup<T>>(BsMenuRadioGroup);
  protected readonly isChosen = computed(() => this.group.value() === this.value());
}
