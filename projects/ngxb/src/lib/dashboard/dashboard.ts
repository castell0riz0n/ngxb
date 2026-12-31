import {
  afterNextRender,
  booleanAttribute,
  Component,
  computed,
  contentChildren,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  model,
  numberAttribute,
  OnDestroy,
  output,
  signal,
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';
import {
  ɵBsBrowser,
  ɵBsToolIcon,
  ɵedgeScroll,
  ɵinjectStatus,
  ɵlisten,
  ɵtrackDrag,
} from '@whiteink/ngxb';
import { BsDialogService } from '@whiteink/ngxb/dialog';
import { BsDrawerService } from '@whiteink/ngxb/drawer';
import { BsHotkeysService } from '@whiteink/ngxb/services';
import { BsSkeleton } from '@whiteink/ngxb/skeleton';
import { injectLabels } from './config';
import { BsDashboardService, DashboardView } from './dashboard-service';
import { ICONS } from './icons';
import { move, span } from './layout';
import type {
  BsDashboardCollision,
  BsDashboardCompact,
  BsDashboardLayout,
  BsDashboardPersistenceAdapter,
  BsDashboardResize,
  BsDashboardWidgetItem,
} from './model';
import { Picker } from './picker';
import { Drag, Metrics, STAGE, Stage } from './stage';
import { BsDashboardWidget } from './widget';

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const rowAttribute = (value: unknown): number | 'auto' =>
  value === 'auto' ? value : numberAttribute(value, 80);

let lastId = 0;

/**
 * Widgets in a grid that people arrange as they like. Where there is no room for a grid, they stand
 * one above the other. Whatever happens to it can also be done with the `BsDashboardService`.
 */
@Component({
  selector: 'bs-dashboard',
  exportAs: 'bsDashboard',
  imports: [BsDashboardWidget, BsSkeleton, ɵBsToolIcon],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
  host: { role: 'group' },
  providers: [
    { provide: STAGE, useExisting: BsDashboard },
    {
      provide: BsDashboardService,
      useFactory: () => {
        const given = inject(BsDashboardService, { skipSelf: true, optional: true });
        // One inside of a widget, or a second one beside it, has its own.
        return given && !untracked(given.view) ? given : new BsDashboardService();
      },
    },
  ],
})
export class BsDashboard implements Stage, OnDestroy {
  /** Everything that can be done to it from code. */
  readonly service = inject(BsDashboardService);
  /** Where everything is. Without one, it is what the `adapter` has, or else the default. */
  readonly layout = model<BsDashboardLayout>();
  /** Whether people can move, resize, add and remove widgets now. */
  readonly editable = model(false);
  /** What there is at first, and after a reset. */
  readonly defaultLayout = input.required<BsDashboardLayout>();
  /** The name under which the `adapter` keeps it. */
  readonly dashboardId = input<string>();
  /** Loads and saves it. */
  readonly adapter = input<BsDashboardPersistenceAdapter>();
  readonly columns = input(12, { transform: numberAttribute });
  /** In pixels. `'auto'` makes a place as high as it is wide. */
  readonly rowHeight = input(80, { transform: rowAttribute });
  /** Between the widgets, in pixels. */
  readonly gap = input(16, { transform: numberAttribute });
  /** Where widgets go when there is room: up, to where the line begins, or nowhere. */
  readonly compact = input<BsDashboardCompact>('vertical');
  /** Whether a widget that another one is dropped on goes out of the way, or changes places with it. */
  readonly collision = input<BsDashboardCollision>('push');
  /** Whether each change is saved by itself. Otherwise, the button for done does it, or `save()`. */
  readonly autoSave = input(true, { transform: booleanAttribute });
  /** How long it waits for more changes, in milliseconds. */
  readonly autoSaveDebounceMs = input(400, { transform: numberAttribute });
  /** Whether it goes back to what was saved last when saving fails. */
  readonly rollbackOnError = input(false, { transform: booleanAttribute });
  readonly showToolbar = input(false, { transform: booleanAttribute });

  /** While a widget gets another size, once for each, and at the end. For charts to draw again. */
  readonly widgetResize = output<BsDashboardResize>();
  /** What is to be saved now, for an app without an `adapter`. */
  readonly layoutSaveRequested = output<BsDashboardLayout>();
  /** Loading or saving has failed. */
  readonly saveError = output<unknown>();

  /** @internal */
  readonly labels = injectLabels();
  /** @internal */
  readonly instructionsId = `bs-dashboard-instructions-${++lastId}`;
  protected readonly icons = ICONS;
  private readonly injector = inject(Injector);
  private readonly browser = inject(ɵBsBrowser);
  private readonly dialogs = inject(BsDialogService);
  private readonly drawers = inject(BsDrawerService);
  private readonly hotkeys = inject(BsHotkeysService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly grid = viewChild.required<ElementRef<HTMLElement>>('board');
  private readonly say = ɵinjectStatus();

  private readonly written = contentChildren(BsDashboardWidget);
  private readonly own = viewChildren(BsDashboardWidget);
  private readonly width = signal<number | null>(null);
  /** The widgets that the app has not written itself. In the order of the layout, which stays. */
  protected readonly drawn = computed(() => {
    const written = new Set(this.written().map((widget) => widget.widgetId()));
    const shown = new Set(this.service.gridItems().map(({ id }) => id));
    return this.service
      .layout()
      .items.map(({ id }) => id)
      .filter((id) => shown.has(id) && !written.has(id));
  });

  protected readonly rowSize = computed(() => {
    const row = this.rowHeight();
    // Not that of a dashboard around this one.
    return row === 'auto' ? 'initial' : `${row}px`;
  });
  /** @internal */
  readonly metrics = computed<Metrics>(() => {
    const [gap, row, { columns }] = [this.gap(), this.rowHeight(), this.service.rules()];
    const stepX = ((this.width() ?? 0) + gap) / columns;
    return { gap, stepX, stepY: row === 'auto' ? stepX : row + gap };
  });

  /** @internal */
  readonly drag = signal<Drag | null>(null);
  /** Where the widget would be if it was let go now. */
  protected readonly target = computed(() => {
    const drag = this.drag();
    return drag?.items.find(({ id }) => id === drag.id);
  });
  private stopDrag = () => {};
  private closePicker = () => {};

  constructor() {
    const { service } = this;
    const view: DashboardView = {
      layout: this.layout,
      editable: this.editable,
      defaultLayout: this.defaultLayout,
      dashboardId: this.dashboardId,
      adapter: this.adapter,
      columns: this.columns,
      compact: this.compact,
      collision: this.collision,
      autoSave: this.autoSave,
      autoSaveDebounceMs: this.autoSaveDebounceMs,
      rollbackOnError: this.rollbackOnError,
      width: this.width,
      declared: computed(() =>
        this.written().map((widget) => ({
          id: widget.widgetId(),
          title: widget.title(),
          icon: widget.icon(),
        })),
      ),
      onSave: (layout) => this.layoutSaveRequested.emit(layout),
      onError: (error) => this.saveError.emit(error),
    };
    service.view.set(view);

    // Safari does not focus a button that is clicked, and undo, Escape and the next step start there.
    // It comes before what the button does, which may take the focus elsewhere.
    this.host.addEventListener(
      'click',
      ({ target }) => {
        const button = (target as Element).closest<HTMLElement>('button');
        // What is in a widget belongs to the app.
        if (!button?.closest('.body')) button?.focus({ preventScroll: true });
      },
      true,
    );

    let isFirst = true;
    effect(() => {
      this.adapter();
      this.dashboardId();
      untracked(() => {
        // A layout that is there from the start needs no loading.
        if (!isFirst || !this.layout()) void service.reload();
        isFirst = false;
      });
    });
    effect(() => {
      const layout = this.layout();
      if (layout && !untracked(() => service.has(layout))) untracked(() => service.take(layout));
    });
    // Whatever changes while something is held, it is let go first.
    effect(() => {
      service.gridItems();
      service.isEditing();
      service.isStacked();
      untracked(() => this.stopDrag());
    });
    effect((onCleanup) => {
      if (!service.isEditing()) return;
      const within = this.host;
      const stops = [
        this.hotkeys.register({ keys: 'mod+z', within }, () => this.undo(), null),
        this.hotkeys.register({ keys: 'mod+shift+z', within }, () => this.redo(), null),
      ];
      onCleanup(() => {
        stops.forEach((stop) => stop());
        service.forgetSteps();
      });
    });
    effect(() => {
      if (service.isEditing() || service.isLoading()) return;
      service.items();
      afterNextRender({ write: () => this.sort() }, { injector: this.injector });
    });

    const { window } = this.browser;
    const destroyRef = inject(DestroyRef);
    if (window) destroyRef.onDestroy(ɵlisten(window, ['pagehide'], () => service.flush()));
    afterNextRender(() => {
      const measure = () => {
        // None in a tab that is hidden, which is not a small window.
        if (this.host.clientWidth) this.width.set(this.grid().nativeElement.clientWidth);
      };
      measure();
      // Not in a simulated browser, such as the one of unit tests.
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(measure);
      observer.observe(this.host);
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }

  /** Not with a DestroyRef: by then, nobody hears any more what is to be saved. */
  ngOnDestroy(): void {
    this.stopDrag();
    this.service.flush();
    this.closePicker();
    this.service.view.set(null);
  }

  /**
   * The order of the elements is the one of the Tab key and of screen readers. It only changes while
   * nobody edits: an element that moves loses the focus, and a frame in it loads again.
   */
  private sort(): void {
    const all = [...this.written(), ...this.own()];
    const places = new Map(this.service.items().map(({ id }, i) => [id, i]));
    if (!this.service.isStacked())
      [...this.service.items()]
        .sort((a, b) => a.y - b.y || a.x - b.x)
        .forEach(({ id }, i) => places.set(id, i));
    const placeOf = (widget: BsDashboardWidget) => places.get(widget.widgetId()) ?? Infinity;
    const wanted = all
      .filter((widget) => placeOf(widget) < Infinity)
      .sort((a, b) => placeOf(a) - placeOf(b))
      .map(({ element }) => element);
    const grid = this.grid().nativeElement;
    const now = [...grid.children].filter((child) => wanted.includes(child as HTMLElement));
    if (now.every((child, i) => child === wanted[i])) return;
    for (const element of wanted) grid.append(element);
  }

  /** @internal */
  isRtl(): boolean {
    return !!this.browser.window && getComputedStyle(this.host).direction === 'rtl';
  }

  // ---- The toolbar ----

  /** Asks first. */
  protected async askReset(): Promise<void> {
    const { resetTitle: title, resetMessage: message, reset: confirmText } = this.labels;
    if (await this.dialogs.confirm({ title, message, confirmText, variant: 'danger' }))
      this.service.reset();
  }

  protected toggle(): void {
    if (this.service.isLoading() || this.service.loadFailed()) return;
    if (this.editable() && !this.autoSave() && this.service.hasChanges) void this.service.save();
    this.editable.update((editable) => !editable);
  }

  protected undo(): void {
    this.service.undo();
  }

  protected redo(): void {
    this.service.redo();
  }

  /** Shows what can be added. */
  openPicker(): void {
    const ref = this.drawers.open(Picker, { placement: 'end', injector: this.injector });
    this.closePicker = () => ref.dismiss();
  }

  // ---- What widgets ask for ----

  private itemOf(id: string): BsDashboardWidgetItem {
    return this.service.gridItems().find((item) => item.id === id)!;
  }

  private titleOf(id: string): string {
    return this.service.titleOf(this.service.itemOf(id)!);
  }

  private tellPlace(id: string): void {
    const { x, y } = this.itemOf(id);
    this.say(this.labels.moved(this.titleOf(id), x + 1, y + 1));
  }

  private tellSize(id: string): void {
    const { cols, rows } = this.itemOf(id);
    this.say(this.labels.resized(this.titleOf(id), cols, rows));
    // A chart that asks its element has to find the new size.
    afterNextRender({ read: () => this.emitSize(id) }, { injector: this.injector });
  }

  private emitSize(id: string, items = this.service.gridItems()): void {
    const item = items.find((it) => it.id === id);
    if (!item) return;
    const { stepX, stepY, gap } = this.metrics();
    const [width, height] = [item.cols * stepX - gap, item.rows * stepY - gap];
    this.widgetResize.emit({ item, width, height });
  }

  /** @internal */
  nudge(id: string, dx: number, dy: number): void {
    if (this.service.nudge(id, dx, dy)) this.tellPlace(id);
    else this.say(this.labels.blocked(this.titleOf(id)));
  }

  /** @internal */
  grow(id: string, cols: number, rows: number): void {
    if (this.service.grow(id, cols, rows)) this.tellSize(id);
    else this.say(this.labels.blocked(this.titleOf(id)));
  }

  /** @internal */
  reorder(id: string, by: 1 | -1): void {
    const { service, labels } = this;
    if (!service.reorder(id, by)) return this.say(labels.blocked(this.titleOf(id)));
    const items = service.stackItems();
    const place = items.findIndex((item) => item.id === id) + 1;
    this.say(labels.ordered(this.titleOf(id), place, items.length));
  }

  /** @internal */
  remove(id: string): void {
    const title = this.titleOf(id);
    this.service.removeWidget(id);
    this.say(this.labels.removed(title));
    // The button that had the focus is gone.
    this.grid().nativeElement.focus({ preventScroll: true });
  }

  /** @internal */
  startMove(down: PointerEvent, id: string): void {
    const start = this.service.gridItems();
    const { stepX, stepY } = this.metrics();
    const { columns } = this.service.rules();
    const bottom = Math.max(...start.map((item) => item.y + span(item)));
    this.track(down, id, (item, dx, dy, sign) => {
      const x = clamp(dx, -item.x * stepX, (columns - item.cols - item.x) * stepX);
      // Further down, it would make what scrolls longer and longer.
      const y = clamp(dy, -item.y * stepY, (bottom - item.y) * stepY);
      const [column, row] = [item.x + Math.round(x / stepX), item.y + Math.round(y / stepY)];
      const items = move(start, id, column, row, this.service.rules());
      return { id, dx: x * sign, dy: y, items: items ?? this.drag()?.items ?? start };
    });
  }

  /** @internal */
  startResize(down: PointerEvent, id: string): void {
    const start = this.service.gridItems();
    const { stepX, stepY, gap } = this.metrics();
    const { columns } = this.service.rules();
    this.track(down, id, (item, dx, dy) => {
      const most = (columns - item.x) * stepX - gap;
      const width = clamp(item.cols * stepX - gap + dx, stepX - gap, most);
      const height = Math.max(item.rows * stepY - gap + dy, stepY - gap);
      const [cols, rows] = [width, height].map((size, i) =>
        Math.max(1, Math.round((size + gap) / [stepX, stepY][i])),
      );
      const items = this.service.resized(id, cols, rows) ?? this.drag()?.items ?? start;
      return { id, dx: 0, dy: 0, size: { width, height }, items };
    });
  }

  private track(
    down: PointerEvent,
    id: string,
    place: (item: BsDashboardWidgetItem, dx: number, dy: number, sign: number) => Drag,
  ): void {
    const item = this.itemOf(id);
    if (down.button || !item || item.locked || !this.service.isEditing()) return;
    if (this.service.isStacked()) return;
    const sign = this.isRtl() ? -1 : 1;
    let pointer = down;
    const sizeOf = (drag: Drag | null) => {
      const { cols, rows } = drag?.items.find((it) => it.id === id) ?? item;
      return `${cols} ${rows}`;
    };
    const pull = () => {
      const [dx, dy] = [pointer.clientX - down.clientX, pointer.clientY - down.clientY];
      const before = sizeOf(this.drag());
      const drag = place(item, dx * sign, dy + scroll.by(), sign);
      this.drag.set(drag);
      if (drag.size && sizeOf(drag) !== before) this.emitSize(id, drag.items);
    };
    const scroll = ɵedgeScroll(this.grid().nativeElement, pull);
    this.stopDrag = ɵtrackDrag(down, {
      onMove: (event) => {
        pointer = event;
        pull();
        scroll.follow(event.clientY);
      },
      onEnd: (isDone) => {
        scroll.stop();
        const drag = untracked(this.drag);
        this.drag.set(null);
        if (!drag) return;
        const widgets = [...this.written(), ...this.own()];
        const widget = widgets.find((one) => one.widgetId() === id);
        // Safari gives a button no focus when it is pressed, and undo needs it in here.
        if (isDone) widget?.handle?.focus({ preventScroll: true });
        if (!isDone) this.say(this.labels.cancelled(this.titleOf(id)));
        else if (!this.service.arrange(drag.items)) return;
        else if (drag.size) this.tellSize(id);
        else this.tellPlace(id);
      },
    });
  }
}
