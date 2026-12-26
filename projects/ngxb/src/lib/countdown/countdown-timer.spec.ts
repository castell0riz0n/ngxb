import { TestBed } from '@angular/core/testing';
import { PLATFORM_ID } from '@angular/core';
import { provideBsConfig } from '@whiteink/ngxb';
import { BsCountdownService } from './countdown-service';
import { BsCountdownEvent, BsCountdownOptions, BsCountdownTimer } from './countdown-timer';

const START = Date.parse('2026-12-26T12:00:00Z');
const KEY = 'ngxb-countdown:exam';

/** Its events as short texts. */
function record(timer: BsCountdownTimer, all = true): string[] {
  const log: string[] = [];
  timer.events.subscribe((event: BsCountdownEvent) => {
    if (event.type === 'tick' && !all) return;
    const more =
      event.type === 'threshold'
        ? ` ${event.threshold.at} ${event.threshold.level}`
        : event.type === 'finished' && event.expiredWhileOffline
          ? ' offline'
          : '';
    log.push(`${event.type}${more}`);
  });
  return log;
}

const service = () => TestBed.inject(BsCountdownService);
const create = (options: BsCountdownOptions, id = 'exam') => service().create(id, options);
/** The same page, loaded again. */
const reload = () => TestBed.resetTestingModule();

describe('BsCountdownTimer', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: START });
    localStorage.clear();
    sessionStorage.clear();
  });
  afterEach(() => {
    reload();
    vi.useRealTimers();
  });

  it('counts, and says what happens', () => {
    const timer = create({ duration: { seconds: 3 } });
    const log = record(timer);
    expect([timer.status(), timer.remainingMs(), timer.progress()]).toEqual(['idle', 3000, 0]);
    timer.start();
    vi.advanceTimersByTime(1100);
    expect(timer.parts()).toEqual({ days: 0, hours: 0, minutes: 0, seconds: 2, milliseconds: 0 });
    vi.advanceTimersByTime(1890);
    expect(timer.status()).toBe('running');
    // A second is there until it is over.
    expect(timer.parts().seconds).toBe(1);
    vi.advanceTimersByTime(20);
    expect([timer.status(), timer.remainingMs(), timer.progress()]).toEqual(['completed', 0, 100]);
    vi.advanceTimersByTime(60_000);
    expect(log).toEqual(['started', 'tick', 'tick', 'finished']);
  });

  it('goes by the clock, however late a tick is', () => {
    const timer = create({ duration: 60_000 });
    timer.start();
    // The computer sleeps: time goes by, but no timer runs.
    vi.setSystemTime(START + 40_000);
    vi.advanceTimersByTime(1001);
    expect(timer.remainingMs()).toBeLessThanOrEqual(19_000);
    expect(timer.remainingMs()).toBeGreaterThan(18_900);
  });

  it('looks at the clock as soon as the page can be seen again', () => {
    const timer = create({ duration: 60_000 });
    const log = record(timer, false);
    timer.start();
    vi.setSystemTime(START + 61_000);
    document.dispatchEvent(new Event('visibilitychange'));
    expect(timer.status()).toBe('completed');
    expect(log).toEqual(['started', 'finished']);
  });

  it('does not count while it is paused', () => {
    const timer = create({ duration: 10_000 });
    const log = record(timer, false);
    timer.start();
    vi.advanceTimersByTime(2500);
    timer.pause();
    vi.advanceTimersByTime(3_600_000);
    expect([timer.status(), timer.remainingMs()]).toEqual(['paused', 7500]);
    timer.resume();
    vi.advanceTimersByTime(7400);
    expect(timer.status()).toBe('running');
    vi.advanceTimersByTime(200);
    expect(timer.status()).toBe('completed');
    expect(log).toEqual(['started', 'paused', 'resumed', 'finished']);
  });

  it('goes back to the beginning', () => {
    const timer = create({ duration: 10_000 });
    const log = record(timer, false);
    timer.start();
    vi.advanceTimersByTime(4000);
    timer.reset();
    expect([timer.status(), timer.remainingMs()]).toEqual(['running', 10_000]);
    timer.pause();
    timer.reset();
    expect([timer.status(), timer.remainingMs()]).toEqual(['idle', 10_000]);
    timer.start();
    timer.stop();
    vi.advanceTimersByTime(60_000);
    expect([timer.status(), timer.remainingMs()]).toEqual(['idle', 10_000]);
    expect(log).toEqual(['started', 'reset', 'paused', 'reset', 'started', 'stopped']);
  });

  it('starts again after the end', () => {
    const timer = create({ duration: 1000 });
    timer.start();
    vi.advanceTimersByTime(1100);
    timer.start();
    expect([timer.status(), timer.remainingMs()]).toEqual(['running', 1000]);
  });

  it('reaches every threshold once, and on time', () => {
    const timer = create({
      duration: 100_000,
      interval: 30_000,
      thresholds: ['25%', 10_000, { at: 50_000, level: 'normal' }],
    });
    const log = record(timer);
    timer.start();
    vi.advanceTimersByTime(50_010);
    expect(timer.level()).toBe('normal');
    expect(log.at(-1)).toBe('threshold 50000 normal');
    vi.advanceTimersByTime(25_000);
    expect(timer.level()).toBe('warning');
    timer.pause();
    timer.resume();
    vi.advanceTimersByTime(15_000);
    expect([timer.level(), timer.activeThreshold()?.at]).toEqual(['danger', 10_000]);
    vi.advanceTimersByTime(20_000);
    expect(log.filter((text) => text.startsWith('threshold'))).toEqual([
      'threshold 50000 normal',
      'threshold 25000 warning',
      'threshold 10000 danger',
    ]);
    expect(log.filter((text) => text === 'finished')).toHaveLength(1);
  });

  it('can be stopped by whoever hears of a threshold', () => {
    const timer = create({ duration: 10_000, thresholds: [5000, 4000] });
    const log = record(timer, false);
    timer.events.subscribe(({ type }) => type === 'threshold' && timer.pause());
    timer.start();
    vi.advanceTimersByTime(60_000);
    expect(timer.status()).toBe('paused');
    expect(log).toEqual(['started', 'threshold 5000 warning', 'paused']);
  });

  it('counts until a moment, by the clock of the server', () => {
    const timer = create({ until: '2026-12-26T15:31:00', timezone: 'Asia/Tehran' });
    expect(timer.remainingMs()).toBe(60_000);
    timer.start();
    // Here, the clock is 20 seconds late.
    timer.setServerTimeOffset(20_000);
    expect(timer.remainingMs()).toBe(40_000);
    vi.advanceTimersByTime(40_010);
    expect(timer.status()).toBe('completed');
  });

  it('does not change a length of time by the clock of the server', () => {
    const timer = create({ duration: 60_000 });
    timer.start();
    timer.setServerTimeOffset(20_000);
    expect(timer.remainingMs()).toBe(60_000);
  });

  it('ends at once when the moment is over', () => {
    const timer = create({ until: START - 1000 });
    const log = record(timer);
    timer.start();
    expect([timer.status(), timer.progress()]).toEqual(['completed', 100]);
    expect(log).toEqual(['started', 'finished']);
  });

  it('needs one of the two', () => {
    expect(() => create({})).toThrow(/either/);
    expect(() => create({ duration: 1, until: 1 })).toThrow(/either/);
  });

  describe('that is kept', () => {
    const options: BsCountdownOptions = {
      duration: 60_000,
      persistKey: 'exam',
      thresholds: [30_000, 10_000],
    };

    it('goes on after the page is loaded again, without the time in between', () => {
      create(options).start();
      vi.advanceTimersByTime(5000);
      reload();
      vi.advanceTimersByTime(15_000);
      const timer = create(options);
      expect([timer.status(), timer.remainingMs()]).toEqual(['running', 40_000]);
      expect(timer.progress()).toBeCloseTo(33.3, 1);
      // Who asks for a start does not begin anew.
      timer.start();
      expect(timer.remainingMs()).toBe(40_000);
    });

    it('stays paused with the same time', () => {
      const first = create(options);
      first.start();
      vi.advanceTimersByTime(12_345);
      first.pause();
      reload();
      vi.advanceTimersByTime(3_600_000);
      const timer = create({ ...options, autoStart: true });
      expect([timer.status(), timer.remainingMs()]).toEqual(['paused', 47_655]);
      vi.advanceTimersByTime(3_600_000);
      expect(timer.remainingMs()).toBe(47_655);
      timer.resume();
      // The next tick is at 47 whole seconds.
      vi.advanceTimersByTime(656);
      expect(timer.remainingMs()).toBe(46_999);
    });

    it('reaches a threshold once, also over two pages', async () => {
      create(options).start();
      vi.advanceTimersByTime(31_000);
      reload();
      const timer = create(options);
      const log = record(timer, false);
      await Promise.resolve();
      expect(timer.level()).toBe('warning');
      vi.advanceTimersByTime(60_000);
      expect(log).toEqual(['threshold 10000 danger', 'finished']);
    });

    it('says that it ended while there was no page, once', async () => {
      create(options).start();
      reload();
      vi.advanceTimersByTime(120_000);
      const timer = create(options);
      const log = record(timer);
      expect(timer.status()).toBe('completed');
      await Promise.resolve();
      expect(log).toEqual(['finished offline']);
      reload();
      const again = create({ ...options, autoStart: true });
      const later = record(again);
      await Promise.resolve();
      expect(again.status()).toBe('completed');
      expect(later).toEqual([]);
    });

    it('is forgotten after a reset, a stop, or at the end if need be', () => {
      const timer = create(options);
      timer.start();
      expect(localStorage.getItem(KEY)).toBeTruthy();
      timer.stop();
      expect(localStorage.getItem(KEY)).toBeNull();
      timer.start();
      timer.pause();
      timer.reset();
      expect(localStorage.getItem(KEY)).toBeNull();
      reload();
      create({ ...options, clearOnFinish: true }).start();
      vi.advanceTimersByTime(61_000);
      expect(localStorage.getItem(KEY)).toBeNull();
    });

    it('keeps what the specification lists', () => {
      const timer = create(options);
      timer.start();
      vi.advanceTimersByTime(31_000);
      timer.pause();
      expect(JSON.parse(localStorage.getItem(KEY)!)).toEqual({
        status: 'paused',
        targetAt: null,
        remainingMsWhenPaused: 29_000,
        pausedAt: START + 31_000,
        initialDurationMs: 60_000,
        firedThresholds: [30_000],
      });
    });

    it('can be kept elsewhere', () => {
      create({ ...options, storage: 'session' }).start();
      expect(sessionStorage.getItem(KEY)).toBeTruthy();
      expect(localStorage.getItem(KEY)).toBeNull();
      const own = new Map<string, string>();
      const storage = {
        getItem: (key: string) => own.get(key) ?? null,
        setItem: (key: string, value: string) => void own.set(key, value),
        removeItem: (key: string) => void own.delete(key),
      };
      create({ ...options, storage }, 'other').start();
      expect([...own.keys()]).toEqual([KEY]);
    });

    it.each([
      'x',
      'null',
      '{}',
      '7',
      '{"status":"running","initialDurationMs":5,"firedThresholds":[]}',
      '{"status":"paused","initialDurationMs":"5","firedThresholds":[]}',
    ])('does not mind nonsense: %s', (text) => {
      localStorage.setItem(KEY, text);
      const timer = create(options);
      expect([timer.status(), timer.remainingMs()]).toEqual(['idle', 60_000]);
    });

    it('works where nothing may be kept', () => {
      const forbidden = () => {
        throw new DOMException('No', 'QuotaExceededError');
      };
      const storage = { getItem: forbidden, setItem: forbidden, removeItem: forbidden };
      const timer = create({ ...options, storage });
      timer.start();
      vi.advanceTimersByTime(61_000);
      expect(timer.status()).toBe('completed');
    });
  });
});

describe('BsCountdownService', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: START });
    localStorage.clear();
  });
  afterEach(() => {
    reload();
    vi.useRealTimers();
  });

  it('has several countdowns by their names', () => {
    const countdowns = service();
    const code = countdowns.create('code', { duration: 30_000 });
    countdowns.create('session', { duration: 600_000, autoStart: true });
    countdowns.start('code');
    vi.advanceTimersByTime(10_000);
    countdowns.pause('code');
    vi.advanceTimersByTime(10_000);
    expect(countdowns.getSnapshot('code')).toMatchObject({
      status: 'paused',
      remainingMs: 20_000,
      seconds: 20,
    });
    expect(countdowns.getSnapshot('session')).toMatchObject({
      status: 'running',
      // As of the last tick.
      remainingMs: 580_999,
      minutes: 9,
      seconds: 41,
      level: 'normal',
    });
    countdowns.resume('code');
    expect(code.status()).toBe('running');
    countdowns.reset('code');
    expect(code.remainingMs()).toBe(30_000);
    countdowns.stop('code');
    expect(code.status()).toBe('idle');
    // The next page of the app asks for it again.
    expect(countdowns.create('code', { duration: 1 })).toBe(code);
    expect(countdowns.get('code')).toBe(code);
    countdowns.remove('code');
    expect(countdowns.getSnapshot('code')).toBeNull();
    expect(() => countdowns.start('code')).toThrow(/create/);
  });

  it('takes its own options before the settings', () => {
    TestBed.configureTestingModule({
      providers: [provideBsConfig({ countdown: { timezone: 'Asia/Tehran' } })],
    });
    const until = '2026-12-26T16:00:00';
    expect(create({ until }, 'a').remainingMs()).toBe(30 * 60_000);
    expect(create({ until, timezone: 'UTC' }, 'b').remainingMs()).toBe(4 * 3_600_000);
  });

  it('neither counts nor keeps anything on a server', () => {
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    const timer = create({ duration: 60_000, persistKey: 'exam', autoStart: true });
    expect(vi.getTimerCount()).toBe(0);
    expect(localStorage.length).toBe(0);
    expect(timer.remainingMs()).toBe(60_000);
  });
});
