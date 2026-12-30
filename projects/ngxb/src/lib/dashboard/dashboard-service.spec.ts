import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom, NEVER, of, Subject } from 'rxjs';
import { BsHttpDashboardAdapter, BsLocalStorageDashboardAdapter } from './adapters';
import { BsDashboardService, DashboardView } from './dashboard-service';
import type { BsDashboardLayout, BsDashboardPersistenceAdapter } from './model';
import { provideBsDashboardWidgets } from './registry';

@Component({ template: '' })
class Chart {}

const DEFAULTS: BsDashboardLayout = {
  version: 1,
  items: [
    { id: 'a', x: 0, y: 0, cols: 4, rows: 2 },
    { id: 'b', x: 4, y: 0, cols: 4, rows: 2, locked: true },
    { id: 'chart', type: 'chart', x: 0, y: 2, cols: 4, rows: 2 },
  ],
};

/** A server that answers when the test says so. */
class Server implements BsDashboardPersistenceAdapter {
  stored: BsDashboardLayout | null = null;
  readonly saves: BsDashboardLayout[] = [];
  answer: { resolve: () => void; reject: (error: unknown) => void } | null = null;
  isSlow = false;
  isBroken = false;

  async load(): Promise<BsDashboardLayout | null> {
    if (this.isBroken) throw new Error('offline');
    return this.stored;
  }
  save(_: string, layout: BsDashboardLayout): Promise<void> {
    this.saves.push(layout);
    if (this.isSlow)
      return new Promise((resolve, reject) => (this.answer = { resolve: () => resolve(), reject }));
    return this.isBroken ? Promise.reject(new Error('offline')) : Promise.resolve();
  }
}

function open(adapter?: BsDashboardPersistenceAdapter, more: Partial<DashboardView> = {}) {
  TestBed.configureTestingModule({
    providers: [
      BsDashboardService,
      provideBsDashboardWidgets({
        chart: { component: Chart, title: 'Chart', minCols: 3, config: { period: 'week' } },
        note: { component: Chart, title: 'Note', multiple: true, cols: 2, rows: 1 },
        plain: Chart,
      }),
    ],
  });
  const service = TestBed.inject(BsDashboardService);
  const onSave = vi.fn<(layout: BsDashboardLayout) => void>();
  const onError = vi.fn();
  const view: DashboardView = {
    layout: signal<BsDashboardLayout | undefined>(undefined),
    editable: signal(true),
    defaultLayout: signal(DEFAULTS),
    dashboardId: signal(adapter && 'home'),
    adapter: signal(adapter),
    columns: signal(12),
    compact: signal('vertical'),
    collision: signal('push'),
    autoSave: signal(true),
    autoSaveDebounceMs: signal(400),
    rollbackOnError: signal(false),
    declared: signal([{ id: 'a', title: 'Alpha' }, { id: 'b' }]),
    width: signal(1200),
    onSave,
    onError,
    ...more,
  };
  service.view.set(view);
  return { service, view, onSave, onError };
}

const xOf = (layout: BsDashboardLayout, id: string) => layout.items.find((it) => it.id === id)?.x;

describe('BsDashboardService', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('saves several changes at once, and tells how it goes', async () => {
    const server = new Server();
    const { service, view } = open(server);
    await service.reload();
    expect(service.moveWidget('a', 8, 0)).toBe(true);
    // No further than the last column.
    expect(service.moveWidget('a', 9, 0)).toBe(false);
    expect(service.resizeWidget('a', 4, 1)).toBe(true);
    expect(view.layout()).toBe(service.layout());
    await vi.advanceTimersByTimeAsync(399);
    expect(server.saves).toEqual([]);
    server.isSlow = true;
    await vi.advanceTimersByTimeAsync(1);
    expect(server.saves.length).toBe(1);
    expect(xOf(server.saves[0], 'a')).toBe(8);
    expect(server.saves[0].updatedAt).toMatch(/^\d{4}-\d\d-\d\dT.*Z$/);
    expect(service.saveState()).toBe('saving');
    server.answer!.resolve();
    await vi.advanceTimersByTimeAsync(0);
    expect(service.saveState()).toBe('saved');
    await vi.advanceTimersByTimeAsync(2000);
    expect(service.saveState()).toBe('idle');
  });

  it('never has two saves on their way, and only sends the last of the others', async () => {
    const server = new Server();
    server.isSlow = true;
    const { service } = open(server);
    await service.reload();
    service.moveWidget('a', 8, 0);
    void service.save();
    for (const x of [1, 2, 3]) {
      service.moveWidget('chart', x, 5);
      await vi.advanceTimersByTimeAsync(400);
    }
    expect(server.saves.length).toBe(1);
    server.answer!.resolve();
    await vi.advanceTimersByTimeAsync(0);
    expect(service.saveState()).toBe('saving');
    expect(server.saves.map((layout) => xOf(layout, 'chart'))).toEqual([0, 3]);
    server.answer!.resolve();
    await vi.advanceTimersByTimeAsync(0);
    expect(service.saveState()).toBe('saved');
    expect(server.saves.length).toBe(2);
  });

  it('keeps a change that could not be saved, and tries again', async () => {
    const server = new Server();
    const { service, onError } = open(server);
    await service.reload();
    server.isBroken = true;
    service.moveWidget('a', 8, 0);
    await vi.advanceTimersByTimeAsync(400);
    expect(service.saveState()).toBe('error');
    expect(onError).toHaveBeenCalledOnce();
    expect(xOf(service.layout(), 'a')).toBe(8);
    server.isBroken = false;
    await service.retrySave();
    expect(service.saveState()).toBe('saved');
    expect(xOf(server.saves.at(-1)!, 'a')).toBe(8);
  });

  it('can go back to what was saved last', async () => {
    const server = new Server();
    const { service, view } = open(server, { rollbackOnError: signal(true) });
    await service.reload();
    service.moveWidget('a', 8, 0);
    await vi.advanceTimersByTimeAsync(400);
    server.isBroken = true;
    service.moveWidget('a', 0, 0);
    await vi.advanceTimersByTimeAsync(400);
    expect(service.saveState()).toBe('error');
    expect(xOf(service.layout(), 'a')).toBe(8);
    expect(view.layout()).toBe(service.layout());
    expect(service.canUndo()).toBe(false);
  });

  it('goes back to what was sent, and not to what came after it', async () => {
    const server = new Server();
    server.isSlow = true;
    const { service } = open(server, { rollbackOnError: signal(true) });
    await service.reload();
    const x = () => xOf(service.layout(), 'chart');
    service.moveWidget('chart', 1, 2);
    void service.save();
    service.moveWidget('chart', 2, 2);
    void service.save();
    // Not sent yet when the second one begins.
    service.moveWidget('chart', 3, 2);
    server.answer!.resolve();
    await vi.advanceTimersByTimeAsync(0);
    server.answer!.resolve();
    await vi.advanceTimersByTimeAsync(0);
    server.isSlow = false;
    server.isBroken = true;
    await vi.advanceTimersByTimeAsync(400);
    expect(server.saves.map((layout) => xOf(layout, 'chart'))).toEqual([1, 2, 3]);
    expect(service.saveState()).toBe('error');
    expect(x()).toBe(2);
  });

  it('saves nothing over a layout that could not be loaded', async () => {
    const server = new Server();
    server.isBroken = true;
    const { service, onError } = open(server);
    await service.reload();
    expect(service.loadFailed()).toBe(true);
    expect(service.isEditing()).toBe(false);
    expect(onError).toHaveBeenCalledOnce();
    service.moveWidget('a', 8, 0);
    service.reset();
    await service.save();
    await vi.advanceTimersByTimeAsync(1000);
    expect(server.saves).toEqual([]);
    server.isBroken = false;
    server.stored = { version: 1, items: [{ id: 'a', x: 8, y: 0, cols: 4, rows: 2 }] };
    await service.reload();
    expect(service.loadFailed()).toBe(false);
    expect(xOf(service.layout(), 'a')).toBe(8);
    // What is new since then, is there, too.
    expect(service.layout().items.map(({ id }) => id)).toEqual(['a', 'b', 'chart']);
  });

  it('saves a change under the name that it belongs to', async () => {
    const saves: string[] = [];
    const adapter: BsDashboardPersistenceAdapter = {
      load: () => of(null),
      save: (id, layout) => {
        saves.push(`${id} ${xOf(layout, 'a')}`);
        return NEVER;
      },
    };
    const id = signal('one');
    const { service, view } = open(adapter, { dashboardId: id });
    await service.reload();
    service.moveWidget('a', 8, 0);
    id.set('two');
    await service.reload();
    expect(saves).toEqual(['one 8']);
    expect(xOf(service.layout(), 'a')).toBe(0);
    expect(view.layout()).toBeUndefined();
    expect(service.saveState()).toBe('idle');
  });

  it('ignores a layout that comes too late', async () => {
    const first = new Subject<BsDashboardLayout | null>();
    const id = signal('one');
    const { service } = open(
      { load: (name) => (name === 'one' ? first : of(null)), save: () => of(undefined) },
      { dashboardId: id },
    );
    const loading = service.reload();
    expect(service.isLoading()).toBe(true);
    id.set('two');
    await service.reload();
    first.next({ version: 1, items: [{ id: 'a', x: 5, y: 0, cols: 1, rows: 1 }] });
    first.complete();
    await loading;
    expect(xOf(service.layout(), 'a')).toBe(0);
    expect(service.isLoading()).toBe(false);
  });

  it('only asks the app to save when there is no adapter', async () => {
    const { service, onSave } = open();
    service.moveWidget('a', 8, 0);
    await vi.advanceTimersByTimeAsync(400);
    expect(onSave).toHaveBeenCalledOnce();
    expect(xOf(onSave.mock.calls[0][0], 'a')).toBe(8);
    expect(service.saveState()).toBe('idle');
  });

  it('knows whether something still has to be saved', async () => {
    const server = new Server();
    const { service } = open(server, { autoSave: signal(false) });
    await service.reload();
    expect(service.hasChanges).toBe(false);
    service.moveWidget('chart', 2, 2);
    expect(service.hasChanges).toBe(true);
    server.isBroken = true;
    await service.save();
    expect(service.hasChanges).toBe(true);
    server.isBroken = false;
    await service.save();
    expect(service.hasChanges).toBe(false);
  });

  it('waits for save() without autoSave', async () => {
    const server = new Server();
    const { service } = open(server, { autoSave: signal(false) });
    await service.reload();
    service.moveWidget('a', 8, 0);
    await vi.advanceTimersByTimeAsync(5000);
    service.flush();
    expect(server.saves).toEqual([]);
    await service.save();
    expect(server.saves.length).toBe(1);
  });

  it('goes back and forth, with several steps of a key as one', () => {
    const { service, view } = open();
    const x = () => xOf(service.layout(), 'chart');
    for (let i = 0; i < 3; i++) service.nudge('chart', 1, 0);
    service.resizeWidget('chart', 5, 2);
    expect(x()).toBe(3);
    service.undo();
    service.undo();
    expect(x()).toBe(0);
    expect(service.canUndo()).toBe(false);
    service.redo();
    expect(x()).toBe(3);
    service.moveWidget('chart', 0, 2);
    expect(service.canRedo()).toBe(false);
    view.editable.set(false);
    expect(service.canUndo()).toBe(false);
  });

  it('remembers twenty steps', () => {
    const { service } = open();
    for (let i = 1; i <= 25; i++) service.moveWidget('chart', i % 9, 2);
    let steps = 0;
    while (service.canUndo()) {
      service.undo();
      steps++;
    }
    expect(steps).toBe(20);
  });

  it('takes a layout from the app without saving it', async () => {
    const { service, onSave, view } = open();
    service.moveWidget('a', 8, 0);
    await vi.advanceTimersByTimeAsync(400);
    onSave.mockClear();
    service.setLayout({ version: 1, items: [{ id: 'a', x: 99, y: 0, cols: 2, rows: 1 }] });
    await vi.advanceTimersByTimeAsync(1000);
    expect(onSave).not.toHaveBeenCalled();
    expect(service.canUndo()).toBe(false);
    expect(service.items()).toMatchObject([{ id: 'a', x: 10 }]);
    expect(view.layout()).toBe(service.layout());
  });

  it('adds, hides, brings back and deletes widgets', () => {
    const { service } = open();
    const shown = () => service.items().map(({ id }) => id);
    const offered = () => service.catalog().map(({ id, type }) => id ?? type);
    expect(offered()).toEqual(['note']);
    // Can only be there once, or is not known.
    expect(service.addWidget('chart')).toBeNull();
    expect(service.addWidget('nothing')).toBeNull();
    expect(service.addWidget('note', { text: 'Hi' })).toBe('note');
    expect(service.addWidget('note')).toBe('note-2');
    expect(service.itemOf('note')).toMatchObject({ x: 8, y: 0, cols: 2, rows: 1 });
    expect(service.itemOf('note')!.config).toEqual({ text: 'Hi' });
    expect(service.itemOf('note-2')).toMatchObject({ x: 10, y: 0 });

    service.removeWidget('note');
    expect(service.itemOf('note')).toBeUndefined();
    service.removeWidget('b');
    expect(shown()).toContain('b');
    service.removeWidget('chart');
    service.removeWidget('a');
    expect(shown()).toEqual(['b', 'note-2']);
    // Hidden, so that it is not taken for a new one.
    expect(service.itemOf('chart')).toMatchObject({ hidden: true, x: 0, y: 2 });
    expect(service.catalog()).toEqual([
      { id: 'a', title: 'Alpha', icon: undefined },
      { id: 'chart', title: 'Chart', icon: undefined },
      { type: 'note', title: 'Note', icon: undefined },
    ]);
    service.showWidget('chart');
    expect(service.items().find(({ id }) => id === 'chart')).toMatchObject({ x: 0, y: 0 });
  });

  it('keeps what it does not know, and does not show it', () => {
    const { service } = open();
    const gone = { id: 'old', type: 'gone', x: 0, y: 0, cols: 4, rows: 2, config: { k: 1 } };
    service.setLayout({ version: 1, items: [gone, ...DEFAULTS.items] });
    expect(service.items().map(({ id }) => id)).toEqual(['a', 'b', 'chart']);
    service.moveWidget('a', 8, 0);
    expect(service.itemOf('old')).toEqual(gone);
  });

  it('makes room when a widget opens again, and leaves no trace', () => {
    const { service } = open();
    const before = service.items();
    service.setCollapsed('a', true);
    expect(service.items().find(({ id }) => id === 'chart')).toMatchObject({ y: 1 });
    service.setCollapsed('b', true);
    expect(service.itemOf('b')!.collapsed).toBeUndefined();
    service.setCollapsed('a', false);
    expect(service.items().map(({ x, y }) => [x, y])).toEqual(before.map(({ x, y }) => [x, y]));
  });

  it('does not make a widget smaller than its kind can be', () => {
    const { service } = open();
    service.resizeWidget('chart', 1, 1);
    expect(service.itemOf('chart')).toMatchObject({ cols: 3, rows: 1 });
  });

  it('changes the settings of a widget as one step, also of its name', () => {
    const { service } = open();
    service.updateConfig('chart', { period: 'year' });
    service.updateConfig('chart', { title: 'Sales' });
    expect(service.itemOf('chart')!.config).toEqual({ period: 'year', title: 'Sales' });
    expect(service.titleOf(service.itemOf('chart')!)).toBe('Sales');
    service.undo();
    expect(service.itemOf('chart')!.config).toBeUndefined();
    expect(service.canUndo()).toBe(false);
  });

  it('resets with the adapter, and can undo that', async () => {
    const reset = vi.fn(async () => {});
    const server = Object.assign(new Server(), { reset });
    const { service } = open(server);
    await service.reload();
    service.moveWidget('a', 8, 0);
    service.reset();
    expect(service.layout()).toBe(DEFAULTS);
    await vi.advanceTimersByTimeAsync(400);
    expect(reset).toHaveBeenCalledExactlyOnceWith('home');
    expect(server.saves).toEqual([]);
    service.undo();
    await vi.advanceTimersByTimeAsync(400);
    expect(xOf(server.saves[0], 'a')).toBe(8);
  });

  it('orders the widgets of a small window by themselves', () => {
    const { service, view } = open(undefined, { width: signal(400) });
    const order = () => service.items().map(({ id }) => id);
    expect(service.isStacked()).toBe(true);
    expect(order()).toEqual(['a', 'b', 'chart']);
    // It goes past one that is locked.
    expect(service.reorder('chart', -1)).toBe(true);
    expect(order()).toEqual(['chart', 'b', 'a']);
    expect(service.reorder('chart', -1)).toBe(false);
    expect(service.reorder('b', 1)).toBe(false);
    expect(service.layout().items).toEqual(DEFAULTS.items);
    expect(Object.keys(service.layout().breakpoints!)).toEqual(['xs']);
    (view.width as ReturnType<typeof signal<number | null>>).set(1200);
    expect(order()).toEqual(['a', 'b', 'chart']);
  });
});

describe('where layouts are kept', () => {
  it('is the browser', async () => {
    const adapter = TestBed.inject(BsLocalStorageDashboardAdapter);
    expect(await adapter.load('home')).toBeNull();
    await adapter.save('home', DEFAULTS);
    expect(await adapter.load('home')).toEqual(DEFAULTS);
    await adapter.reset('home');
    expect(await adapter.load('home')).toBeNull();
  });

  it('is a server', async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    const http = TestBed.inject(HttpTestingController);
    const adapter = TestBed.runInInjectionContext(
      () => new BsHttpDashboardAdapter({ loadUrl: '/api/boards/:id', headers: { 'X-App': 'x' } }),
    );
    const loaded = firstValueFrom(adapter.load('my board'));
    const request = http.expectOne('/api/boards/my%20board');
    expect(request.request.headers.get('X-App')).toBe('x');
    request.flush('', { status: 404, statusText: 'Not found' });
    expect(await loaded).toBeNull();

    const failed = firstValueFrom(adapter.load('b'));
    http.expectOne('/api/boards/b').flush('', { status: 500, statusText: 'No' });
    await expect(failed).rejects.toMatchObject({ status: 500 });

    const saved = firstValueFrom(adapter.save('b', DEFAULTS));
    const put = http.expectOne({ method: 'PUT', url: '/api/boards/b' });
    expect(put.request.body).toEqual(DEFAULTS);
    expect(put.request.keepalive).toBe(true);
    put.flush(null);
    await saved;
  });
});
