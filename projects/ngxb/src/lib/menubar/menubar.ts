import { Menu, MENU_COMPONENT, MenuBar, MenuItem } from '@angular/aria/menu';
import {
  afterNextRender,
  afterRenderEffect,
  contentChildren,
  DestroyRef,
  Directive,
  DOCUMENT,
  effect,
  ElementRef,
  inject,
  input,
  untracked,
} from '@angular/core';
import {
  BsOverlayStackService,
  BsPlacement,
  ɵaddMenuBack,
  ɵbuttonType,
  ɵholdDisplay,
  ɵinjectBsConfig,
  ɵinjectForcedColors,
  ɵopenPopup,
  ɵoptionalBoolean,
  ɵtransitionsEnd,
} from '@whiteink/ngxb';
import { ɵELEMENT_DIRECTIONALITY, ɵsetInput } from '@whiteink/ngxb/aria';

export interface BsMenubarConfig {
  /** Leads from a submenu to its parent on small windows. Default `'Back'`. */
  backLabel?: string;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    menubar?: BsMenubarConfig;
  }
}

/** An item of a menubar or of one of its menus. Give it the menu that it opens, if any. */
@Directive({
  selector: '[bsMenubarItem]',
  hostDirectives: [{ directive: MenuItem, inputs: ['id', 'disabled', 'role'] }],
  host: {
    '[attr.id]': 'aria.id()',
    '[attr.type]': 'type',
    '[class.nav-link]': 'isInBar',
    '[class.menu-item]': '!isInBar',
    '[class.disabled]': 'aria.disabled()',
    '[class.show]': 'isInBar && aria.expanded()',
    '[class.selected]': 'checked()',
    '[attr.aria-checked]': 'checked()',
  },
})
export class BsMenubarItem {
  readonly menu = input<BsMenubarMenu | '' | undefined>(undefined, { alias: 'bsMenubarItem' });
  /** Makes it an item to check. Changing it is up to the app. */
  readonly checked = input(undefined, { transform: ɵoptionalBoolean });

  protected readonly aria = inject<MenuItem<BsMenubarItem>>(MenuItem);
  protected readonly isInBar = inject(MENU_COMPONENT) instanceof MenuBar;
  protected readonly type = ɵbuttonType();
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private isPressed = false;

  constructor() {
    const { aria, element } = this;
    ɵsetInput(aria.value, this);
    effect(() => {
      ɵsetInput(aria.submenu, (this.menu() || undefined)?.aria);
      if (this.checked() !== undefined && untracked(aria.role) === 'menuitem') {
        ɵsetInput(aria.role, 'menuitemcheckbox');
      }
    });
    afterNextRender(() => {
      element.addEventListener('click', (event) => this.onClick(event), true);
      element.addEventListener('keydown', (event) => this.onKeydown(event), true);
    });
  }

  /**
   * What typing looks for.
   * @internal
   */
  readText(): void {
    this.aria.searchTerm.set(this.element.textContent.trim());
  }

  /**
   * Angular Aria has chosen it. With the keyboard there was no click, so make one.
   * @internal
   */
  onSelected(): void {
    if (!this.isPressed) this.element.click();
    this.isPressed = false;
  }

  private onClick(event: MouseEvent): void {
    if (this.aria.disabled()) {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }
    this.isPressed = !this.isInBar && !this.menu();
  }

  /** In the bar itself, Angular Aria knows only items with a menu. */
  private onKeydown(event: KeyboardEvent): void {
    if (!this.isInBar || this.menu() || (event.key !== 'Enter' && event.key !== ' ')) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    this.element.click();
  }
}

/** The menus of a program, side by side. The arrow keys lead from one to the next. */
@Directive({
  selector: '[bsMenubar]',
  exportAs: 'bsMenubar',
  hostDirectives: [{ directive: MenuBar, inputs: ['wrap', 'disabled', 'typeaheadDelay'] }],
  providers: [ɵELEMENT_DIRECTIONALITY],
  host: {
    class: 'nav',
    '(focusin)': 'readTexts()',
  },
})
export class BsMenubar {
  /** @internal */
  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly items = contentChildren(BsMenubarItem, { descendants: true });

  constructor() {
    ɵinjectForcedColors();
    inject<MenuBar<BsMenubarItem>>(MenuBar).itemSelected.subscribe((item) => item?.onSelected());
    this.ignoreStillMouse();
  }

  /**
   * Safari says that the mouse is over what opens under it, though it has not moved. Angular Aria
   * would move the focus there, away from what someone has just chosen with the keyboard.
   */
  private ignoreStillMouse(): void {
    const { element } = this;
    let isStill = false;
    element.addEventListener('keydown', () => (isStill = true), true);
    element.addEventListener('mouseover', (event) => isStill && event.stopPropagation(), true);
    element.addEventListener('mousemove', ({ target }) => {
      if (!isStill) return;
      isStill = false;
      target!.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
    });
  }

  protected readTexts(): void {
    for (const item of this.items()) item.readText();
  }
}

/** A menu of a menubar, or a submenu. It stands inside the menubar. */
@Directive({
  selector: '[bsMenubarMenu]',
  exportAs: 'bsMenubarMenu',
  hostDirectives: [{ directive: Menu, inputs: ['id', 'wrap', 'typeaheadDelay', 'expansionDelay'] }],
  providers: [ɵELEMENT_DIRECTIONALITY],
  host: {
    class: 'menu',
    popover: 'manual',
  },
})
export class BsMenubarMenu {
  /** Default `'bottom-start'`. Submenus open at the side. */
  readonly placement = input<BsPlacement>();

  /** @internal */
  readonly aria = inject<Menu<BsMenubarItem>>(Menu);
  private readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly bar = inject(BsMenubar).element;
  private readonly document = inject(DOCUMENT);
  private readonly stack = inject(BsOverlayStackService);
  private readonly config = ɵinjectBsConfig().menubar ?? {};
  private isShown = false;
  private hasBack = false;
  /** Changes with every opening and closing, so that a fade can tell that it is over. */
  private run = 0;
  private stop = () => {};

  constructor() {
    const { aria } = this;
    afterRenderEffect({
      // Before Angular Aria moves focus into it, in `write`.
      earlyRead: () => {
        // Without an item that opens it, Angular Aria takes it for visible.
        const isVisible = !!aria.parent() && aria.visible();
        untracked(() => {
          if (isVisible && !this.isShown) this.show();
          else if (!isVisible && this.isShown) this.hide();
        });
      },
    });
    inject(DestroyRef).onDestroy(() => {
      this.run++;
      this.stop();
    });
  }

  private addBack(): void {
    this.hasBack = true;
    const back = ɵaddMenuBack(this.element, () => this.aria.close());
    back.setAttribute('role', 'menuitem');
    back.tabIndex = -1;
    back.textContent = this.config.backLabel ?? 'Back';
    // Angular Aria does not know this item, and would choose another one.
    back.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') event.stopPropagation();
    });
  }

  private owner(): HTMLElement {
    return (this.aria.parent() as MenuItem<unknown>).element;
  }

  private isSubmenu(): boolean {
    return this.owner().classList.contains('menu-item');
  }

  private show(): void {
    const { aria, element } = this;
    const owner = this.owner();
    const isSubmenu = this.isSubmenu();
    if (isSubmenu && !this.hasBack) this.addBack();
    const hadFocus = this.document.activeElement === owner;
    this.isShown = true;
    this.run++;
    element.inert = false;
    element.style.display = '';
    this.mark(true);
    const stopPopup = ɵopenPopup({
      anchor: owner,
      element,
      stack: this.stack,
      placement: () => this.placement() ?? (isSubmenu ? 'end-start' : 'bottom-start'),
      gap: isSubmenu ? 0 : 2,
      onPlaced: ({ placement }) => element.setAttribute('data-bs-placement', placement),
      onEscape: () => aria.close(),
      onPressOutside: ({ target }) => {
        if (!this.bar.contains(target as Node)) aria.close();
      },
    });
    const window = this.document.defaultView!;
    const isPopup = element.matches(':popover-open');
    const onResize = () => {
      if (getComputedStyle(element).position !== (isPopup ? 'fixed' : 'static')) aria.close();
    };
    window.addEventListener('resize', onResize);
    this.stop = () => {
      stopPopup();
      window.removeEventListener('resize', onResize);
    };
    // It hides the item that opened it, and focus would be lost with that one.
    if (!isPopup && hadFocus) {
      element.querySelector<HTMLElement>(':scope > .menu-item:not(.disabled)')?.focus();
    }
  }

  private hide(): void {
    const { element } = this;
    const run = ++this.run;
    this.isShown = false;
    this.stop();
    this.stop = () => {};
    const isPopup = element.matches(':popover-open');
    const letGo = isPopup ? ɵholdDisplay(element) : () => {};
    this.mark(false);
    if (element.contains(this.document.activeElement)) this.owner().focus();
    // Nothing in it may be used while it fades out.
    element.inert = true;
    ɵtransitionsEnd(element).then(() => {
      if (run !== this.run) return;
      if (isPopup) element.hidePopover();
      letGo();
    });
  }

  /** Bootstrap's class for everything that belongs to an open menu. */
  private mark(isOpen: boolean): void {
    this.element.classList.toggle('show', isOpen);
    if (this.isSubmenu()) this.element.closest('.submenu')?.classList.toggle('show', isOpen);
  }
}
