import { Component, inject, input, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideBsConfig } from '@whiteink/ngxb';
import { page as browser } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import { drag } from '../../../testing/drag';
import {
  BsActiveBottomSheet,
  BsBottomSheet,
  BsBottomSheetClose,
  BsBottomSheetDismiss,
  BsBottomSheetService,
  BsBottomSheetSnap,
  BsBottomSheetTag,
} from './public-api';

@Component({
  imports: [BsBottomSheet, BsBottomSheetClose, BsBottomSheetDismiss],
  template: `
    <button id="opener" class="btn-outline" tabindex="0" (click)="open.set(true)">Open</button>
    <dialog
      id="sheet"
      aria-labelledby="title"
      bsBottomSheet
      [(open)]="open"
      [snap]="snap()"
      [handle]="handle()"
      [backdrop]="backdrop()"
      (closed)="log.push('closed ' + $event)"
      (dismissed)="log.push('dismissed ' + $event)"
    >
      <div class="drawer-header">
        <h2 class="drawer-title" id="title">Share</h2>
        <button id="x" class="btn-close" aria-label="Close" bsBottomSheetDismiss></button>
      </div>
      <div class="drawer-body">
        <button id="copy" class="btn-outline" [bsBottomSheetClose]="'copied'">Copy</button>
        <div [style.min-block-size.px]="size()"></div>
      </div>
    </dialog>
    <div style="height: 3000px"></div>
  `,
})
class Host {
  readonly open = signal(false);
  readonly snap = signal<BsBottomSheetSnap | undefined>(undefined);
  readonly handle = signal<boolean | undefined>(undefined);
  readonly backdrop = signal<boolean | 'static' | undefined>(undefined);
  readonly size = signal(100);
  readonly log: string[] = [];
}

const HEIGHT = 700;
const sheet = () => el<HTMLDialogElement>('#sheet');
const handle = () => el('#sheet > .bs-sheet-handle');
/** A busy browser may draw nothing for seconds, and then nothing moves. */
const PATIENCE = 10_000;
const closed = () => vi.waitFor(() => expect(sheet().open).toBe(false), PATIENCE);
/** Has arrived at the bottom, this high. */
const isHigh = (height: number) =>
  vi.waitFor(() => {
    const { bottom, height: now } = sheet().getBoundingClientRect();
    expect(Math.abs(bottom - HEIGHT)).toBeLessThan(2);
    expect(Math.abs(now - height)).toBeLessThan(2);
  }, PATIENCE);

describe('dialog[bsBottomSheet]', () => {
  beforeEach(async () => {
    await browser.viewport(390, HEIGHT);
    // The pointers of these tests are made up, and browsers only capture real ones.
    vi.spyOn(HTMLElement.prototype, 'setPointerCapture').mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
    document.documentElement.removeAttribute('data-bs-theme');
  });

  const start = async (setup: (host: Host) => void = () => {}) => {
    const page = await Page.open(Host, setup);
    await page.click('#opener');
    await vi.waitFor(
      () => expect(Math.abs(sheet().getBoundingClientRect().bottom - HEIGHT)).toBeLessThan(2),
      PATIENCE,
    );
    return page;
  };

  it('is a modal drawer at the bottom, as high as its contents', async () => {
    const page = await start();
    expect(sheet().matches(':modal')).toBe(true);
    expect([...sheet().classList].sort()).toEqual(['drawer', 'drawer-bottom', 'drawer-sheet']);
    expect(sheet().contains(document.activeElement)).toBe(true);
    expect(getComputedStyle(document.documentElement).overflowY).toBe('hidden');
    const { height, width } = sheet().getBoundingClientRect();
    expect(height).toBeLessThan(HEIGHT / 2);
    expect(width).toBe(document.documentElement.clientWidth);
    page.host.size.set(2000);
    await page.settle();
    await isHigh(HEIGHT * 0.9);
    expect(el('.drawer-body').scrollHeight).toBeGreaterThan(el('.drawer-body').clientHeight);
  });

  it('closes on Escape, a press outside or its buttons, and returns focus', async () => {
    const page = await start();
    await page.press('{Escape}');
    await closed();
    expect(document.activeElement).toBe(el('#opener'));
    for (const press of [
      () => page.clickAt(5, 5),
      () => page.click('#copy'),
      () => page.click('#x'),
    ]) {
      page.host.open.set(true);
      await page.settle();
      await press();
      await closed();
    }
    expect(page.host.log).toEqual([
      'dismissed escape',
      'dismissed backdrop',
      'closed copied',
      'dismissed undefined',
    ]);
  });

  it('follows the finger, and leaves after a swipe down', async () => {
    const page = await start();
    const height = sheet().offsetHeight;
    await drag(handle(), [-30, -60, -60], 40);
    await drag(handle(), [5, 10, 10], 40);
    await isHigh(height);
    expect(page.host.open()).toBe(true);
    await drag(handle(), [height / 4, height / 2, height / 2], 40);
    await closed();
    expect(page.host.log).toEqual(['dismissed swipe']);
  });

  it('goes from half to the whole window and back', async () => {
    const page = await start((host) => host.snap.set('half'));
    await isHigh(HEIGHT / 2);
    await drag(handle(), [-20, -40, -40], 40);
    await isHigh(HEIGHT / 2);
    await drag(handle(), [-100, -200, -200], 40);
    await isHigh(HEIGHT);
    await drag(handle(), [200, 300, 300], 40);
    await isHigh(HEIGHT / 2);
    expect(page.host.open()).toBe(true);
    await drag(handle(), [100, 200, 200], 40);
    await closed();
    page.host.open.set(true);
    await page.settle();
    await isHigh(HEIGHT / 2);
    await drag(handle(), [-20, -60], 8);
    await isHigh(HEIGHT);
    await drag(handle(), [300, 500, 500], 40);
    await closed();
    // It starts anew, although it was full.
    page.host.open.set(true);
    await page.settle();
    await isHigh(HEIGHT / 2);
  });

  it('can start with the whole window', async () => {
    await start((host) => host.snap.set('full'));
    await isHigh(HEIGHT);
    await drag(handle(), [100, 200, 200], 40);
    await closed();
  });

  it('stays if it must be answered', async () => {
    const page = await start((host) => host.backdrop.set('static'));
    await drag(handle(), [100, 200, 200], 40);
    await page.settle();
    expect(page.host.open()).toBe(true);
    expect(sheet().classList).toContain('drawer-static');
  });

  it('has no handle if you say so', async () => {
    const page = await start((host) => host.handle.set(false));
    expect(handle()).toBeNull();
    page.host.handle.set(true);
    await page.settle();
    expect(sheet().firstElementChild).toBe(handle());
    expect(handle().ariaHidden).toBe('true');
  });

  it('takes defaults from the settings', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideBsConfig({ bottomSheet: { snap: 'half', handle: false, animation: false } }),
      ],
    });
    await start();
    await isHigh(HEIGHT / 2);
    expect(handle()).toBeNull();
    expect(sheet().classList).toContain('drawer-instant');
  });

  it.each(['light', 'dark'])('is accessible in %s', async (theme) => {
    document.documentElement.dataset['bsTheme'] = theme;
    await start();
    await expectAccessible();
  });
});

@Component({
  template: `
    <div class="drawer-body">{{ count() }}</div>
    <button id="pay" (click)="active.close(count())">Pay</button>
  `,
})
class Cart {
  readonly count = input.required<number>();
  protected readonly active = inject<BsActiveBottomSheet<number>>(BsActiveBottomSheet);
}

@Component({
  imports: [BsBottomSheetTag, BsBottomSheetClose, BsBottomSheetDismiss],
  template: `
    <bs-bottom-sheet
      aria-labelledby="title"
      snap="half"
      [(open)]="open"
      (closed)="log.push('closed ' + $event)"
      (dismissed)="log.push('dismissed ' + $event)"
      (shown)="log.push('shown')"
      (hidden)="log.push('hidden')"
    >
      <h2 id="title">Share</h2>
      <button id="copy" [bsBottomSheetClose]="'copied'">Copy</button>
      <button id="no" bsBottomSheetDismiss="no">No</button>
    </bs-bottom-sheet>
  `,
})
class TagHost {
  readonly open = signal(true);
  readonly log: string[] = [];
}

it('is also there as a tag', async () => {
  const page = await Page.open(TagHost);
  const dialog = el<HTMLDialogElement>('dialog');
  const tag = el('bs-bottom-sheet');
  await vi.waitFor(() => expect(page.host.log).toEqual(['shown']));
  expect(dialog.style.blockSize).toBe('50dvh');
  expect(dialog.getAttribute('aria-labelledby')).toBe('title');
  expect(tag.hasAttribute('aria-labelledby')).toBe(false);
  await page.click('#copy');
  await vi.waitFor(() => expect(dialog.open).toBe(false));
  expect(page.host.open()).toBe(false);
  page.host.open.set(true);
  await page.settle();
  await page.click('#no');
  await vi.waitFor(() =>
    expect(page.host.log.filter((entry) => entry !== 'shown')).toEqual([
      'closed copied',
      'hidden',
      'dismissed no',
      'hidden',
    ]),
  );
});

@Component({ template: '' })
class ServiceHost {
  readonly sheets = inject(BsBottomSheetService);
}

it('opens from code, and gives the answer', async () => {
  const page = await Page.open(ServiceHost);
  const { sheets } = page.host;
  const cart = sheets.open<Cart, number>(Cart, {
    inputs: { count: 2 },
    snap: 'half',
    handle: false,
    sheetClass: 'mine',
  });
  await page.settle();
  expect(cart.element.classList).toContain('mine');
  expect(cart.element.style.blockSize).toBe('50dvh');
  expect(cart.element.querySelector('.bs-sheet-handle')).toBeNull();
  expect(sheets.openSheets()).toEqual([cart]);
  await page.click('#pay');
  expect(await cart.result).toEqual({ closed: true, value: 2 });
  expect(document.querySelector('dialog')).toBeNull();
});
