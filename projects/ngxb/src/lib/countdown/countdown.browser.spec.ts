import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideBsConfig, provideBsScopedConfig } from '@whiteink/ngxb';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import {
  BsCountdown,
  BsCountdownContent,
  BsCountdownDuration,
  BsCountdownLayout,
  BsCountdownNumerals,
  BsCountdownService,
  BsCountdownThresholds,
  BsCountdownTimer,
} from './public-api';

@Component({
  imports: [BsCountdown],
  template: `
    <h1>Text</h1>
    <div [dir]="dir()">
      <bs-countdown
        aria-label="Until the train leaves"
        [duration]="duration()"
        [autoStart]="autoStart()"
        [interval]="interval()"
        [thresholds]="thresholds()"
        [persistKey]="persistKey()"
        [layout]="layout()"
        [format]="format()"
        [locale]="locale()"
        [numerals]="numerals()"
        [timer]="timer()"
        itemClass="my-item"
        labelClass="my-label"
        (started)="log.push('started')"
        (paused)="log.push('paused')"
        (resumed)="log.push('resumed')"
        (resetDone)="log.push('reset')"
        (stopped)="log.push('stopped')"
        (tick)="ticks.set(ticks() + 1)"
        (thresholdReached)="log.push('threshold ' + $event.threshold.at)"
        (finished)="log.push('finished ' + $event.expiredWhileOffline)"
      />
    </div>
  `,
})
class Host {
  readonly dir = signal('ltr');
  readonly duration = signal<BsCountdownDuration>({ minutes: 2 });
  readonly autoStart = signal(true);
  readonly interval = signal(1000);
  readonly thresholds = signal<BsCountdownThresholds | undefined>(undefined);
  readonly persistKey = signal<string | undefined>(undefined);
  readonly layout = signal<BsCountdownLayout>('inline');
  readonly format = signal('auto');
  readonly locale = signal('en-US');
  readonly numerals = signal<BsCountdownNumerals | undefined>(undefined);
  readonly timer = signal<BsCountdownTimer | undefined>(undefined);
  readonly countdown = viewChild.required(BsCountdown);
  readonly ticks = signal(0);
  readonly log: string[] = [];
}

const host = () => el('bs-countdown');
const text = () => host().querySelector('.text')?.textContent?.trim();
const said = (role: string) => document.querySelector(`bs-countdown ~ [role=${role}]`)?.textContent;
/** Lets time go by, and draws. */
const wait = async (page: Page<unknown>, ms: number) => {
  vi.advanceTimersByTime(ms);
  await page.settle();
};

describe('bs-countdown', () => {
  beforeEach(() => {
    localStorage.clear();
    // Angular's own timers have to go on.
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'], shouldAdvanceTime: true });
  });
  afterEach(() => vi.useRealTimers());

  it('starts by itself, counts and ends', async () => {
    const page = await Page.open(Host, (host) => host.duration.set(3000));
    await wait(page, 5);
    expect(host().role).toBe('timer');
    expect(text()).toBe('00:03');
    await wait(page, 1010);
    expect(text()).toBe('00:02');
    await wait(page, 2500);
    expect(text()).toBe('00:00');
    expect(page.host.log).toEqual(['started', 'finished false']);
    expect(page.host.ticks()).toBe(2);
    expect(said('alert')).toBe('The time is up');
  });

  it('is led by its methods', async () => {
    const page = await Page.open(Host, (host) => host.autoStart.set(false));
    const countdown = page.host.countdown();
    await wait(page, 5000);
    expect([countdown.status(), text()]).toEqual(['idle', '02:00']);
    countdown.start();
    await wait(page, 10_100);
    countdown.pause();
    await wait(page, 10_000);
    expect([countdown.status(), text()]).toEqual(['paused', '01:50']);
    countdown.resume();
    await wait(page, 1100);
    countdown.reset();
    await page.settle();
    expect([countdown.status(), text()]).toEqual(['running', '02:00']);
    countdown.stop();
    expect(countdown.status()).toBe('idle');
    expect(page.host.log).toEqual(['started', 'paused', 'resumed', 'reset', 'stopped']);
  });

  it('gets its colours from the thresholds, and tells screen readers of these only', async () => {
    const page = await Page.open(Host, (host) => host.thresholds.set([60_000, 10_000]));
    await wait(page, 30_000);
    expect([host().dataset['ngxbLevel'], said('status')]).toEqual(['normal', '']);
    await wait(page, 30_100);
    expect(host().classList.contains('theme-warning')).toBe(true);
    expect(said('status')).toBe('1 minute left');
    await wait(page, 50_100);
    expect(host().classList.contains('theme-danger')).toBe(true);
    expect(said('status')).toBe('10 seconds left');
    expect(page.host.log).toEqual(['started', 'threshold 60000', 'threshold 10000']);
  });

  it.each([
    ['mm:ss.S', 'en-US', undefined, /^02:00\.0$/],
    ['compact', 'en-US', undefined, /^2m$/],
    ['auto', 'fa-IR', undefined, /^۰۲:۰۰$/],
    ['auto', 'en-US', 'arab', /^٠٢:٠٠$/],
    ['auto', 'fa-IR', 'latn', /^02:00$/],
  ] as const)('is written as %s in %s with %s', async (format, locale, numerals, expected) => {
    await Page.open(Host, (host) => {
      host.autoStart.set(false);
      host.format.set(format);
      host.locale.set(locale);
      host.numerals.set(numerals);
    });
    expect(text()).toMatch(expected);
  });

  it.each(['ltr', 'rtl'])('has a box for each unit, in the same order: %s', async (dir) => {
    await Page.open(Host, (host) => {
      host.dir.set(dir);
      host.autoStart.set(false);
      host.layout.set('cards');
      host.duration.set({ days: 1, hours: 2, minutes: 3, seconds: 4 });
    });
    const cards = [...host().querySelectorAll('.my-item')];
    expect(cards.map((card) => card.textContent?.replace(/\s+/g, ' ').trim())).toEqual([
      '01 day',
      '02 hours',
      '03 minutes',
      '04 seconds',
    ]);
    const lefts = cards.map((card) => card.getBoundingClientRect().left);
    expect(lefts).toEqual([...lefts].sort((a, b) => a - b));
    expect(host().querySelectorAll('.my-label')).toHaveLength(4);
  });

  it('keeps the digits in order from right to left', async () => {
    await Page.open(Host, (host) => host.dir.set('rtl'));
    expect(getComputedStyle(el('bs-countdown .text')).direction).toBe('ltr');
  });

  it('never changes its width', async () => {
    const page = await Page.open(Host);
    const widths = new Set<number>();
    for (let i = 0; i < 12; i++) {
      await wait(page, 7000);
      widths.add(Math.round(host().getBoundingClientRect().width * 10));
    }
    expect(widths.size).toBe(1);
  });

  it('never changes its width in a font that moves two ones closer together', async () => {
    const page = await Page.open(Host, (host) => {
      host.autoStart.set(false);
      host.duration.set(60_000);
    });
    host().style.fontFamily = "Arial, 'Liberation Sans'";
    expect(text()).toBe('01:00');
    const { width } = host().getBoundingClientRect();
    page.host.duration.set(71_000);
    await page.settle();
    expect(text()).toBe('01:11');
    expect(host().getBoundingClientRect().width).toBeCloseTo(width, 1);
  });

  it.each(['inline', 'cards', 'bar', 'ring'] as const)('is accessible: %s', async (layout) => {
    const page = await Page.open(Host, (host) => {
      host.layout.set(layout);
      host.thresholds.set({ warning: '100%' });
    });
    await wait(page, 60_100);
    if (layout === 'bar' || layout === 'ring') {
      const bar = host().querySelector('[role=progressbar]')!;
      expect(Number(bar.ariaValueNow)).toBeCloseTo(50, 0);
      expect(bar.ariaHidden).toBe('true');
    }
    vi.useRealTimers();
    await expectAccessible();
  });

  it('goes on after the page is loaded again', async () => {
    const setup = (host: Host) => host.persistKey.set('train');
    let page = await Page.open(Host, setup);
    await wait(page, 20_100);
    page.host.countdown().pause();
    page.fixture.destroy();
    page = await Page.open(Host, setup);
    await wait(page, 60_000);
    expect([page.host.countdown().status(), text()]).toEqual(['paused', '01:40']);
    page.host.countdown().resume();
    page.fixture.destroy();
    vi.advanceTimersByTime(200_000);
    page = await Page.open(Host, setup);
    await wait(page, 5);
    expect(page.host.log).toEqual(['finished true']);
    expect(text()).toBe('00:00');
  });

  it('begins anew with a new time, also when an old one is kept', async () => {
    const page = await Page.open(Host, (host) => host.persistKey.set('train'));
    await wait(page, 20_000);
    page.host.duration.set(5000);
    await page.settle();
    await wait(page, 5);
    expect(text()).toBe('00:05');
    expect(page.host.countdown().status()).toBe('running');
  });

  it('shows a countdown of the service, which goes on without it', async () => {
    const timer = TestBed.inject(BsCountdownService).create('code', { duration: 30_000 });
    timer.start();
    const page = await Page.open(Host, (host) => host.timer.set(timer));
    await wait(page, 10_100);
    expect(text()).toBe('00:20');
    page.host.countdown().pause();
    expect(timer.status()).toBe('paused');
    timer.resume();
    page.fixture.destroy();
    vi.advanceTimersByTime(30_000);
    expect(timer.status()).toBe('completed');
  });

  it('stops with the page', async () => {
    const page = await Page.open(Host);
    page.fixture.destroy();
    const { length } = page.host.log;
    vi.advanceTimersByTime(300_000);
    expect(page.host.log).toHaveLength(length);
  });

  it('shows what is in its template, with types', async () => {
    @Component({
      imports: [BsCountdown, BsCountdownContent],
      template: `
        <bs-countdown [duration]="61000" [autoStart]="false">
          <ng-template
            bsCountdownContent
            let-minutes="minutes"
            let-seconds="seconds"
            let-formatted="formatted"
            let-status="status"
            let-all
          >
            {{ minutes.toFixed() }} {{ seconds }} {{ formatted }} {{ status }} {{ all.progress }}
          </ng-template>
        </bs-countdown>
      `,
    })
    class Own {}
    await Page.open(Own);
    expect(host().textContent?.trim()).toBe('1 1 01:01 idle 0');
  });

  it('takes the input before the nearest settings, and these before those of the app', async () => {
    @Component({
      imports: [BsCountdown],
      template: `
        <bs-countdown id="a" [duration]="1000" />
        <bs-countdown id="b" [duration]="1000" layout="ring" />
      `,
      providers: [provideBsScopedConfig({ countdown: { layout: 'cards' } })],
    })
    class Part {}
    TestBed.configureTestingModule({
      providers: [provideBsConfig({ countdown: { layout: 'bar', numerals: 'arab' } })],
    });
    await Page.open(Part);
    expect(el('#a').className).toContain('is-cards');
    expect(el('#a').textContent).toContain('٠١');
    expect(el('#b').className).toContain('is-ring');
  });
});
