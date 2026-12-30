import { NgComponentOutlet, NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  Component,
  computed,
  contentChild,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  Injector,
  input,
  signal,
  TemplateRef,
  untracked,
  viewChild,
} from '@angular/core';
import { BsOverlayStackService, ɵBsToolIcon, ɵmaximize } from '@whiteink/ngxb';
import { BsDrawerDismiss, BsDrawerService } from '@whiteink/ngxb/drawer';
import { BsMenu, BsMenuToggle } from '@whiteink/ngxb/menu';
import { BsDashboardService } from './dashboard-service';
import { ICONS } from './icons';
import type { BsDashboardWidgetItem } from './model';
import { STAGE } from './stage';

export interface BsDashboardWidgetSettingsContext {
  $implicit: BsDashboardWidget;
}

/** A form for the settings of the widget around it, shown in a drawer. */
@Directive({ selector: 'ng-template[bsDashboardWidgetSettings]' })
export class BsDashboardWidgetSettings {
  readonly template = inject<TemplateRef<BsDashboardWidgetSettingsContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _: BsDashboardWidgetSettings,
    context: unknown,
  ): context is BsDashboardWidgetSettingsContext {
    return true;
  }
}

const FOCUSABLE = 'a[href], button, input, select, textarea, summary, iframe, [tabindex]';

let lastId = 0;

/** What is in the drawer with the settings. */
@Component({
  selector: 'ng-component',
  imports: [BsDrawerDismiss, NgComponentOutlet, NgTemplateOutlet],
  template: `
    <div class="drawer-header">
      <h2 class="drawer-title" [id]="id">{{ labels.settings(widget.heading()) }}</h2>
      <button class="btn-close" [attr.aria-label]="labels.close" bsDrawerDismiss></button>
    </div>
    <div class="drawer-body">
      @if (widget.form(); as form) {
        <ng-container
          [ngTemplateOutlet]="form.template"
          [ngTemplateOutletContext]="{ $implicit: widget }"
        />
      } @else {
        <ng-container [ngComponentOutlet]="widget.def()?.settings ?? null" />
      }
    </div>
  `,
  host: { '[attr.aria-labelledby]': 'id' },
})
class SettingsDrawer {
  protected readonly id = `bs-dashboard-settings-${++lastId}`;
  protected readonly widget: BsDashboardWidget = inject(BsDashboardWidget);
  protected readonly labels = inject(STAGE).labels;
}

/** The button that moves a widget: with the mouse, a finger or the arrow keys. Only while editing. */
@Directive({
  selector: 'button[bsDashboardDragHandle]',
  host: {
    type: 'button',
    // Else a finger on it would scroll.
    style: 'touch-action: none; cursor: grab',
    '[hidden]': '!widget.canMove()',
    '[attr.aria-label]': 'stage.labels.move(widget.heading())',
    '[attr.aria-describedby]': 'stage.instructionsId',
    '(pointerdown)': 'onPress($event)',
    '(keydown)': 'onKeydown($event)',
  },
})
export class BsDashboardDragHandle {
  protected readonly stage = inject(STAGE);
  protected readonly widget: BsDashboardWidget = inject(BsDashboardWidget);

  constructor() {
    this.widget.handle = inject<ElementRef<HTMLButtonElement>>(ElementRef).nativeElement;
  }

  protected onPress(event: PointerEvent): void {
    // The header would hear it, too.
    event.stopPropagation();
    this.stage.startMove(event, this.widget.widgetId());
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    const sideways = this.stage.isRtl() ? -1 : 1;
    const way = {
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
      ArrowLeft: [-sideways, 0],
      ArrowRight: [sideways, 0],
    }[event.key];
    if (!way) return;
    event.preventDefault();
    const id = this.widget.widgetId();
    if (event.shiftKey) this.stage.grow(id, way[0], way[1]);
    else this.stage.nudge(id, way[0], way[1]);
  }
}

/**
 * The top of a widget, with its title and buttons. A widget with a `title` has one by itself. Write
 * your own into a `<bs-dashboard-widget>` to have more in it.
 */
@Component({
  selector: 'bs-dashboard-widget-header',
  imports: [BsDashboardDragHandle, BsMenu, BsMenuToggle, ɵBsToolIcon],
  template: `
    @if (service.isEditing() && !widget.maximized() && !widget.item().locked) {
      @if (service.isStacked()) {
        @for (way of ways; track way.by) {
          <button
            type="button"
            class="btn-icon btn-sm btn-text theme-secondary"
            [attr.aria-label]="labels.move(widget.heading()) + ': ' + way.label"
            (click)="stage.reorder(widget.widgetId(), way.by)"
          >
            <bs-tool-icon [path]="way.icon" />
          </button>
        }
      } @else {
        <button bsDashboardDragHandle class="btn-icon btn-sm btn-text theme-secondary">
          <bs-tool-icon [path]="icons.grip" />
        </button>
      }
    }
    @if (icon(); as classes) {
      <i [class]="classes" aria-hidden="true"></i>
    }
    <span class="title">{{ widget.heading() }}</span>
    <ng-content />
    @if (service.isEditing() && widget.item().locked) {
      <bs-tool-icon class="lock" [path]="icons.lock" />
    }
    @if (widget.hasSettings() && !hasMenu()) {
      <button
        type="button"
        class="btn-icon btn-sm btn-text theme-secondary"
        [attr.aria-label]="labels.settings(widget.heading())"
        (click)="widget.openSettings()"
      >
        <bs-tool-icon [path]="icons.settings" />
      </button>
    }
    @if (widget.canMaximize()) {
      <button
        type="button"
        class="btn-icon btn-sm btn-text theme-secondary"
        [attr.aria-label]="
          (widget.maximized() ? labels.restore : labels.maximize)(widget.heading())
        "
        (click)="widget.maximized.set(!widget.maximized())"
      >
        <bs-tool-icon [path]="widget.maximized() ? icons.restore : icons.maximize" />
      </button>
    }
    @if (hasMenu()) {
      <button
        type="button"
        class="btn-icon btn-sm btn-text theme-secondary"
        [attr.aria-label]="labels.actions(widget.heading())"
        [bsMenuToggle]="menu"
      >
        <bs-tool-icon [path]="icons.more" />
      </button>
      <div bsMenu #menu="bsMenu" placement="bottom-end">
        @if (widget.canMove() && !widget.item().collapsed) {
          <button type="button" class="menu-item" (click)="widget.togglePad()">
            {{ labels.moveOrResize }}
          </button>
        }
        @if (widget.hasSettings()) {
          <button type="button" class="menu-item" (click)="widget.openSettings()">
            {{ labels.openSettings }}
          </button>
        }
        <button type="button" class="menu-item" (click)="collapse()">
          {{ widget.item().collapsed ? labels.expand : labels.collapse }}
        </button>
        <button type="button" class="menu-item" (click)="stage.remove(widget.widgetId())">
          {{ labels.remove }}
        </button>
      </div>
    }
  `,
  host: {
    '[class.can-move]': 'widget.canMove()',
    '(pointerdown)': 'onPress($event)',
  },
  styles: `
    :host {
      display: flex;
      flex: none;
      gap: 0.25rem;
      align-items: center;
      min-block-size: 2.5rem;
      padding-block: 0.25rem;
      padding-inline: 0.75rem 0.375rem;
      font-size: var(--bs-font-size-sm);
      color: var(--ngxb-dashboard-header-color, var(--bs-fg-2));
    }
    :host(.can-move) {
      padding-inline-start: 0.375rem;
      cursor: grab;
      user-select: none;
    }
    .title {
      flex: 1;
      min-inline-size: 0;
      margin-inline: 0.25rem;
      overflow: hidden;
      font-weight: 600;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
    button {
      margin: 0;
    }
    .menu {
      cursor: default;
    }
    .lock {
      margin-inline: 0.25rem;
    }
  `,
})
export class BsDashboardWidgetHeader {
  protected readonly stage = inject(STAGE);
  protected readonly service = inject(BsDashboardService);
  protected readonly widget: BsDashboardWidget = inject(BsDashboardWidget);
  protected readonly labels = this.stage.labels;
  protected readonly icons = ICONS;
  protected readonly ways = [
    { by: -1, icon: ICONS.up, label: this.labels.up },
    { by: 1, icon: ICONS.down, label: this.labels.down },
  ] as const;
  protected readonly icon = computed(() => this.service.iconOf(this.widget.item()));
  protected readonly hasMenu = computed(
    () => this.service.isEditing() && !this.widget.maximized() && !this.widget.item().locked,
  );

  protected collapse(): void {
    const { id, collapsed } = this.widget.item();
    this.service.setCollapsed(id, !collapsed);
  }

  /** A finger on it scrolls, and only the handle is for fingers. */
  protected onPress(event: PointerEvent): void {
    if (event.pointerType !== 'mouse') return;
    if ((event.target as Element).closest('a, button, input, select, textarea, label, .menu'))
      return;
    this.stage.startMove(event, this.widget.widgetId());
  }
}

/**
 * One widget. Write it into a `<bs-dashboard>` with an item of the same id in the layout, or let the
 * dashboard draw it from `provideBsDashboardWidgets`. What is in it can inject it.
 */
@Component({
  selector: 'bs-dashboard-widget',
  exportAs: 'bsDashboardWidget',
  imports: [BsDashboardWidgetHeader, NgComponentOutlet, ɵBsToolIcon],
  template: `
    @if (!ownHeader() && (service.nameOf(item()) || service.isEditing())) {
      <bs-dashboard-widget-header>
        <ng-content select="[bsDashboardWidgetActions]" />
      </bs-dashboard-widget-header>
    }
    <div
      #body
      class="body"
      [class.closed]="isClosed()"
      [attr.tabindex]="needsFocus() ? 0 : null"
      [attr.role]="needsFocus() ? 'region' : null"
      [attr.aria-label]="needsFocus() ? heading() : null"
    >
      <ng-content />
      @if (def(); as def) {
        <ng-container [ngComponentOutlet]="def.component" />
      }
    </div>
    @if (canMove() && !item().collapsed) {
      <div class="corner" (pointerdown)="stage.startResize($event, widgetId())"></div>
      @if (pad()) {
        <div
          #padElement
          class="pad"
          role="group"
          [attr.aria-label]="labels.moveOrResize + ': ' + heading()"
          (keydown.escape)="closePad($event)"
        >
          @for (one of moves; track one.label) {
            <button
              type="button"
              class="btn-icon btn-sm btn-outline theme-secondary"
              [attr.aria-label]="one.label"
              (click)="one.run()"
            >
              <bs-tool-icon [class.sideways]="one.sideways" [path]="one.icon" />
            </button>
          }
        </div>
      }
    }
  `,
  host: {
    role: 'group',
    '[attr.aria-label]': 'heading()',
    // Else the browser would show it as a tooltip, too.
    '[attr.title]': 'null',
    '[class.editing]': 'service.isEditing()',
    '[class.held]': 'held()',
    '[style.display]': 'place() ? null : "none"',
    '[style.--x]': 'place()?.x',
    '[style.--y]': 'place()?.y',
    '[style.--w]': 'place()?.cols',
    '[style.--h]': 'place()?.rows',
    '[style.--i]': 'place()?.order',
    '[style.translate]': 'pulled()',
    '[style.inline-size.px]': 'held()?.size?.width',
    '[style.block-size.px]': 'held()?.size?.height',
  },
  styles: `
    :host {
      position: relative;
      display: flex;
      flex-direction: column;
      grid-area: auto / 1 / span var(--h) / -1;
      order: var(--i);
      min-inline-size: 0;
      min-block-size: 0;
      color: var(--bs-fg-body);
      background: var(--ngxb-dashboard-widget-bg, var(--bs-bg-body));
      border: var(
        --ngxb-dashboard-widget-border,
        var(--bs-border-width) solid var(--bs-border-color)
      );
      border-radius: var(--ngxb-dashboard-widget-radius, var(--bs-radius-7));
      box-shadow: var(--ngxb-dashboard-widget-shadow, none);
    }
    @container ngxb-dashboard (width >= 768px) {
      :host {
        grid-area: calc(var(--y) + 1) / calc(var(--x) + 1) / span var(--h) / span var(--w);
        order: 0;
      }
    }
    :host(.editing) {
      box-shadow: var(--ngxb-dashboard-widget-editing-shadow, var(--bs-box-shadow-sm));
    }
    :host(.held) {
      z-index: 2;
      opacity: 0.9;
      box-shadow: var(--bs-box-shadow-lg);
    }
    /* Fills the window. The browser would centre it. */
    :host([popover]) {
      position: fixed;
      inset: 0;
      inline-size: auto;
      max-inline-size: none;
      block-size: auto;
      max-block-size: none;
      margin: 0;
      padding: 0.5rem;
      border: 0;
      border-radius: 0;
    }
    .body {
      display: flex;
      flex: 1;
      flex-direction: column;
      min-block-size: 0;
      padding: var(--ngxb-dashboard-widget-padding, 0.75rem);
      overflow: auto;
    }
    .body:focus-visible {
      outline: var(--bs-focus-ring);
      outline-offset: -3px;
    }
    .body.closed {
      display: none;
    }
    bs-dashboard-widget-header + .body {
      padding-block-start: 0;
    }
    .corner {
      position: absolute;
      inset-block-end: 0;
      inset-inline-end: 0;
      z-index: 1;
      inline-size: 1.5rem;
      block-size: 1.5rem;
      touch-action: none;
      cursor: nwse-resize;
    }
    .corner:dir(rtl) {
      cursor: nesw-resize;
    }
    .corner::after {
      position: absolute;
      inset-block-end: 0.375rem;
      inset-inline-end: 0.375rem;
      inline-size: 0.625rem;
      block-size: 0.625rem;
      content: '';
      border-color: var(--bs-fg-3);
      border-style: solid;
      border-width: 0;
      border-block-end-width: 2px;
      border-inline-end-width: 2px;
      border-end-end-radius: 0.25rem;
    }
    .corner:hover::after {
      border-color: var(--bs-primary-base);
    }
    .pad {
      position: absolute;
      inset-block-start: 2.75rem;
      inset-inline: 0;
      z-index: 3;
      display: grid;
      grid-template-columns: repeat(4, auto);
      gap: 0.25rem;
      inline-size: max-content;
      padding: 0.375rem;
      margin-inline: auto;
      background: var(--bs-bg-body);
      border: var(--bs-border-width) solid var(--bs-border-color);
      border-radius: var(--bs-radius-5);
      box-shadow: var(--bs-box-shadow);
    }
    .pad button {
      margin: 0;
    }
    .sideways:dir(rtl) {
      transform: scaleX(-1);
    }
    @media (forced-colors: active) {
      .corner::after {
        border-color: ButtonText;
      }
      :host(.held) {
        outline: 2px solid Highlight;
      }
    }
  `,
})
export class BsDashboardWidget {
  /** The `id` of its item in the layout. */
  readonly widgetId = input.required<string>();
  /** Shown in its header. Without one, there is only a header while people edit. */
  readonly title = input<string>();
  /** Classes of an icon font, such as `bi bi-graph-up`. */
  readonly icon = input<string>();
  /** Whether it has a button to fill the window. */
  readonly maximizable = input(false, { transform: booleanAttribute });

  protected readonly service = inject(BsDashboardService);
  protected readonly stage = inject(STAGE);
  protected readonly labels = this.stage.labels;
  private readonly drawers = inject(BsDrawerService);
  private readonly injector = inject(Injector);
  private readonly stack = inject(BsOverlayStackService);
  /** @internal */
  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  /** @internal */
  handle?: HTMLElement;

  readonly item = computed<BsDashboardWidgetItem>(
    () =>
      this.service.itemOf(this.widgetId()) ?? { id: this.widgetId(), x: 0, y: 0, cols: 1, rows: 1 },
  );
  /** What people have set in it. */
  readonly config = computed<Record<string, unknown>>(() => this.item().config ?? {});
  /** Its name, also when people have given it another one. */
  readonly heading = computed(() => this.service.titleOf(this.item()));
  /** Whether it fills the window. */
  readonly maximized = signal(false);

  /** What the dashboard draws in it. @internal */
  readonly def = computed(() => this.service.widgets.get(this.item().type ?? ''));
  protected readonly ownHeader = contentChild(BsDashboardWidgetHeader, { descendants: true });
  /** @internal */
  readonly form = contentChild(BsDashboardWidgetSettings);
  /** @internal */
  readonly hasSettings = computed(() => !!this.form() || !!this.def()?.settings);
  /** @internal */
  readonly canMaximize = computed(
    () => (this.maximizable() || !!this.def()?.maximizable) && !this.isClosed(),
  );
  /** @internal */
  readonly canMove = computed(
    () =>
      this.service.isEditing() &&
      !this.service.isStacked() &&
      !this.maximized() &&
      !this.item().locked,
  );
  protected readonly isClosed = computed(() => !!this.item().collapsed && !this.maximized());

  // ---- Its place ----

  /** While it is held, it stays where it was, and only looks as if it had moved. */
  protected readonly held = computed(() => {
    const drag = this.stage.drag();
    return drag?.id === this.widgetId() ? drag : null;
  });
  protected readonly place = computed(() => {
    if (this.service.isLoading()) return null;
    const mine = ({ id }: BsDashboardWidgetItem) => id === this.widgetId();
    const items = (!this.held() && this.stage.drag()?.items) || this.service.gridItems();
    const item = items.find(mine);
    if (!item) return null;
    const { x, y, cols, rows, collapsed } = item;
    const order = this.service.stackItems().findIndex(mine);
    return { x, y, cols, rows: collapsed ? 1 : rows, order };
  });
  protected readonly pulled = computed(() => {
    const held = this.held();
    return held && !held.size ? `${held.dx}px ${held.dy}px` : null;
  });
  private last?: { left: number; top: number; stepX: number };

  protected readonly pad = signal(false);
  private readonly padElement = viewChild<ElementRef<HTMLElement>>('padElement');
  protected readonly moves = [
    ...(
      [
        ['up', 0, -1],
        ['down', 0, 1],
        ['start', -1, 0],
        ['end', 1, 0],
      ] as const
    ).map(([name, x, y]) => ({
      label: this.labels[name],
      icon: ICONS[name],
      sideways: !!x,
      run: () => this.stage.nudge(this.widgetId(), x, y),
    })),
    ...(
      [
        ['taller', 0, 1],
        ['shorter', 0, -1],
        ['narrower', -1, 0],
        ['wider', 1, 0],
      ] as const
    ).map(([name, cols, rows]) => ({
      label: this.labels[name],
      icon: ICONS[name],
      sideways: !!cols,
      run: () => this.stage.grow(this.widgetId(), cols, rows),
    })),
  ];
  private readonly body = viewChild.required<ElementRef<HTMLElement>>('body');
  /** It scrolls, and nothing in it takes the focus. Without it, the keys could not scroll it. */
  protected readonly needsFocus = signal(false);
  private closeSettings = () => {};

  constructor() {
    afterRenderEffect((onCleanup) => {
      if (this.maximized())
        onCleanup(ɵmaximize(this.element, this.stack, () => this.maximized.set(false)));
    });
    afterRenderEffect(() => this.glide());
    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(() => this.closeSettings());
    afterNextRender(() => {
      // Not in a simulated browser, such as the one of unit tests.
      if (typeof ResizeObserver === 'undefined') return;
      const body = this.body().nativeElement;
      const look = () => {
        const { scrollWidth, clientWidth, scrollHeight, clientHeight } = body;
        const scrolls = scrollWidth > clientWidth || scrollHeight > clientHeight;
        this.needsFocus.set(scrolls && !body.querySelector(FOCUSABLE));
      };
      const sizes = new ResizeObserver(look);
      sizes.observe(body);
      const contents = new MutationObserver(look);
      contents.observe(body, { childList: true, subtree: true, characterData: true });
      destroyRef.onDestroy(() => {
        sizes.disconnect();
        contents.disconnect();
      });
    });
  }

  /** Changes some of its settings, and keeps the others. */
  updateConfig(change: Record<string, unknown>): void {
    this.service.updateConfig(this.widgetId(), change);
  }

  /** Takes it from the dashboard. */
  remove(): void {
    this.stage.remove(this.widgetId());
  }

  /** @internal */
  openSettings(): void {
    // All that is changed in there is one step.
    this.service.endStep();
    const ref = this.drawers.open(SettingsDrawer, { placement: 'end', injector: this.injector });
    this.closeSettings = () => ref.dismiss();
    void ref.result.then(() => this.service.endStep());
  }

  /** @internal */
  togglePad(): void {
    this.pad.update((isOpen) => !isOpen);
    afterNextRender(
      { write: () => this.padElement()?.nativeElement.querySelector('button')?.focus() },
      { injector: this.injector },
    );
  }

  protected closePad(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.pad.set(false);
    this.handle?.focus();
  }

  /** From where it was to where it is now, but not when the window gets another size. */
  private glide(): void {
    const { stepX, stepY } = this.stage.metrics();
    const place = this.place();
    const held = this.held();
    const before = this.last;
    if (!place || untracked(this.service.isStacked)) {
      this.last = undefined;
      return;
    }
    const sign = this.stage.isRtl() ? -1 : 1;
    const { dx, dy } = held && !held.size ? held : { dx: 0, dy: 0 };
    const now = { left: place.x * stepX * sign + dx, top: place.y * stepY + dy, stepX };
    this.last = now;
    if (held || !before || before.stepX !== stepX) return;
    const [x, y] = [before.left - now.left, before.top - now.top];
    if ((!x && !y) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // Added to one that has not ended yet, it goes on smoothly.
    this.element.animate([{ transform: `translate(${x}px, ${y}px)` }, { transform: 'none' }], {
      duration: 200,
      easing: 'ease-out',
      composite: 'add',
    });
  }
}
