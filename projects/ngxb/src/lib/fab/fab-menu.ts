import {
  afterRenderEffect,
  booleanAttribute,
  Component,
  computed,
  DestroyRef,
  Directive,
  DOCUMENT,
  ElementRef,
  inject,
  input,
  model,
  output,
  untracked,
  viewChild,
} from '@angular/core';
import {
  BsAppearance,
  BsOverlayStackService,
  BsPlacement,
  injectBsAppearance,
  ɵblockClicks,
  ɵbuttonType,
  ɵholdDisplay,
  ɵinjectBsConfig,
  ɵinjectSheetMode,
  ɵopenPopup,
  ɵsheetAttribute,
  ɵtransitionsEnd,
  type BsSheetOnMobile,
} from '@whiteink/ngxb';
import { injectFabStyles } from './fab-styles';

/** `start` and `end` follow the direction of the text. */
export type BsFabPosition = `${'top' | 'bottom'}-${'start' | 'center' | 'end'}`;
/** Whether it floats over the window, or in the nearest parent that is `position-relative`. */
export type BsFabScope = 'viewport' | 'container';
/** `'auto'` is down at the top, and up everywhere else. */
export type BsFabDirection = 'up' | 'down' | 'start' | 'end' | 'auto';
/** What opens the menu besides a click, which always does. `'both'` is the mouse and the focus. */
export type BsFabTrigger = 'click' | 'hover' | 'focus' | 'both';

export interface BsFabConfig {
  /** Default `'bottom-end'`. */
  position?: BsFabPosition;
  /** Default `'viewport'`. */
  scope?: BsFabScope;
  /** Default `'auto'`. */
  direction?: BsFabDirection;
  /** Default `'click'`. */
  trigger?: BsFabTrigger;
  /** Default false. */
  backdrop?: boolean;
  backdropClass?: string;
  panelClass?: string;
  itemClass?: string;
  /** Default `'default'`. */
  appearance?: BsAppearance;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    fab?: BsFabConfig;
  }
}

const PLACEMENTS = { up: 'top', down: 'bottom', start: 'start', end: 'end' } as const;
/** Long enough to cross the gap between the button and its actions. */
const HOVER_DELAY = 250;

let lastId = 0;

/** A floating button that opens some actions: one `[bsFab]`, and any number of `[bsFabAction]`. */
@Component({
  selector: 'bs-fab-menu',
  exportAs: 'bsFabMenu',
  template: `
    @if (backdrop()) {
      <div class="bs-fab-backdrop" [class]="backdropClass()" [class.show]="open()"></div>
    }
    <ng-content select="[bsFab]" />
    <div
      #panel
      class="bs-fab-panel"
      popover="manual"
      role="menu"
      [class]="panelClass()"
      [style]="panelStyle()"
      [id]="id"
      [attr.aria-orientation]="flow()"
      [attr.data-ngxb-flow]="flow()"
      [attr.data-ngxb-direction]="side()"
      (click)="onChoose($event)"
      (keydown)="onKeydown($event)"
      (pointerenter)="onHover($event, true)"
      (pointerleave)="onHover($event, false)"
    >
      <ng-content />
    </div>
  `,
  host: {
    '[attr.data-ngxb-place]': 'position()',
    '[attr.data-ngxb-scope]': 'scope()',
    '(focusout)': 'onFocusOut($event)',
  },
})
export class BsFabMenu {
  private readonly config = ɵinjectBsConfig().fab ?? {};

  readonly open = model(false);
  readonly position = input<BsFabPosition>(this.config.position ?? 'bottom-end');
  readonly scope = input<BsFabScope>(this.config.scope ?? 'viewport');
  /** Where the actions are. They go to the other side when there is no room. */
  readonly direction = input<BsFabDirection>(this.config.direction ?? 'auto');
  readonly trigger = input<BsFabTrigger>(this.config.trigger ?? 'click');
  /** Whether choosing an action closes it. */
  readonly autoClose = input(true, { transform: booleanAttribute });
  /** Whether the page behind it goes dark. */
  readonly backdrop = input(this.config.backdrop ?? false, { transform: booleanAttribute });
  /** Whether the actions are a list at the bottom of a small window. */
  readonly sheetOnMobile = input<BsSheetOnMobile, unknown>('auto', { transform: ɵsheetAttribute });
  readonly backdropClass = input(this.config.backdropClass ?? '');
  /** For the element around the actions. */
  readonly panelClass = input(this.config.panelClass ?? '');
  readonly panelStyle = input<Record<string, string | null>>();
  /** For every action. */
  readonly itemClass = input(this.config.itemClass ?? '');

  /** Of the actions. */
  readonly appearance = input<BsAppearance>();

  /** Fully visible. */
  readonly shown = output();
  /** Fully gone. */
  readonly hidden = output();

  /** @internal */
  readonly look = injectBsAppearance(this.appearance, 'fab');
  /** @internal */
  readonly id = `bs-fab-menu-${++lastId}`;
  /**
   * The button that opens it.
   * @internal
   */
  toggle: HTMLElement | null = null;

  protected readonly side = computed(() => {
    const direction = this.direction();
    if (direction !== 'auto') return direction;
    return this.position().startsWith('top') ? 'down' : 'up';
  });
  protected readonly flow = computed(() =>
    ['start', 'end'].includes(this.side()) ? 'horizontal' : 'vertical',
  );

  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');
  private readonly document = inject(DOCUMENT);
  private readonly stack = inject(BsOverlayStackService);
  private readonly isSheet = ɵinjectSheetMode(this.sheetOnMobile);
  private openedBy: 'click' | 'hover' | 'focus' | null = null;
  private isShown = false;
  private isReturning = false;
  private focusWhenShown: 'first' | 'last' | null = null;
  private hoverTimer: ReturnType<typeof setTimeout> | undefined;
  /** Changes with every opening and closing, so that what waits for an older one can tell. */
  private run = 0;
  private stop = () => {};

  constructor() {
    injectFabStyles();
    afterRenderEffect(() => {
      const open = this.open();
      untracked(() => {
        if (open && !this.isShown) this.show();
        else if (!open && this.isShown) this.hide();
      });
    });
    inject(DestroyRef).onDestroy(() => {
      this.run++;
      clearTimeout(this.hoverTimer);
      this.stop();
    });
  }

  /** @internal */
  onToggleClick(event: MouseEvent): void {
    // It may be a link.
    event.preventDefault();
    const isFinal = this.openedBy !== 'hover' && this.openedBy !== 'focus';
    if (this.open() && isFinal) {
      this.open.set(false);
      return;
    }
    if (event.detail === 0) this.openAt('first');
    // Safari does not focus a button that is clicked, and the arrow keys start here.
    else this.returnFocus();
    this.openedBy = 'click';
    this.open.set(true);
  }

  /** @internal */
  onToggleKeydown(event: KeyboardEvent): void {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    event.preventDefault();
    this.openAt(event.key === 'ArrowDown' ? 'first' : 'last');
  }

  /** @internal */
  onToggleFocus(): void {
    if (this.isReturning || this.open() || !['focus', 'both'].includes(this.trigger())) return;
    this.openedBy = 'focus';
    this.open.set(true);
  }

  /** @internal */
  onHover({ pointerType }: PointerEvent, isOver: boolean): void {
    if (pointerType !== 'mouse' || !['hover', 'both'].includes(this.trigger())) return;
    clearTimeout(this.hoverTimer);
    if (isOver && !this.open()) {
      this.openedBy = 'hover';
      this.open.set(true);
    } else if (!isOver && this.openedBy === 'hover') {
      this.hoverTimer = setTimeout(() => this.open.set(false), HOVER_DELAY);
    }
  }

  protected onFocusOut({ relatedTarget }: FocusEvent): void {
    if (relatedTarget && !this.owns(relatedTarget as Node)) this.open.set(false);
  }

  protected onChoose({ target }: Event): void {
    const action = (target as Element).closest('[role=menuitem]');
    if (action && this.autoClose()) this.open.set(false);
  }

  protected onKeydown(event: KeyboardEvent): void {
    const items = this.items();
    const index = items.indexOf(event.target as HTMLElement);
    if (index < 0 || event.defaultPrevented) return;
    const isRtl = getComputedStyle(this.panel().nativeElement).direction === 'rtl';
    const isAcross = this.flow() === 'horizontal';
    const [next, previous] = isRtl ? ['ArrowLeft', 'ArrowRight'] : ['ArrowRight', 'ArrowLeft'];
    const { key } = event;
    let to: number;
    if (key === 'ArrowDown' || (isAcross && key === next)) to = index + 1;
    else if (key === 'ArrowUp' || (isAcross && key === previous)) to = index - 1;
    else if (key === 'Home') to = 0;
    else if (key === 'End') to = items.length - 1;
    else return;
    event.preventDefault();
    items[to]?.focus();
  }

  private openAt(item: 'first' | 'last'): void {
    if (this.isShown) this.focusItem(item);
    else this.focusWhenShown = item;
    this.open.set(true);
  }

  private show(): void {
    const panel = this.panel().nativeElement;
    const items = this.items();
    // Those beside the button come first.
    const isTowards = ['up', 'start'].includes(this.side());
    items.forEach((item, index) => {
      const order = isTowards ? items.length - 1 - index : index;
      item.style.setProperty('--_ngxb-fab-index', `${order}`);
    });
    panel.style.setProperty('--_ngxb-fab-count', `${items.length}`);
    if (this.toggle) {
      this.toggle.id ||= `${this.id}-toggle`;
      panel.setAttribute('aria-labelledby', this.toggle.id);
    }
    this.isShown = true;
    panel.inert = false;
    panel.style.display = '';
    panel.classList.add('show');
    this.stop = ɵopenPopup({
      anchor: this.toggle ?? panel.parentElement!,
      element: panel,
      stack: this.stack,
      isSheet: this.isSheet(),
      placement: (): BsPlacement => PLACEMENTS[this.side()],
      gap: 12,
      onPlaced: ({ x, center }) => {
        const isRight = x + center > this.document.documentElement.clientWidth / 2;
        panel.setAttribute('data-ngxb-labels', isRight ? 'left' : 'right');
      },
      onEscape: () => this.open.set(false),
      onPressOutside: ({ target }) => {
        if (!this.toggle?.contains(target as Node)) this.open.set(false);
      },
    });
    if (this.focusWhenShown) this.focusItem(this.focusWhenShown);
    this.focusWhenShown = null;
    this.afterTransitions(() => this.shown.emit());
  }

  private hide(): void {
    const panel = this.panel().nativeElement;
    clearTimeout(this.hoverTimer);
    this.isShown = false;
    this.openedBy = null;
    this.stop();
    const letGo = ɵholdDisplay(panel);
    if (panel.contains(this.document.activeElement)) this.returnFocus();
    panel.classList.remove('show');
    // Nothing in it may be used while it fades out.
    panel.inert = true;
    this.afterTransitions(() => {
      panel.hidePopover();
      letGo();
      this.hidden.emit();
    });
  }

  /** Without opening it again. */
  private returnFocus(): void {
    this.isReturning = true;
    this.toggle?.focus({ preventScroll: true });
    this.isReturning = false;
  }

  private afterTransitions(next: () => void): void {
    const run = ++this.run;
    ɵtransitionsEnd(this.panel().nativeElement).then(() => {
      if (run === this.run) next();
    });
  }

  private items(): HTMLElement[] {
    return [...this.panel().nativeElement.querySelectorAll<HTMLElement>('[role=menuitem]')];
  }

  private focusItem(item: 'first' | 'last'): void {
    this.items()
      .at(item === 'first' ? 0 : -1)
      ?.focus();
  }

  private owns(node: Node): boolean {
    return !!this.toggle?.contains(node) || this.panel().nativeElement.contains(node);
  }
}

/** One of the actions of a `bs-fab-menu`. What is in it is its icon. */
@Component({
  selector: 'button[bsFabAction], a[bsFabAction]',
  template: `
    <ng-content />
    @if (label()) {
      <span class="bs-fab-label">{{ label() }}</span>
    }
  `,
  host: {
    role: 'menuitem',
    tabindex: '-1',
    '[class]': 'classes()',
    '[attr.type]': 'type',
    '[attr.aria-disabled]': 'disabled() || null',
    '[attr.data-ngxb-appearance]': 'menu.look()',
  },
})
export class BsFabAction {
  /** Stands beside it, and is its name. Without one, it needs an `aria-label`. */
  readonly label = input('');
  /** Like every item of a menu, it can still have the focus. */
  readonly disabled = input(false, { transform: booleanAttribute });

  protected readonly menu = inject(BsFabMenu);
  protected readonly type = ɵbuttonType();
  protected readonly classes = computed(() => `bs-fab-action ${this.menu.itemClass()}`);

  constructor() {
    ɵblockClicks(this.disabled);
  }
}

/** What the button shows only while its menu is open, or only while it is closed. */
@Directive({
  selector: '[bsFabIcon]',
  host: { class: 'bs-fab-icon', '[style.display]': 'isThere() ? null : "none"' },
})
export class BsFabIcon {
  readonly when = input.required<'open' | 'closed'>({ alias: 'bsFabIcon' });
  private readonly menu = inject(BsFabMenu);
  protected readonly isThere = computed(() => this.menu.open() === (this.when() === 'open'));
}
