import { Component, inject, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BsSheetOnMobile, provideBsConfig } from '@whiteink/ngxb';
import { page as browser } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import { drag } from '../../../testing/drag';
import { BsDialog, BsDialogFullscreen, BsDialogService } from './public-api';

@Component({
  imports: [BsDialog],
  template: `
    <button id="opener" class="btn-outline" (click)="open.set(true)">Open</button>
    <dialog
      id="dialog"
      aria-label="Trip"
      bsDialog
      [(open)]="open"
      [sheetOnMobile]="sheetOnMobile()"
      [fullscreen]="fullscreen()"
      [modal]="modal()"
      [backdrop]="backdrop()"
      (dismissed)="reasons.push($event)"
    >
      <div class="dialog-body"><button id="ok" class="btn-outline">OK</button></div>
    </dialog>
  `,
})
class Host {
  readonly open = signal(false);
  readonly sheetOnMobile = signal<BsSheetOnMobile | undefined>(true);
  readonly fullscreen = signal<BsDialogFullscreen | undefined>(undefined);
  readonly modal = signal(true);
  readonly backdrop = signal<boolean | 'static' | undefined>(undefined);
  readonly reasons: unknown[] = [];
}

@Component({ template: '' })
class ServiceHost {
  readonly dialogs = inject(BsDialogService);
}

@Component({ template: 'Hello' })
class Hello {}

const dialog = () => el<HTMLDialogElement>('dialog');
const handle = () => el('dialog > .bs-sheet-handle');
const isSheet = () => dialog().classList.contains('bs-sheet');
const arrived = () =>
  vi.waitFor(() =>
    expect(Math.abs(dialog().getBoundingClientRect().bottom - window.innerHeight)).toBeLessThan(1),
  );

describe('a dialog as a sheet', () => {
  beforeEach(async () => {
    await browser.viewport(390, 700);
    vi.spyOn(HTMLElement.prototype, 'setPointerCapture').mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
    document.documentElement.removeAttribute('data-bs-theme');
  });

  it('is a modal dialog at the bottom of a small window', async () => {
    const page = await Page.open(Host, (host) => host.fullscreen.set(true));
    await page.click('#opener');
    await arrived();
    const { left, width, height } = dialog().getBoundingClientRect();
    expect([left, width]).toEqual([0, document.documentElement.clientWidth]);
    expect(height).toBeLessThan(300);
    expect(dialog().matches(':modal')).toBe(true);
    expect(dialog().firstElementChild).toBe(handle());
  });

  it('leaves after a swipe down, in view until it is gone', async () => {
    const page = await Page.open(Host);
    el('#opener').focus();
    await page.press('{Enter}');
    await arrived();
    await drag(handle(), [40, 80, 80], 40);
    await page.settle();
    expect(getComputedStyle(dialog()).visibility).toBe('visible');
    await vi.waitFor(() => expect(dialog().open).toBe(false));
    expect(page.host.reasons).toEqual(['swipe']);
    expect(document.activeElement).toBe(el('#opener'));
  });

  it('stays if it must be answered', async () => {
    const page = await Page.open(Host, (host) => host.backdrop.set('static'));
    await page.click('#opener');
    await arrived();
    await drag(handle(), [40, 80, 80], 40);
    await page.settle();
    expect(page.host.open()).toBe(true);
  });

  it('is a sheet only where it should be', async () => {
    const page = await Page.open(Host, (host) => host.sheetOnMobile.set(undefined));
    await page.click('#opener');
    expect(isSheet()).toBe(false);
    page.host.sheetOnMobile.set('auto');
    await page.settle();
    expect(isSheet()).toBe(false);
    page.host.sheetOnMobile.set(true);
    await page.settle();
    expect(isSheet()).toBe(true);
    await browser.viewport(1000, 700);
    await vi.waitFor(() => expect(isSheet()).toBe(false));
    expect(handle()).toBeNull();
    await browser.viewport(390, 700);
    await vi.waitFor(() => expect(isSheet()).toBe(true));
    page.host.modal.set(false);
    await page.settle();
    expect(isSheet()).toBe(false);
  });

  it('takes it from the settings, also for one that the service opens', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideBsConfig({ mobileSheet: { enabled: true }, dialog: { sheetOnMobile: 'auto' } }),
      ],
    });
    const page = await Page.open(ServiceHost);
    const { dialogs } = page.host;
    dialogs.open(Hello, { ariaLabel: 'Hello', animation: false });
    await page.settle();
    expect(isSheet()).toBe(true);
    dialogs.dismissAll();
    await vi.waitFor(() => expect(dialog()).toBeNull());
    dialogs.open(Hello, { ariaLabel: 'Hello', sheetOnMobile: false });
    await page.settle();
    expect(isSheet()).toBe(false);
    dialogs.dismissAll();
    await vi.waitFor(() => expect(dialog()).toBeNull());
  });

  it.each(['light', 'dark'])('has no problems that axe can find, %s', async (theme) => {
    document.documentElement.dataset['bsTheme'] = theme;
    const page = await Page.open(Host);
    await page.click('#opener');
    await arrived();
    await expectAccessible();
  });
});
