import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  ApplicationRef,
  Component,
  computed,
  createComponent,
  DestroyRef,
  Directive,
  DOCUMENT,
  ElementRef,
  inject,
  Injector,
  input,
  inputBinding,
  output,
  outputBinding,
  Service,
  TemplateRef,
  untracked,
  viewChild,
} from '@angular/core';
import { ɵinjectBsConfig, ɵsheetAttribute, type BsSheetOnMobile } from '@whiteink/ngxb';
import { BsMenu, BsMenuToggle } from '@whiteink/ngxb/menu';

/** An item of a context menu. With `items`, it opens a submenu. */
export interface BsContextMenuItem<T = unknown> {
  /** Default `'item'`. A divider needs no label. */
  type?: 'item' | 'checkbox' | 'radio' | 'divider' | 'header';
  label?: string;
  /** Classes of an icon, such as `bi bi-trash`. */
  icon?: string;
  /** As in `aria-keyshortcuts`, such as `Control+D`. Only shown: the app listens for the keys. */
  shortcut?: string;
  /** Of a checkbox or a radio item. The action changes it. */
  checked?: boolean;
  disabled?: boolean;
  /** For what cannot be undone. */
  danger?: boolean;
  items?: readonly BsContextMenuItem<T>[];
  /** Gets what the menu was opened for. The menu closes. */
  action?: (data: T) => void;
}

/** A template with `.menu-item` buttons, items, or a function that makes them for the data. */
export type BsContextMenuContent<T = unknown> =
  | TemplateRef<{ $implicit: T }>
  | readonly BsContextMenuItem<T>[]
  | ((data: T) => readonly BsContextMenuItem<T>[]);

/** Where the menu opens. A `MouseEvent` is one. */
export type BsContextMenuPoint = Pick<MouseEvent, 'clientX' | 'clientY' | 'target'>;

export interface BsContextMenuConfig {
  /** Classes to add to the menu and to its submenus. */
  panelClass?: string;
  /** Classes to add to every item that is not from a template. */
  itemClass?: string;
  /** The name of a menu that has none of its own. Default `'Context menu'`. */
  ariaLabel?: string;
}

export interface BsContextMenuOptions extends BsContextMenuConfig {
  ariaLabel?: string;
  /** Default `'auto'`, as for menus. */
  sheetOnMobile?: BsSheetOnMobile;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    contextMenu?: BsContextMenuConfig;
  }
}

export interface BsContextMenuRef {
  close(): void;
}

const LONG_PRESS = 500;
/** How far a finger may move and still rest. */
const SLOP = 10;

/** The items of a menu, on the menu itself: Bootstrap's CSS wants them right inside. */
@Component({
  selector: 'div[bsContextMenuItems]',
  imports: [BsMenu, BsMenuToggle, NgTemplateOutlet],
  template: `
    <ng-template #inside let-item>
      @if (item.icon) {
        <i class="menu-item-icon {{ item.icon }}" aria-hidden="true"></i>
      }
      <span class="menu-item-content">{{ item.label }}</span>
      @if (item.shortcut) {
        <kbd class="ms-auto" aria-hidden="true">{{ item.shortcut.replace('Control', 'Ctrl') }}</kbd>
      }
      @if (item.type === 'checkbox' || item.type === 'radio') {
        <svg class="menu-item-check" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <path fill="none" stroke="currentcolor" stroke-width="2" d="m3 8.5 3.5 3.5L13 5" />
        </svg>
      }
    </ng-template>
    @for (item of items(); track $index) {
      @if (item.type === 'divider') {
        <hr class="menu-divider" />
      } @else if (item.type === 'header') {
        <div class="menu-header" role="presentation">{{ item.label }}</div>
      } @else if (item.items) {
        <div class="submenu">
          <button
            type="button"
            class="menu-item"
            role="menuitem"
            [class]="itemClass()"
            aria-haspopup="menu"
            tabindex="-1"
            [class.theme-danger]="item.danger"
            [disabled]="item.disabled"
            [bsMenuToggle]="submenu"
          >
            <ng-container *ngTemplateOutlet="inside; context: { $implicit: item }" />
          </button>
          <div
            bsMenu
            #submenu="bsMenu"
            role="menu"
            [class]="panelClass()"
            [panelClass]="panelClass()"
            [itemClass]="itemClass()"
            [attr.aria-label]="item.label"
            [bsContextMenuItems]="item.items"
            (chosen)="chosen.emit($event)"
          ></div>
        </div>
      } @else {
        <button
          type="button"
          class="menu-item"
          tabindex="-1"
          [class]="itemClass()"
          [attr.role]="roles[item.type ?? 'item']"
          [attr.aria-checked]="roles[item.type ?? 'item'] === 'menuitem' ? null : !!item.checked"
          [attr.aria-keyshortcuts]="item.shortcut"
          [class.selected]="item.checked"
          [class.theme-danger]="item.danger"
          [disabled]="item.disabled"
          (click)="chosen.emit(item)"
        >
          <ng-container *ngTemplateOutlet="inside; context: { $implicit: item }" />
        </button>
      }
    }
  `,
})
class Items {
  readonly items = input.required<readonly BsContextMenuItem<never>[]>({
    alias: 'bsContextMenuItems',
  });
  readonly panelClass = input('');
  readonly itemClass = input('');
  readonly chosen = output<BsContextMenuItem<never>>();
  protected readonly roles = {
    item: 'menuitem',
    checkbox: 'menuitemcheckbox',
    radio: 'menuitemradio',
  };
}

/** One open menu, at a point of the window. */
@Component({
  selector: 'bs-context-menu',
  imports: [BsMenu, Items, NgTemplateOutlet],
  host: { '(contextmenu)': '$event.preventDefault()' },
  template: `
    <span #point [style.left.px]="x()" [style.top.px]="y()"></span>
    @if (template(); as template) {
      <div
        bsMenu
        role="menu"
        placement="bottom-start"
        [autoClose]="true"
        [attr.aria-label]="ariaLabel()"
        [anchor]="point"
        [sheetOnMobile]="sheetOnMobile()"
        [class]="panelClass()"
        (hidden)="gone.emit()"
      >
        <ng-container
          [ngTemplateOutlet]="template"
          [ngTemplateOutletContext]="{ $implicit: data() }"
          ngTemplateOutletInjector="outlet"
        />
      </div>
    } @else {
      <div
        bsMenu
        role="menu"
        placement="bottom-start"
        [autoClose]="true"
        [attr.aria-label]="ariaLabel()"
        [anchor]="point"
        [sheetOnMobile]="sheetOnMobile()"
        [class]="panelClass()"
        [bsContextMenuItems]="items()"
        [panelClass]="panelClass()"
        [itemClass]="itemClass()"
        (chosen)="choose($event)"
        (hidden)="gone.emit()"
      ></div>
    }
  `,
  styles: `
    span {
      position: fixed;
    }
  `,
})
class ContextMenuHost {
  readonly content = input.required<BsContextMenuContent<never>>();
  readonly data = input.required<never>();
  readonly x = input.required<number>();
  readonly y = input.required<number>();
  readonly ariaLabel = input.required<string>();
  readonly sheetOnMobile = input.required<BsSheetOnMobile>();
  readonly panelClass = input.required<string>();
  readonly itemClass = input.required<string>();
  readonly gone = output();
  readonly menu = viewChild.required(BsMenu);
  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected readonly template = computed(() => {
    const content = this.content();
    return content instanceof TemplateRef ? content : null;
  });
  protected readonly items = computed(() => {
    const content = this.content();
    if (content instanceof TemplateRef) return [];
    if (typeof content !== 'function') return content;
    // Once for each opening: an action can take away what the function asks for.
    const data = this.data();
    return untracked(() => content(data));
  });

  constructor() {
    // Whoever writes a template writes the items of an ordinary menu.
    afterNextRender(() => {
      if (!this.template()) return;
      for (const menu of this.element.querySelectorAll('.menu')) menu.role = 'menu';
      for (const group of this.element.querySelectorAll('[role=radiogroup]')) group.role = 'group';
      for (const header of this.element.querySelectorAll('.menu-header')) {
        header.role = 'presentation';
      }
      for (const item of this.element.querySelectorAll('.menu-item')) {
        const { role } = item;
        if (!role) item.role = 'menuitem';
        else if (role === 'checkbox' || role === 'radio') item.role = `menuitem${role}`;
        if (item.ariaExpanded) item.ariaHasPopup = 'menu';
      }
    });
  }

  protected choose(item: BsContextMenuItem<never>): void {
    item.action?.(this.data());
  }
}

/** Opens a menu at a point of the window. Only one is open at a time. */
@Service()
export class BsContextMenuService {
  private readonly app = inject(ApplicationRef);
  private readonly document = inject(DOCUMENT);
  private readonly config = ɵinjectBsConfig().contextMenu ?? {};
  private closeCurrent = () => {};

  /** Opens it where the event happened, and focuses its first item. */
  open<T>(
    event: BsContextMenuPoint,
    content: BsContextMenuContent<T>,
    data: T,
    options: BsContextMenuOptions = {},
  ): BsContextMenuRef {
    this.closeCurrent();
    const { document } = this;
    const target = event.target instanceof Element ? event.target : document.body;
    const before = document.activeElement as HTMLElement | null;
    const box = target.getBoundingClientRect();
    // Some browsers do not say where, if it was a key.
    const isPoint = event.clientX !== 0 || event.clientY !== 0;
    const x = isPoint ? event.clientX : box.left + box.width / 2;
    const y = isPoint ? event.clientY : box.top + box.height / 2;

    let isGone = false;
    const destroy = () => {
      if (isGone) return;
      isGone = true;
      component.destroy();
      component.location.nativeElement.remove();
    };
    const component = createComponent(ContextMenuHost, {
      environmentInjector: this.app.injector,
      bindings: [
        inputBinding('content', () => content),
        inputBinding('data', () => data),
        inputBinding('x', () => x),
        inputBinding('y', () => y),
        inputBinding(
          'ariaLabel',
          () => options.ariaLabel ?? this.config.ariaLabel ?? 'Context menu',
        ),
        inputBinding('panelClass', () => options.panelClass ?? this.config.panelClass ?? ''),
        inputBinding('itemClass', () => options.itemClass ?? this.config.itemClass ?? ''),
        inputBinding('sheetOnMobile', () => ɵsheetAttribute(options.sheetOnMobile)),
        outputBinding('gone', destroy),
      ],
    });
    const element: HTMLElement = component.location.nativeElement;
    element.dir = getComputedStyle(target).direction;
    // A modal dialog makes everything outside it unusable.
    (target.closest('dialog:modal') ?? document.body).append(element);
    this.app.attachView(component.hostView);
    component.changeDetectorRef.detectChanges();

    const menu = component.instance.menu();
    menu.open.subscribe((isOpen) => {
      if (isOpen) return;
      document.removeEventListener('scroll', onScroll, true);
      // Not if a press elsewhere has taken focus already.
      if (element.contains(document.activeElement)) before?.focus({ preventScroll: true });
    });
    const onScroll = ({ target }: Event) => {
      const isSheet = element.querySelector('.bs-sheet');
      if (!isSheet && !element.contains(target as Node)) menu.open.set(false);
    };
    document.addEventListener('scroll', onScroll, { capture: true, passive: true });
    // Also when the app goes while it is open.
    component.onDestroy(() => document.removeEventListener('scroll', onScroll, true));
    menu.openAt('first');
    this.closeCurrent = destroy;
    return { close: () => menu.open.set(false) };
  }
}

/** Opens a menu on a right click, on the keys for it, or when a finger rests on the element. */
@Directive({
  selector: '[bsContextMenu]',
  exportAs: 'bsContextMenu',
  host: {
    '[style.-webkit-touch-callout]': 'bsContextMenu() ? "none" : null',
    '(contextmenu)': 'onContextMenu($event)',
    '(pointerdown)': 'onPointerDown($event)',
  },
})
export class BsContextMenu<T> {
  private readonly config = ɵinjectBsConfig().contextMenu ?? {};

  /** Without one, the browser shows its own. */
  readonly bsContextMenu = input.required<BsContextMenuContent<T> | null | undefined>();
  /** What the template and the actions get. */
  readonly bsContextMenuData = input<T>();
  /** Works the data out from where it opens, for an area with no element for each part. */
  readonly bsContextMenuDataAt = input<((point: BsContextMenuPoint) => T) | null>();
  readonly bsContextMenuLabel = input<string>();
  readonly panelClass = input(this.config.panelClass);
  readonly itemClass = input(this.config.itemClass);
  readonly sheetOnMobile = input<BsSheetOnMobile, unknown>('auto', { transform: ɵsheetAttribute });

  /** Before it opens. */
  readonly contextMenuOpen = output<T>();

  private readonly service = inject(BsContextMenuService);
  private readonly document = inject(DOCUMENT);
  private stopPress = () => {};
  /** The press that is going on has opened the menu already. */
  private isOpenedByPress = false;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stopPress());
  }

  protected onContextMenu(event: MouseEvent): void {
    if (event.defaultPrevented || !this.bsContextMenu()) return;
    // Also for the areas around it.
    event.preventDefault();
    this.stopPress();
    if (!this.isOpenedByPress) this.open(event);
  }

  protected onPointerDown(event: PointerEvent): void {
    this.isOpenedByPress = false;
    // Android sends `contextmenu` for a long press, iOS does not.
    if (event.pointerType !== 'touch' || !event.isPrimary || !this.bsContextMenu()) return;
    if (claimed.has(event)) return;
    claimed.add(event);
    this.stopPress();
    const { document } = this;
    const { target, clientX, clientY } = event;
    const onMove = (move: PointerEvent) => {
      if (Math.hypot(move.clientX - clientX, move.clientY - clientY) > SLOP) stop();
    };
    const timer = setTimeout(() => {
      stop();
      this.isOpenedByPress = true;
      this.open({ target, clientX, clientY });
      swallowClick(document);
    }, LONG_PRESS);
    const stop = () => {
      clearTimeout(timer);
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', stop);
      document.removeEventListener('pointercancel', stop);
    };
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', stop);
    document.addEventListener('pointercancel', stop);
    this.stopPress = stop;
  }

  private open(event: BsContextMenuPoint): void {
    const at = this.bsContextMenuDataAt();
    const data = at ? at(event) : (this.bsContextMenuData() as T);
    this.contextMenuOpen.emit(data);
    this.service.open(event, this.bsContextMenu()!, data, {
      ariaLabel: this.bsContextMenuLabel(),
      sheetOnMobile: this.sheetOnMobile(),
      panelClass: this.panelClass(),
      itemClass: this.itemClass(),
    });
  }
}

/** Presses that an element further inside waits for. */
const claimed = new WeakSet<Event>();

/** When the finger lets go, that is no click. */
function swallowClick(document: Document): void {
  const swallow = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
  };
  document.addEventListener('click', swallow, { capture: true, once: true });
  const next = () => document.removeEventListener('click', swallow, true);
  document.addEventListener('pointerdown', next, { capture: true, once: true });
}
