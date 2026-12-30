import { computed, inject, Service, Signal, signal, WritableSignal } from '@angular/core';
import { ɵBsBrowser } from '@whiteink/ngxb';
import { isObservable, lastValueFrom, Observable } from 'rxjs';
import {
  breakpointOf,
  firstFit,
  isStacked,
  Limits,
  merge,
  move,
  readTier,
  resize,
  Rules,
  sanitize,
  stack,
  step,
  tidy,
  tierOf,
  writeTier,
} from './layout';
import type {
  BsDashboardCatalogEntry,
  BsDashboardCollision,
  BsDashboardCompact,
  BsDashboardLayout,
  BsDashboardPersistenceAdapter,
  BsDashboardSaveState,
  BsDashboardWidgetItem,
} from './model';
import { injectWidgets } from './registry';

type Item = BsDashboardWidgetItem;

/** A widget that the app has written into the dashboard itself. */
export interface Declared {
  id: string;
  title?: string;
  icon?: string;
}

/** What the service needs of the `<bs-dashboard>` that it belongs to. */
export interface DashboardView {
  layout: WritableSignal<BsDashboardLayout | undefined>;
  editable: WritableSignal<boolean>;
  defaultLayout: Signal<BsDashboardLayout>;
  dashboardId: Signal<string | undefined>;
  adapter: Signal<BsDashboardPersistenceAdapter | undefined>;
  columns: Signal<number>;
  compact: Signal<BsDashboardCompact>;
  collision: Signal<BsDashboardCollision>;
  autoSave: Signal<boolean>;
  autoSaveDebounceMs: Signal<number>;
  rollbackOnError: Signal<boolean>;
  declared: Signal<readonly Declared[]>;
  /** In pixels, once it is known. */
  width: Signal<number | null>;
  onSave: (layout: BsDashboardLayout) => void;
  onError: (error: unknown) => void;
}

/** One save. The dashboard can show another layout before it is done. */
interface Job {
  layout: BsDashboardLayout;
  /** The layout that was shown when it was asked for. */
  source: BsDashboardLayout;
  adapter?: BsDashboardPersistenceAdapter;
  id?: string;
  isReset: boolean;
  run: number;
}

const EMPTY: BsDashboardLayout = { version: 0, items: [] };
const STEPS = 20;
/** How long `saved` is shown, in milliseconds. */
const SAVED = 2000;

const settled = <T>(result: Promise<T> | Observable<T>): Promise<T | null> =>
  isObservable(result) ? lastValueFrom(result, { defaultValue: null }) : result;

/**
 * The state of one dashboard, and everything that can be done to it. Each `<bs-dashboard>` has its
 * own. To reach it from code, put it into the `providers` of the component around the dashboard.
 */
@Service({ autoProvided: false })
export class BsDashboardService {
  /** @internal */
  readonly view = signal<DashboardView | null>(null);
  /** @internal */
  readonly widgets = injectWidgets();
  private readonly browser = inject(ɵBsBrowser);
  /** `null` as long as the default counts. */
  private readonly state = signal<BsDashboardLayout | null>(null);
  readonly layout: Signal<BsDashboardLayout> = computed(
    () => this.state() ?? this.view()?.defaultLayout() ?? EMPTY,
  );

  private readonly loading = signal(false);
  readonly isLoading = this.loading.asReadonly();
  private readonly failed = signal(false);
  /** The saved layout could not be loaded. Until it is, nothing can be changed or saved. */
  readonly loadFailed = this.failed.asReadonly();
  private readonly saving = signal<BsDashboardSaveState>('idle');
  readonly saveState = this.saving.asReadonly();
  /** Whether people can change it now. */
  readonly isEditing = computed(
    () => !!this.view()?.editable() && !this.loading() && !this.failed(),
  );

  // ---- What is shown ----

  /** @internal */
  readonly rules = computed<Rules>(() => {
    const view = this.view();
    return {
      columns: Math.max(1, view?.columns() ?? 12),
      compact: view?.compact() ?? 'vertical',
      collision: view?.collision() ?? 'push',
    };
  });
  private readonly breakpoint = computed(() => {
    const width = this.view()?.width() ?? null;
    return width === null ? 'md' : breakpointOf(width);
  });
  /** One widget above the other, as there is no room for a grid. */
  readonly isStacked = computed(() => isStacked(this.breakpoint()));
  private readonly gridSize = computed(() => (this.isStacked() ? 'md' : this.breakpoint()));
  private readonly stackSize = computed(() => (this.isStacked() ? this.breakpoint() : 'xs'));
  private readonly declared = computed(
    () =>
      new Map(
        this.view()
          ?.declared()
          .map((one) => [one.id, one]),
      ),
  );
  /** Nothing else has a place. What the app does not know, now or any more, is only kept. */
  private isShown({ id, type, hidden }: Item): boolean {
    return !hidden && (this.declared().has(id) || this.widgets.has(type ?? ''));
  }
  /** At their places in the grid, whether it is shown or not. @internal */
  readonly gridItems = computed<readonly Item[]>(() => {
    const all = readTier(this.layout(), this.gridSize(), this.rules().columns);
    return tidy(
      all.filter((item) => this.isShown(item)),
      this.rules(),
    );
  });
  /** In the order of a narrow window. @internal */
  readonly stackItems = computed<readonly Item[]>(() => {
    if (!tierOf(this.layout(), this.stackSize())) return stack(this.gridItems());
    const all = readTier(this.layout(), this.stackSize(), this.rules().columns);
    return stack(all.filter((item) => this.isShown(item)));
  });
  /** The widgets that are shown now, with their places. */
  readonly items = computed(() => (this.isStacked() ? this.stackItems() : this.gridItems()));

  /** What people can add, or bring back. */
  readonly catalog = computed<readonly BsDashboardCatalogEntry[]>(() => {
    const { items } = this.layout();
    const entries: BsDashboardCatalogEntry[] = items
      .filter((item) => item.hidden && this.isShown({ ...item, hidden: false }))
      .map((item) => ({ id: item.id, title: this.titleOf(item), icon: this.iconOf(item) }));
    for (const [type, { title, icon, multiple }] of this.widgets)
      if (title && (multiple || !items.some((item) => item.type === type)))
        entries.push({ type, title, icon });
    return entries;
  });

  /** @internal */
  nameOf({ id, type, config }: Item): string | undefined {
    const own = config?.['title'];
    if (typeof own === 'string' && own.trim()) return own;
    return this.declared().get(id)?.title ?? this.widgets.get(type ?? '')?.title;
  }

  /** @internal */
  titleOf(item: Item): string {
    return this.nameOf(item) ?? item.id;
  }

  /** @internal */
  iconOf({ id, type }: Item): string | undefined {
    return this.declared().get(id)?.icon ?? this.widgets.get(type ?? '')?.icon;
  }

  private limitsOf(item: Item): Limits {
    const { minCols, maxCols, minRows, maxRows } = this.widgets.get(item.type ?? '') ?? {};
    return { minCols, maxCols, minRows, maxRows, ...item };
  }

  // ---- Changes ----

  private readonly past = signal<readonly BsDashboardLayout[]>([]);
  private readonly future = signal<readonly BsDashboardLayout[]>([]);
  readonly canUndo = computed(() => this.isEditing() && this.past().length > 0);
  readonly canRedo = computed(() => this.isEditing() && this.future().length > 0);
  /** Several of the same in a row are one step. */
  private lastStep = '';

  /** @internal */
  forgetSteps(): void {
    this.past.set([]);
    this.future.set([]);
    this.lastStep = '';
  }

  /** What comes next is another step, even if it is of the same kind. @internal */
  endStep(): void {
    this.lastStep = '';
  }

  private show(layout: BsDashboardLayout): void {
    this.state.set(layout);
    this.view()?.layout.set(layout);
  }

  private commit(layout: BsDashboardLayout, name = ''): void {
    if (this.loading() || this.failed()) return;
    const before = this.layout();
    this.kept ??= before;
    if (this.isEditing()) {
      if (!name || name !== this.lastStep)
        this.past.update((past) => [...past.slice(1 - STEPS), before]);
      this.future.set([]);
      this.lastStep = name;
    }
    this.isReset = false;
    this.show(layout);
    this.schedule();
  }

  private commitItems(change: (items: Item[]) => Item[], name?: string): void {
    const layout = this.layout();
    this.commit({ ...layout, items: change([...layout.items]) }, name);
  }

  private change(id: string, change: Partial<Item>, name?: string): void {
    this.commitItems(
      (items) => items.map((item) => (item.id === id ? { ...item, ...change } : item)),
      name,
    );
  }

  /** @internal */
  itemOf(id: string): Item | undefined {
    return this.layout().items.find((item) => item.id === id);
  }

  /** Takes over new places in the grid. Whether anything is somewhere else. @internal */
  arrange(items: readonly Item[] | null, name?: string): boolean {
    const old = this.gridItems();
    const isSame = (item: Item, i: number) =>
      (['x', 'y', 'cols', 'rows'] as const).every((key) => item[key] === old[i][key]);
    if (!items || items.every(isSame)) return false;
    this.commit(writeTier(this.layout(), this.gridSize(), items), name);
    return true;
  }

  /** A layout from the app. It is not saved, and cannot be undone. @internal */
  take(layout: BsDashboardLayout): void {
    this.forgetSteps();
    this.kept = undefined;
    this.state.set(this.read(layout));
  }

  private read(raw: unknown): BsDashboardLayout | null {
    const usual = ({ type }: Item) => this.widgets.get(type ?? '') ?? {};
    return sanitize(raw, usual, this.rules().columns);
  }

  /** Whether it is this one that is shown. @internal */
  has(layout: BsDashboardLayout): boolean {
    return this.state() === layout;
  }

  setEditable(editable: boolean): void {
    this.view()?.editable.set(editable);
  }

  /** Shows another layout. It is not saved, and cannot be undone. */
  setLayout(layout: BsDashboardLayout): void {
    this.take(layout);
    this.view()?.layout.set(this.layout());
  }

  /** Puts a widget at a place of the grid. `false` when it cannot go there. */
  moveWidget(id: string, x: number, y: number): boolean {
    return this.arrange(move(this.gridItems(), id, x, y, this.rules()));
  }

  /** `false` when it cannot be that large, or already is. */
  resizeWidget(id: string, cols: number, rows: number): boolean {
    return this.arrange(this.resized(id, cols, rows));
  }

  /** @internal */
  resized(id: string, cols: number, rows: number): Item[] | null {
    const item = this.gridItems().find((it) => it.id === id);
    return item
      ? resize(this.gridItems(), id, cols, rows, this.limitsOf(item), this.rules())
      : null;
  }

  /** One step in a direction, for the keyboard. @internal */
  nudge(id: string, dx: number, dy: number): boolean {
    return this.arrange(step(this.gridItems(), id, dx, dy, this.rules()), `move ${id}`);
  }

  /** @internal */
  grow(id: string, cols: number, rows: number): boolean {
    const item = this.gridItems().find((it) => it.id === id);
    if (!item) return false;
    return this.arrange(this.resized(id, item.cols + cols, item.rows + rows), `resize ${id}`);
  }

  /** Moves a widget up or down where one is above the other. Other widths stay as they are. @internal */
  reorder(id: string, by: 1 | -1): boolean {
    const items = [...this.stackItems()];
    const from = items.findIndex((item) => item.id === id);
    let to = from + by;
    while (items[to]?.locked) to += by;
    if (from < 0 || items[from].locked || !items[to]) return false;
    [items[from], items[to]] = [items[to], items[from]];
    const placed = items.map((item, y) => ({ ...item, x: 0, y }));
    this.commit(writeTier(this.layout(), this.stackSize(), placed), `order ${id}`);
    return true;
  }

  /**
   * Adds a widget of a kind in the first free place, and gives its id. `null` when the kind is not
   * known, or is there already and can only be there once.
   */
  addWidget(type: string, config?: Record<string, unknown>): string | null {
    const def = this.widgets.get(type);
    const { items } = this.layout();
    const same = items.find((item) => item.type === type);
    if (!def || (same && !def.multiple)) return null;
    let id = type;
    for (let n = 2; items.some((item) => item.id === id); n++) id = `${type}-${n}`;
    const { columns } = this.rules();
    const size = { cols: Math.min(def.cols ?? 4, columns), rows: def.rows ?? 2 };
    const place = firstFit(this.gridItems(), size.cols, size.rows, columns);
    const all = { ...def.config, ...config };
    const item: Item = { id, type, ...place, ...size };
    if (Object.keys(all).length) item.config = all;
    this.commitItems((old) => [...old, item]);
    return id;
  }

  /** Brings back a widget that was hidden, to where it was. */
  showWidget(id: string): void {
    if (this.itemOf(id)?.hidden) this.change(id, { hidden: false });
  }

  /** One of the default layout is only hidden, so that it is not taken for a new one later. */
  removeWidget(id: string): void {
    const item = this.itemOf(id);
    if (!item || item.locked || item.hidden) return;
    const isDefault = this.view()
      ?.defaultLayout()
      .items.some((it) => it.id === id);
    if (isDefault || this.declared().has(id)) this.change(id, { hidden: true });
    else this.commitItems((items) => items.filter((it) => it.id !== id));
  }

  /** The others come closer, and make room again when it opens. */
  setCollapsed(id: string, collapsed: boolean): void {
    const item = this.itemOf(id);
    if (item && !item.locked && !!item.collapsed !== collapsed) this.change(id, { collapsed });
  }

  /** Changes some of the settings of a widget, also while nothing can be moved. */
  updateConfig(id: string, change: Record<string, unknown>): void {
    const item = this.itemOf(id);
    if (item) this.change(id, { config: { ...item.config, ...change } }, `config ${id}`);
  }

  undo(): void {
    this.travel(this.past, this.future);
  }

  redo(): void {
    this.travel(this.future, this.past);
  }

  private travel(
    from: WritableSignal<readonly BsDashboardLayout[]>,
    to: WritableSignal<readonly BsDashboardLayout[]>,
  ): void {
    const layout = from().at(-1);
    if (!layout || !this.isEditing()) return;
    to.update((steps) => [...steps, this.layout()]);
    from.update((steps) => steps.slice(0, -1));
    this.lastStep = '';
    this.isReset = false;
    this.show(layout);
    this.schedule();
  }

  /** Goes back to the default layout, at once and without a question. It can be undone. */
  reset(): void {
    const layout = this.view()?.defaultLayout();
    if (!layout || this.loading() || this.failed()) return;
    this.commit(layout);
    this.isReset = true;
  }

  // ---- Loading and saving ----

  /** What the server has, as far as we know. */
  private kept?: BsDashboardLayout;
  private isReset = false;
  /** Whether anything has changed since it was loaded or saved. @internal */
  hasChanges = false;
  /** Goes up with each loading. What began before it does not count any more. */
  private run = 0;
  private timer?: ReturnType<typeof setTimeout>;
  private savedTimer?: ReturnType<typeof setTimeout>;
  /** What is waiting to be saved belongs to these. */
  private target: Pick<Job, 'adapter' | 'id'> = {};
  private next: Job | null = null;
  private working: Promise<void> | null = null;

  /** Loads the saved layout, or tries it again. */
  async reload(): Promise<void> {
    const [adapter, id] = [this.view()?.adapter(), this.view()?.dashboardId()];
    this.flush();
    const run = ++this.run;
    clearTimeout(this.savedTimer);
    this.saving.set('idle');
    this.failed.set(false);
    this.forgetSteps();
    this.kept = undefined;
    this.target = {};
    this.hasChanges = false;
    this.isReset = false;
    this.state.set(null);
    this.view()?.layout.set(undefined);
    this.loading.set(!!adapter && id !== undefined);
    // A server draws the places only.
    if (!adapter || id === undefined || !this.browser.window) return;
    try {
      const saved = this.read(await settled(adapter.load(id)));
      if (run !== this.run) return;
      const view = this.view();
      if (saved && view) this.show(merge(saved, view.defaultLayout(), this.rules().columns));
    } catch (error) {
      if (run !== this.run) return;
      this.failed.set(true);
      this.view()?.onError(error);
    }
    this.loading.set(false);
  }

  private schedule(): void {
    this.hasChanges = true;
    const view = this.view();
    this.target = { adapter: view?.adapter(), id: view?.dashboardId() };
    if (!view?.autoSave()) return;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => void this.save(), view.autoSaveDebounceMs());
  }

  /** Saves what is still waiting, such as when people leave. @internal */
  flush(): void {
    if (this.timer !== undefined) void this.save();
  }

  /** Saves now. Of several during one that takes long, only the last one is sent. */
  save(): Promise<void> {
    clearTimeout(this.timer);
    this.timer = undefined;
    const view = this.view();
    if (!view || this.loading() || this.failed()) return Promise.resolve();
    const { adapter = view.adapter(), id = view.dashboardId() } = this.target;
    this.hasChanges = false;
    const source = this.layout();
    const layout = { ...source, updatedAt: new Date().toISOString() };
    this.next = { adapter, id, layout, source, isReset: this.isReset, run: this.run };
    view.onSave(layout);
    this.working ??= this.work().finally(() => (this.working = null));
    return this.working;
  }

  /** The same as `save()`, for after an error. */
  retrySave(): Promise<void> {
    return this.save();
  }

  private async work(): Promise<void> {
    while (this.next) {
      const { adapter, id, layout, source, isReset, run }: Job = this.next;
      this.next = null;
      // Whether it works out is only known to the app then.
      if (!adapter || id === undefined) continue;
      clearTimeout(this.savedTimer);
      this.saving.set('saving');
      let error: unknown;
      let isDone = false;
      try {
        if (isReset && adapter.reset) await settled(adapter.reset(id));
        else await settled(adapter.save(id, layout));
        isDone = true;
      } catch (reason) {
        error = reason;
      }
      if (run !== this.run) continue;
      if (isDone) this.kept = source;
      // A newer one is on its way, and tells how it went.
      if (this.next || (!isDone && this.timer !== undefined)) continue;
      this.saving.set(isDone ? 'saved' : 'error');
      if (isDone) {
        this.savedTimer = setTimeout(() => this.saving.set('idle'), SAVED);
        continue;
      }
      this.hasChanges = true;
      this.view()?.onError(error);
      if (!this.view()?.rollbackOnError() || !this.kept) continue;
      clearTimeout(this.timer);
      this.timer = undefined;
      this.hasChanges = false;
      this.forgetSteps();
      this.show(this.kept);
    }
  }
}
