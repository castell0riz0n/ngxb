import { makeStateKey, PLATFORM_ID, TransferState, Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideBsConfig } from '@whiteink/ngxb';
import { toCsv } from './download';
import {
  BsBreakpointService,
  BsBroadcastService,
  BsClipboardService,
  BsDownloadService,
  BsEventBusService,
  BsFullscreenService,
  BsHotkeysService,
  BsIdleService,
  BsLogEntry,
  BsLoggerService,
  BsNetworkService,
  BsNumberFormatService,
  BsPageVisibilityService,
  BsPrintService,
  BsScrollService,
  BsStorageService,
  BsThemeService,
  BsTitleMetaService,
} from './public-api';

declare module './event-bus' {
  interface BsEventMap {
    'cart.added': { id: string };
    'cart.cleared': void;
  }
}

describe('on a server', () => {
  const listened = vi.fn();
  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    vi.spyOn(window, 'addEventListener').mockImplementation(listened);
    vi.spyOn(document, 'addEventListener').mockImplementation(listened);
  });
  afterEach(() => vi.restoreAllMocks());

  it('every service is quiet, and gives values to draw with', async () => {
    const get = <T>(type: Type<T>) => TestBed.inject(type);
    const size = get(BsBreakpointService);
    expect([size.currentBreakpoint(), size.isMobile(), size.matches('(width > 1px)')()]).toEqual([
      'xs',
      true,
      false,
    ]);
    expect(size.scrollPosition()).toEqual({ x: 0, y: 0 });
    expect(get(BsNetworkService).isOnline()).toBe(true);
    expect(get(BsPageVisibilityService).isVisible()).toBe(true);
    expect(get(BsFullscreenService).isSupported()).toBe(false);
    expect(await get(BsClipboardService).writeText('x')).toEqual({ ok: false });
    get(BsStorageService).set('a', 1);
    expect(get(BsStorageService).get('a')).toBe(1);
    expect(localStorage.length).toBe(0);
    get(BsIdleService).start();
    expect(get(BsIdleService).isRunning()).toBe(false);
    get(BsScrollService).lock();
    get(BsScrollService).scrollToTop();
    get(BsDownloadService).downloadText('x', 'x.txt');
    await get(BsPrintService).print('x');
    get(BsHotkeysService).register({ keys: 'a' }, () => {});
    get(BsBroadcastService).send('x', 1);
    get(BsThemeService);
    expect(listened).not.toHaveBeenCalled();
  });

  it('keeps nothing for the next request', () => {
    TestBed.inject(BsStorageService).set('a', 1);
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    expect(TestBed.inject(BsStorageService).has('a')).toBe(false);
  });
});

it('says what the server said until the app has taken over the page', async () => {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
  TestBed.inject(TransferState).set(makeStateKey<boolean>('ngxb-drawn'), true);
  const network = TestBed.inject(BsNetworkService);
  expect(network.isOnline()).toBe(true);
  await vi.waitFor(() => expect(network.isOnline()).toBe(false));
  vi.restoreAllMocks();
});

describe('BsStorageService', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });
  const open = () => TestBed.inject(BsStorageService);

  it('keeps values under a prefix, in two places', () => {
    TestBed.configureTestingModule({
      providers: [provideBsConfig({ services: { storagePrefix: 'app/' } })],
    });
    expect(open().set('user', { name: 'سارا' })).toBe(true);
    open().session.set('user', null);
    expect(localStorage.getItem('app/user')).toContain('سارا');
    expect(open().get<{ name: string }>('user')?.name).toBe('سارا');
    expect(open().session.has('user')).toBe(true);
    expect(open().session.get('user', 'x')).toBe(null);
  });

  it('gives the fallback for what is missing, broken or not its own', () => {
    localStorage.setItem('ngxb:broken', '{');
    localStorage.setItem('ngxb:foreign', '5');
    for (const key of ['missing', 'broken', 'foreign']) expect(open().get(key, 'x')).toBe('x');
    open().set('gone', undefined);
    expect(open().has('gone')).toBe(false);
  });

  it('forgets after a time, and says so in the signal', () => {
    vi.useFakeTimers();
    const code = open().watch('code', '');
    open().set('code', 'AB', { ttlMs: 1000 });
    expect(code()).toBe('AB');
    vi.advanceTimersByTime(1100);
    expect(code()).toBe('');
    expect(localStorage.length).toBe(0);
  });

  it('follows changes of this tab and of others', () => {
    const [count, again] = [open().watch('count', 0), open().watch('count', 7)];
    open().set('count', 1);
    expect([count(), again()]).toEqual([1, 1]);
    localStorage.setItem('ngxb:count', '{"value":2}');
    const init = { key: 'ngxb:count', storageArea: localStorage };
    window.dispatchEvent(new StorageEvent('storage', init));
    expect(count()).toBe(2);
    open().remove('count');
    expect([count(), again()]).toEqual([0, 7]);
  });

  it('clears only what is its own', () => {
    localStorage.setItem('other', 'x');
    for (const key of ['a/1', 'a/2', 'b']) open().set(key, 1);
    open().clear('a/');
    expect(Object.keys(localStorage).sort()).toEqual(['ngxb:b', 'other']);
    open().clear();
    expect(Object.keys(localStorage)).toEqual(['other']);
  });

  it('says when it is full, and works without a storage', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('', 'QuotaExceededError');
    });
    expect(open().set('a', 1)).toBe(false);
    TestBed.resetTestingModule();
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('', 'SecurityError');
    });
    expect(open().set('a', 1)).toBe(true);
    expect(open().get('a')).toBe(1);
  });
});

describe('BsThemeService', () => {
  beforeEach(() => localStorage.clear());

  it('writes and remembers the choice', () => {
    const { mode } = TestBed.inject(BsThemeService);
    mode.set('dark');
    TestBed.tick();
    expect(document.documentElement.dataset['bsTheme']).toBe('dark');
    TestBed.resetTestingModule();
    expect(TestBed.inject(BsThemeService).current()).toBe('dark');
    TestBed.inject(BsStorageService).set('color-mode', 'auto');
    TestBed.tick();
    expect(document.documentElement.dataset['bsTheme']).toBeUndefined();
  });
});

describe('BsTitleMetaService', () => {
  const content = (name: string) =>
    document.querySelector<HTMLMetaElement>(`meta[name="${name}"], meta[property="${name}"]`)
      ?.content;

  it('writes the head of the page, and takes it away again', () => {
    TestBed.configureTestingModule({
      providers: [provideBsConfig({ services: { titleTemplate: '{title} | App' } })],
    });
    const page = TestBed.inject(BsTitleMetaService);
    page.set({
      title: 'Costs $& more',
      description: 'Text',
      keywords: ['a', 'b'],
      ogTitle: 'Og',
      canonical: 'https://a.test/',
    });
    expect(document.title).toBe('Costs $& more | App');
    expect([content('description'), content('keywords'), content('og:title')]).toEqual([
      'Text',
      'a, b',
      'Og',
    ]);
    page.set({ canonical: 'https://b.test/', keywords: null, title: 'B', titleTemplate: null });
    const links = document.querySelectorAll<HTMLLinkElement>('link[rel=canonical]');
    expect([...links].map((link) => link.href)).toEqual(['https://b.test/']);
    expect([content('description'), content('keywords'), document.title]).toEqual([
      'Text',
      undefined,
      'B',
    ]);
    page.set({ canonical: null, description: null, ogTitle: null });
    expect(document.querySelector('link[rel=canonical], meta[name=description]')).toBeNull();
    page.setLang('fa', 'rtl');
    expect([document.documentElement.lang, document.documentElement.dir]).toEqual(['fa', 'rtl']);
    page.setLang('en', 'ltr');
  });
});

describe('BsNumberFormatService', () => {
  const open = () => TestBed.inject(BsNumberFormatService);
  const plain = (text: string) => text.replace(/\s/g, ' ');

  it('writes numbers in the locale of the app, or in another', () => {
    TestBed.configureTestingModule({ providers: [provideBsConfig({ locale: 'de' })] });
    expect(open().formatNumber(1234.5)).toBe('1.234,5');
    expect(plain(open().formatCurrency(12, 'EUR'))).toBe('12,00 €');
    expect(open().formatNumber(1234, { locale: 'fa' })).toBe('۱٬۲۳۴');
    expect(open().formatNumber(1234, { locale: 'fa', numerals: 'latn' })).toMatch(/^1.234$/);
  });

  it('writes parts, large numbers and sizes', () => {
    expect(open().formatPercent(0.25)).toBe('25%');
    expect(open().formatCompact(1234)).toBe('1.2K');
    expect(plain(open().formatBytes(1536))).toBe('1.5 kB');
    expect(plain(open().formatBytes(1500, { base: 1000 }))).toBe('1.5 kB');
    expect(plain(open().formatBytes(999_960, { base: 1000 }))).toBe('1 MB');
    expect(open().formatNumber(null) + open().formatBytes(undefined)).toBe('');
    expect(open().formatNumber(12n)).toBe('12');
  });

  it('changes digits', () => {
    expect(open().convertDigits('AB-12', 'arabext')).toBe('AB-۱۲');
    expect(open().convertDigits('۱۲', 'arab')).toBe('١٢');
    expect(open().convertDigits('۱۲ ٣', 'latn')).toBe('12 3');
  });
});

describe('BsLoggerService', () => {
  it('gives sinks what is important enough, with its scope', () => {
    const entries: BsLogEntry[] = [];
    const broken = () => {
      throw new Error('No');
    };
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    TestBed.configureTestingModule({
      providers: [
        provideBsConfig({
          services: { logLevel: 'info', logSinks: [broken, (it) => entries.push(it)] },
        }),
      ],
    });
    const logger = TestBed.inject(BsLoggerService);
    logger.debug('no');
    logger.scope('Grid').scope('Filter').warn('Slow', 12);
    expect(entries).toMatchObject([
      { level: 'warn', scope: 'Grid/Filter', message: 'Slow', data: [12] },
    ]);
    expect(consoleError).toHaveBeenCalledOnce();
    const end = logger.addSink((it) => entries.push(it));
    logger.level.set('off');
    logger.error('no');
    logger.level.set('debug');
    end();
    logger.debug('yes');
    expect(entries.length).toBe(2);
    vi.restoreAllMocks();
  });
});

describe('BsEventBusService', () => {
  it('tells who listens, until they are gone', () => {
    const bus = TestBed.inject(BsEventBusService);
    const heard: string[] = [];
    let end = () => {};
    const component = { onDestroy: (run: () => void) => ((end = run), () => {}), destroyed: false };
    bus.on('cart.added', component).subscribe(({ id }) => heard.push(id));
    bus.once('cart.added').subscribe(({ id }) => heard.push(`once ${id}`));
    bus.emit('cart.added', { id: 'a' });
    bus.emit('cart.cleared', undefined);
    bus.emit('cart.added', { id: 'b' });
    end();
    bus.emit('cart.added', { id: 'c' });
    expect(heard).toEqual(['a', 'once a', 'b']);
  });
});

describe('BsIdleService', () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());
  const move = () => window.dispatchEvent(new Event('pointermove'));

  it('waits for people to do something', () => {
    const idle = TestBed.inject(BsIdleService);
    idle.start({ timeoutMs: 10_000 });
    vi.advanceTimersByTime(8000);
    move();
    vi.advanceTimersByTime(8000);
    expect(idle.isIdle()).toBe(false);
    vi.advanceTimersByTime(5000);
    expect([idle.isIdle(), idle.idleDurationMs()]).toEqual([true, 13_000]);
    move();
    expect([idle.isIdle(), idle.idleDurationMs()]).toEqual([false, 0]);
    idle.stop();
    vi.advanceTimersByTime(20_000);
    expect(idle.isIdle()).toBe(false);
  });

  it('sees that the time was over while the device slept', () => {
    const idle = TestBed.inject(BsIdleService);
    idle.start({ timeoutMs: 10_000 });
    vi.setSystemTime(Date.now() + 60_000);
    move();
    expect(idle.isIdle()).toBe(true);
    vi.advanceTimersByTime(1500);
    move();
    expect(idle.isIdle()).toBe(false);
    idle.stop();
  });
});

describe('CSV', () => {
  it('writes objects and lists', () => {
    const rows = [
      { a: 1, b: 'x;y' },
      { a: 2, c: '=1+1' },
    ];
    expect(toCsv(rows)).toBe("a,b,c\r\n1,x;y,\r\n2,,'=1+1");
    expect(toCsv(rows, { headers: { b: 'Name', a: 'No' }, delimiter: ';' })).toBe(
      'Name;No\r\n"x;y";1\r\n;2',
    );
    expect(toCsv([[1, 2]], { headers: ['A', 'B'] })).toBe('A,B\r\n1,2');
    expect(toCsv([])).toBe('');
  });
});
