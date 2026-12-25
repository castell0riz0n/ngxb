import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BsSheetOnMobile, provideBsConfig } from '@whiteink/ngxb';
import { BsPopover } from '@whiteink/ngxb/popover';
import { page as browser } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import { drag } from '../../../testing/drag';
import { BsMenu, BsMenuAutoClose, BsMenuToggle } from './public-api';

@Component({
  imports: [BsMenu, BsMenuToggle, BsPopover],
  template: `
    <h1>Files</h1>
    <button id="toggle" class="btn-outline" tabindex="0" [bsMenuToggle]="menu">File</button>
    <div
      bsMenu
      id="menu"
      #menu="bsMenu"
      [(open)]="open"
      [sheetOnMobile]="sheetOnMobile()"
      [autoClose]="autoClose()"
    >
      <button class="menu-item" id="new" tabindex="0">New</button>
      <div class="submenu">
        <button class="menu-item" id="more" tabindex="0" [bsMenuToggle]="sub">More</button>
        <div bsMenu id="sub" #sub="bsMenu">
          <button class="menu-item" id="first" tabindex="0">First</button>
        </div>
      </div>
    </div>
    <button id="behind" class="btn-outline" (click)="log.push('behind')">Behind</button>
    <button
      id="info"
      class="btn-outline"
      [bsPopover]="'Text'"
      popoverTitle="Title"
      [sheetOnMobile]="true"
      [triggers]="triggers()"
    >
      Info
    </button>
    <dialog id="top"><button id="ok" (click)="log.push('ok')">OK</button></dialog>
    <div style="block-size: 2000px"></div>
  `,
})
class Host {
  readonly open = signal(false);
  readonly sheetOnMobile = signal<BsSheetOnMobile | undefined>(true);
  readonly autoClose = signal<BsMenuAutoClose>(true);
  readonly triggers = signal<'click' | 'hover click'>('click');
  readonly log: string[] = [];
}

const menu = () => el('#menu');
const isSheet = () => menu().classList.contains('bs-sheet');
const handle = () => el('#menu > .bs-sheet-handle');
const arrived = () =>
  vi.waitFor(() =>
    expect(menu().getBoundingClientRect().bottom).toBeCloseTo(window.innerHeight, 0),
  );

describe('a menu as a sheet', () => {
  beforeEach(async () => {
    await browser.viewport(390, 700);
    // The pointers of these tests are made up, and browsers only capture real ones.
    vi.spyOn(HTMLElement.prototype, 'setPointerCapture').mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
    document.documentElement.removeAttribute('data-bs-theme');
  });

  it('comes up from the bottom of a small window', async () => {
    const page = await Page.open(Host);
    await page.click('#toggle');
    await arrived();
    const { left, right, height } = menu().getBoundingClientRect();
    expect(isSheet()).toBe(true);
    expect([left, right]).toEqual([0, document.documentElement.clientWidth]);
    expect(height).toBeLessThanOrEqual(700 * 0.85);
    expect(handle().ariaHidden).toBe('true');
    expect(document.documentElement.classList).toContain('dialog-open');
    await page.press('{Escape}');
    expect(page.host.open()).toBe(false);
    expect(document.documentElement.classList).not.toContain('dialog-open');
    expect(document.activeElement).toBe(el('#toggle'));
    await vi.waitFor(() => expect(menu().matches(':popover-open')).toBe(false));
  });

  it.each([
    [false, undefined, false],
    ['auto', undefined, false],
    ['auto', { enabled: true }, true],
    [undefined, { enabled: true }, true],
    ['auto', { enabled: true, breakpoint: 'lg' }, true],
    [false, { enabled: true }, false],
  ] as const)('sheetOnMobile %s with %o: %s', async (setting, mobileSheet, expected) => {
    TestBed.configureTestingModule({ providers: [provideBsConfig({ mobileSheet })] });
    const page = await Page.open(Host, (host) => host.sheetOnMobile.set(setting));
    await page.click('#toggle');
    expect(isSheet()).toBe(expected);
  });

  it('only is a sheet below the breakpoint, and an ordinary menu again above it', async () => {
    TestBed.configureTestingModule({
      providers: [provideBsConfig({ mobileSheet: { breakpoint: 'lg' } })],
    });
    await browser.viewport(1000, 700);
    const page = await Page.open(Host);
    await page.click('#toggle');
    await arrived();
    await page.press('{Escape}');
    await vi.waitFor(() => expect(menu().matches(':popover-open')).toBe(false));
    await browser.viewport(1100, 700);
    await page.settle();
    await page.click('#toggle');
    expect(isSheet()).toBe(false);
    expect(handle()).toBeNull();
    expect(menu().dataset['bsMenuStacked']).toBeUndefined();
    const { bottom } = el('#toggle').getBoundingClientRect();
    await vi.waitFor(() => expect(menu().getBoundingClientRect().top).toBeCloseTo(bottom + 2, 0));
    await page.press('{Escape}');
    await vi.waitFor(() => expect(menu().matches(':popover-open')).toBe(false));
    await browser.viewport(390, 700);
    await page.settle();
    await page.click('#toggle');
    await arrived();
    expect(document.querySelectorAll('.bs-sheet-handle').length).toBe(1);
  });

  it('closes with a press on the page, which does nothing else', async () => {
    const page = await Page.open(Host);
    for (const id of ['behind', 'toggle']) {
      await page.click('#toggle');
      expect(page.host.open()).toBe(true);
      const { left, top } = el(`#${id}`).getBoundingClientRect();
      await page.clickAt(left + 5, top + 5);
      expect(page.host.open()).toBe(false);
    }
    expect(page.host.log).toEqual([]);
    await page.click('#behind');
    expect(page.host.log).toEqual(['behind']);
  });

  it('stays open after a press outside if autoClose says so', async () => {
    const page = await Page.open(Host, (host) => host.autoClose.set('inside'));
    await page.click('#toggle');
    const { left, top } = el('#behind').getBoundingClientRect();
    await page.clickAt(left + 5, top + 5);
    expect(page.host.open()).toBe(true);
    expect(page.host.log).toEqual([]);
  });

  it('hears Enter on the button it belongs to', async () => {
    const page = await Page.open(Host);
    el('#info').focus();
    await page.press('{Enter}');
    expect(el('.popover').classList).toContain('bs-sheet');
    await page.press('{Enter}');
    await vi.waitFor(() => expect(el('.popover')).toBeNull());
  });

  it('has rows large enough for a finger', async () => {
    const page = await Page.open(Host);
    await page.click('#toggle');
    expect(el('#new').offsetHeight).toBeGreaterThanOrEqual(44);
  });

  it('leaves a dialog on top of it alone', async () => {
    const page = await Page.open(Host);
    await page.click('#info');
    expect(el('.popover').classList).toContain('bs-sheet');
    el<HTMLDialogElement>('#top').showModal();
    await page.click('#ok');
    expect(page.host.log).toEqual(['ok']);
    expect(el('.popover')).not.toBeNull();
  });

  it('shows a submenu in place of its parent', async () => {
    const page = await Page.open(Host);
    await page.click('#toggle');
    await arrived();
    await page.click('#more');
    expect(getComputedStyle(el('#sub')).position).toBe('static');
    expect(el('#new').checkVisibility()).toBe(false);
    expect(el('#first').checkVisibility()).toBe(true);
    await page.click('#sub .menu-back');
    expect(el('#new').checkVisibility()).toBe(true);
    expect(page.host.open()).toBe(true);
  });

  it('follows the finger, and springs back after a short and slow way', async () => {
    const page = await Page.open(Host);
    await page.click('#toggle');
    await arrived();
    await drag(handle(), [4, 8, 12, 12], 40);
    await page.settle();
    expect(page.host.open()).toBe(true);
    await arrived();
    expect(menu().style.translate).toBe('');
  });

  it.each([
    ['a long way', [60, 90, 90], 40],
    ['a fast one', [10, 20], 8],
  ])('closes after %s', async (_, distances, pause) => {
    const page = await Page.open(Host);
    await page.click('#toggle');
    await arrived();
    await drag(handle(), distances, pause);
    await page.settle();
    expect(page.host.open()).toBe(false);
  });

  it('makes room for the keyboard on the screen', async () => {
    const viewport = window.visualViewport!;
    const page = await Page.open(Host);
    await page.click('#toggle');
    await arrived();
    vi.spyOn(viewport, 'height', 'get').mockReturnValue(400);
    viewport.dispatchEvent(new Event('resize'));
    await vi.waitFor(() => expect(menu().getBoundingClientRect().bottom).toBeCloseTo(400, 0));
    expect(menu().style.maxBlockSize).toBe('340px');
  });

  it('closes with the back button of Android', async () => {
    const watchers: EventTarget[] = [];
    const destroyed: EventTarget[] = [];
    class CloseWatcher extends EventTarget {
      constructor() {
        super();
        watchers.push(this);
      }
      destroy() {
        destroyed.push(this);
      }
    }
    vi.stubGlobal('CloseWatcher', CloseWatcher);
    const page = await Page.open(Host);
    await page.click('#toggle');
    watchers[0].dispatchEvent(new Event('close'));
    await page.settle();
    expect(page.host.open()).toBe(false);
    expect(destroyed).toEqual(watchers);
    vi.unstubAllGlobals();
  });

  it('turns a popover that opens with a click into a sheet, but no other', async () => {
    const page = await Page.open(Host);
    await page.click('#info');
    const popover = () => el('.popover');
    expect(popover().classList).toContain('bs-sheet');
    await vi.waitFor(() =>
      expect(popover().getBoundingClientRect().bottom).toBeCloseTo(window.innerHeight, 0),
    );
    expect(popover().getBoundingClientRect().width).toBe(document.documentElement.clientWidth);
    expect(popover().querySelector('.popover-arrow')!.checkVisibility()).toBe(false);
    await page.press('{Escape}');
    await vi.waitFor(() => expect(popover()).toBeNull());
    page.host.triggers.set('hover click');
    await page.settle();
    await page.click('#info');
    expect(popover().classList).not.toContain('bs-sheet');
  });

  it.each(['light', 'dark'])('has no problems that axe can find, %s', async (theme) => {
    document.documentElement.dataset['bsTheme'] = theme;
    const page = await Page.open(Host);
    await page.click('#toggle');
    await arrived();
    await expectAccessible();
  });
});
